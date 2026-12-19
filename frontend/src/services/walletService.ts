import { BrowserProvider, type Eip1193Provider } from "ethers";

export interface WalletConnection {
  address: string;
  chainId: number;
  provider: BrowserProvider;
}

interface NetworkMetadata {
  chainId: number;
  chainName: string;
  rpcUrls: string[];
  nativeCurrency: {
    name: string;
    symbol: string;
    decimals: number;
  };
  blockExplorerUrls?: string[];
}

declare global {
  interface Window {
    ethereum?: Eip1193Provider & {
      on?: (event: string, listener: (...args: unknown[]) => void) => void;
      removeListener?: (event: string, listener: (...args: unknown[]) => void) => void;
    };
  }
}

const parsedChainId = Number(import.meta.env.VITE_CHAIN_ID ?? 31337);
export const EXPECTED_CHAIN_ID: number =
  Number.isInteger(parsedChainId) && parsedChainId > 0 ? parsedChainId : 31337;

export const SUPPORTED_NETWORKS: Record<number, NetworkMetadata> = {
  31337: {
    chainId: 31337,
    chainName: "Hardhat Localhost",
    rpcUrls: ["http://127.0.0.1:8545"],
    nativeCurrency: {
      name: "Ether",
      symbol: "ETH",
      decimals: 18,
    },
  },
  11155111: {
    chainId: 11155111,
    chainName: "Sepolia Testnet",
    rpcUrls: ["https://rpc.sepolia.org"],
    nativeCurrency: {
      name: "Sepolia Ether",
      symbol: "SepoliaETH",
      decimals: 18,
    },
    blockExplorerUrls: ["https://sepolia.etherscan.io"],
  },
};

function toHexChainId(chainId: number): string {
  return `0x${chainId.toString(16)}`;
}

function extractErrorCode(err: unknown): number | undefined {
  if (typeof err !== "object" || err === null) {
    return undefined;
  }
  const maybeErr = err as { code?: unknown; error?: { code?: unknown } };
  if (typeof maybeErr.code === "number") {
    return maybeErr.code;
  }
  if (typeof maybeErr.error?.code === "number") {
    return maybeErr.error.code;
  }
  return undefined;
}

export function isMetaMaskInstalled(): boolean {
  return typeof window !== "undefined" && Boolean(window.ethereum);
}

export function getNetworkName(chainId: number | null): string {
  if (chainId === null) {
    return "Unknown Network";
  }
  return SUPPORTED_NETWORKS[chainId]?.chainName ?? `Chain #${chainId}`;
}

export function isExpectedNetwork(chainId: number | null): boolean {
  return chainId !== null && chainId === EXPECTED_CHAIN_ID;
}

export function getExplorerTxUrl(txHash: string, chainId: number = EXPECTED_CHAIN_ID): string | null {
  const baseUrl = SUPPORTED_NETWORKS[chainId]?.blockExplorerUrls?.[0];
  if (!baseUrl) {
    return null;
  }
  return `${baseUrl}/tx/${txHash}`;
}

/**
 * Checks whether MetaMask already has an authorized account connected
 * without triggering a popup prompt.
 */
export async function getConnectedWallet(): Promise<WalletConnection | null> {
  if (!window.ethereum) {
    return null;
  }

  const provider = new BrowserProvider(window.ethereum);
  const accounts = (await provider.send("eth_accounts", [])) as string[];
  if (!accounts || accounts.length === 0) {
    return null;
  }

  const signer = await provider.getSigner();
  const network = await provider.getNetwork();

  return {
    address: await signer.getAddress(),
    chainId: Number(network.chainId),
    provider,
  };
}

/**
 * Prompts MetaMask to connect an account and returns the active signer address, chainId, and provider.
 */
export async function connectWallet(): Promise<WalletConnection> {
  if (!window.ethereum) {
    throw new Error("MetaMask is not installed. Please install the MetaMask extension to continue.");
  }

  try {
    const provider = new BrowserProvider(window.ethereum);
    await provider.send("eth_requestAccounts", []);
    const signer = await provider.getSigner();
    const network = await provider.getNetwork();

    return {
      address: await signer.getAddress(),
      chainId: Number(network.chainId),
      provider,
    };
  } catch (err) {
    const code = extractErrorCode(err);
    if (code === 4001) {
      throw new Error("You rejected the MetaMask connection request.");
    }
    if (code === -32002) {
      throw new Error("A MetaMask connection request is already pending. Please open MetaMask to approve.");
    }
    throw err instanceof Error ? err : new Error("Unable to connect MetaMask wallet.");
  }
}

/**
 * Returns the currently selected Chain ID in MetaMask, or null if MetaMask is unavailable.
 */
export async function getCurrentChainId(): Promise<number | null> {
  if (!window.ethereum) {
    return null;
  }
  const provider = new BrowserProvider(window.ethereum);
  const network = await provider.getNetwork();
  return Number(network.chainId);
}

/**
 * Requests MetaMask to switch to the target network (defaults to VITE_CHAIN_ID / 31337).
 * Automatically attempts wallet_addEthereumChain if the network is not yet configured in MetaMask.
 */
export async function switchNetwork(targetChainId: number = EXPECTED_CHAIN_ID): Promise<void> {
  if (!window.ethereum) {
    throw new Error("MetaMask is not installed.");
  }

  const hexChainId = toHexChainId(targetChainId);

  try {
    await window.ethereum.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: hexChainId }],
    });
  } catch (err) {
    const code = extractErrorCode(err);
    if (code === 4001) {
      throw new Error("You cancelled the network switch request in MetaMask.");
    }

    const networkConfig = SUPPORTED_NETWORKS[targetChainId];
    if (code === 4902 && networkConfig) {
      try {
        await window.ethereum.request({
          method: "wallet_addEthereumChain",
          params: [
            {
              chainId: hexChainId,
              chainName: networkConfig.chainName,
              rpcUrls: networkConfig.rpcUrls,
              nativeCurrency: networkConfig.nativeCurrency,
              ...(networkConfig.blockExplorerUrls
                ? { blockExplorerUrls: networkConfig.blockExplorerUrls }
                : {}),
            },
          ],
        });
        return;
      } catch (addErr) {
        const addCode = extractErrorCode(addErr);
        if (addCode === 4001) {
          throw new Error("You cancelled adding the new network in MetaMask.");
        }
        throw addErr instanceof Error
          ? addErr
          : new Error(`Unable to add network ${networkConfig.chainName} to MetaMask.`);
      }
    }

    throw err instanceof Error
      ? err
      : new Error(`Unable to switch to network ${getNetworkName(targetChainId)}.`);
  }
}

/**
 * Subscribes to MetaMask accountsChanged events and returns an unsubscribe cleanup callback.
 */
export function onAccountsChanged(callback: (accounts: string[]) => void): () => void {
  const ethereum = window.ethereum;
  if (!ethereum?.on) {
    return () => {};
  }

  const listener = (...args: unknown[]) => {
    const rawAccounts = Array.isArray(args[0]) ? args[0] : [];
    const accounts = rawAccounts.filter((item): item is string => typeof item === "string");
    callback(accounts);
  };

  ethereum.on("accountsChanged", listener);
  return () => {
    ethereum.removeListener?.("accountsChanged", listener);
  };
}

/**
 * Subscribes to MetaMask chainChanged events and returns an unsubscribe cleanup callback.
 */
export function onChainChanged(callback: (chainId: number) => void): () => void {
  const ethereum = window.ethereum;
  if (!ethereum?.on) {
    return () => {};
  }

  const listener = (...args: unknown[]) => {
    const rawChainId = args[0];
    let parsed: number = Number.NaN;
    if (typeof rawChainId === "string") {
      parsed = rawChainId.startsWith("0x")
        ? Number.parseInt(rawChainId, 16)
        : Number(rawChainId);
    } else if (typeof rawChainId === "number") {
      parsed = rawChainId;
    }

    if (Number.isInteger(parsed) && parsed > 0) {
      callback(parsed);
    }
  };

  ethereum.on("chainChanged", listener);
  return () => {
    ethereum.removeListener?.("chainChanged", listener);
  };
}
