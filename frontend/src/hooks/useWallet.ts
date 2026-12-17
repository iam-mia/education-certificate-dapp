import { useCallback, useEffect, useRef, useState } from "react";
import { BrowserProvider, type Signer } from "ethers";
import { connectWallet, isMetaMaskInstalled } from "../services/walletService";
import {
  EXPECTED_CHAIN_ID,
  getReadProvider,
  getWalletRoles,
} from "../services/contractService";

interface WalletState {
  address: string | null;
  chainId: number | null;
  isConnecting: boolean;
  isAdmin: boolean;
  isIssuer: boolean;
  isCheckingRoles: boolean;
  error: string | null;
}

const initialWalletState: WalletState = {
  address: null,
  chainId: null,
  isConnecting: false,
  isAdmin: false,
  isIssuer: false,
  isCheckingRoles: false,
  error: null,
};

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Unable to read wallet roles.";
}

export function useWallet() {
  const [wallet, setWallet] = useState<WalletState>(initialWalletState);
  const requestId = useRef(0);

  const syncWallet = useCallback(async (accountOverride?: string | null) => {
    const currentRequestId = ++requestId.current;
    setWallet((current) => ({
      ...current,
      address: null,
      chainId: null,
      isAdmin: false,
      isIssuer: false,
      isCheckingRoles: true,
      error: null,
    }));

    if (!window.ethereum || accountOverride === null) {
      setWallet({ ...initialWalletState });
      return;
    }

    let address: string | undefined;
    let chainId: number | null = null;
    try {
      const provider = new BrowserProvider(window.ethereum);
      const network = await provider.getNetwork();
      chainId = Number(network.chainId);
      address =
        accountOverride ??
        (await provider.send("eth_accounts", []) as string[])[0];
      if (!address) {
        if (currentRequestId === requestId.current) {
          setWallet({ ...initialWalletState });
        }
        return;
      }

      if (currentRequestId !== requestId.current) {
        return;
      }
      setWallet((current) => ({
        ...current,
        address: address ?? null,
        chainId,
        isCheckingRoles: true,
      }));

      if (!Number.isInteger(EXPECTED_CHAIN_ID)) {
        throw new Error("VITE_CHAIN_ID không hợp lệ.");
      }
      if (chainId !== EXPECTED_CHAIN_ID) {
        setWallet((current) => ({
          ...current,
          isAdmin: false,
          isIssuer: false,
          isCheckingRoles: false,
          error: `Mạng ví hiện tại không khớp chain ID yêu cầu ${EXPECTED_CHAIN_ID}; quyền chưa được kiểm tra.`,
        }));
        return;
      }

      const roles = await getWalletRoles(getReadProvider(), address);
      if (currentRequestId === requestId.current) {
        setWallet((current) => ({
          ...current,
          isAdmin: roles.isAdmin,
          isIssuer: roles.isIssuer,
          isCheckingRoles: false,
          error: null,
        }));
      }
    } catch (error) {
      if (currentRequestId === requestId.current) {
        setWallet((current) => ({
          ...current,
          address: address ?? null,
          chainId,
          isAdmin: false,
          isIssuer: false,
          isCheckingRoles: false,
          error: getErrorMessage(error),
        }));
      }
    }
  }, []);

  useEffect(() => {
    const ethereum = window.ethereum;
    if (!ethereum?.on) {
      return;
    }

    const handleAccountsChanged = (...args: unknown[]) => {
      const accounts = args[0];
      const address =
        Array.isArray(accounts) && typeof accounts[0] === "string"
          ? accounts[0]
          : null;
      void syncWallet(address);
    };
    const handleChainChanged = () => {
      void syncWallet();
    };

    ethereum.on("accountsChanged", handleAccountsChanged);
    ethereum.on("chainChanged", handleChainChanged);

    return () => {
      ethereum.removeListener?.("accountsChanged", handleAccountsChanged);
      ethereum.removeListener?.("chainChanged", handleChainChanged);
      requestId.current += 1;
    };
  }, [syncWallet]);

  const connect = useCallback(async () => {
    setWallet((current) => ({
      ...current,
      isConnecting: true,
      error: null,
    }));
    try {
      const connection = await connectWallet();
      await syncWallet(connection.address);
    } catch (error) {
      setWallet((current) => ({
        ...current,
        isConnecting: false,
        isAdmin: false,
        isIssuer: false,
        isCheckingRoles: false,
        error: getErrorMessage(error),
      }));
      return;
    }
    setWallet((current) => ({ ...current, isConnecting: false }));
  }, [syncWallet]);

  const getSigner = useCallback(async (): Promise<Signer> => {
    if (!window.ethereum) {
      throw new Error("MetaMask is not installed.");
    }

    const provider = new BrowserProvider(window.ethereum);
    const [signer, network] = await Promise.all([
      provider.getSigner(),
      provider.getNetwork(),
    ]);
    const address = await signer.getAddress();
    const chainId = Number(network.chainId);
    if (address.toLowerCase() !== wallet.address?.toLowerCase() || chainId !== wallet.chainId) {
      await syncWallet(address);
    }
    return signer;
  }, [syncWallet, wallet.address, wallet.chainId]);

  const refreshRoles = useCallback(async () => {
    await syncWallet();
  }, [syncWallet]);

  return {
    ...wallet,
    isMetaMaskInstalled: isMetaMaskInstalled(),
    connect,
    getSigner,
    refreshRoles,
  };
}
