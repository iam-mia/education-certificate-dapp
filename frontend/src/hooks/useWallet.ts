import { useState } from "react";
import { connectWallet, isMetaMaskInstalled } from "../services/walletService";

interface WalletState {
  address: string | null;
  chainId: number | null;
  isConnecting: boolean;
  error: string | null;
}

/**
 * Placeholder React hook for managing MetaMask wallet state.
 * TODO (Member 3 & Member 4): Add account/network change listeners and admin check.
 */
export function useWallet() {
  const [wallet, setWallet] = useState<WalletState>({
    address: null,
    chainId: null,
    isConnecting: false,
    error: null,
  });

  const connect = async () => {
    setWallet((prev) => ({ ...prev, isConnecting: true, error: null }));
    try {
      const connection = await connectWallet();
      setWallet({
        address: connection.address,
        chainId: connection.chainId,
        isConnecting: false,
        error: null,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to connect wallet.";
      setWallet((prev) => ({ ...prev, isConnecting: false, error: message }));
    }
  };

  return {
    ...wallet,
    isMetaMaskInstalled: isMetaMaskInstalled(),
    connect,
  };
}

