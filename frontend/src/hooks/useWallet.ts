import { useContext } from "react";
import { WalletContext, type WalletContextValue } from "../context/walletContextStore";

export type { WalletContextValue };

export function useWallet(): WalletContextValue {
  const ctx = useContext(WalletContext);
  if (!ctx) {
    throw new Error("useWallet must be used within a WalletProvider.");
  }
  return ctx;
}
