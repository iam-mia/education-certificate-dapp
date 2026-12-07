import { BrowserProvider, type Eip1193Provider } from "ethers";

export interface WalletConnection {
  address: string;
  chainId: number;
  provider: BrowserProvider;
}

declare global {
  interface Window {
    ethereum?: Eip1193Provider & {
      on?: (event: string, listener: (...args: unknown[]) => void) => void;
      removeListener?: (event: string, listener: (...args: unknown[]) => void) => void;
    };
  }
}

export function isMetaMaskInstalled(): boolean {
  return typeof window !== "undefined" && Boolean(window.ethereum);
}

/**
 * Placeholder for MetaMask wallet connection.
 * TODO (Member 4): Complete error handling, network switching, and account listeners.
 */
export async function connectWallet(): Promise<WalletConnection> {
  if (!window.ethereum) {
    throw new Error("MetaMask is not installed. Please install MetaMask to continue.");
  }

  const provider = new BrowserProvider(window.ethereum);
  await provider.send("eth_requestAccounts", []);
  const signer = await provider.getSigner();
  const network = await provider.getNetwork();

  return {
    address: await signer.getAddress(),
    chainId: Number(network.chainId),
    provider,
  };
}

/**
 * Placeholder for checking whether the user is on the expected blockchain network.
 * TODO (Member 4): Compare against VITE_CHAIN_ID from environment variables.
 */
export async function getCurrentChainId(): Promise<number | null> {
  if (!window.ethereum) {
    return null;
  }
  const provider = new BrowserProvider(window.ethereum);
  const network = await provider.getNetwork();
  return Number(network.chainId);
}
