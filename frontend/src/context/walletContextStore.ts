import { createContext } from "react";
import type { Signer } from "ethers";

export interface WalletContextValue {
  address: string | null;
  chainId: number | null;
  isConnecting: boolean;
  isSwitchingNetwork: boolean;
  isAdmin: boolean;
  isIssuer: boolean;
  isCheckingRoles: boolean;
  isWrongNetwork: boolean;
  isMetaMaskInstalled: boolean;
  error: string | null;
  connect: () => Promise<void>;
  switchToExpectedNetwork: () => Promise<void>;
  getSigner: () => Promise<Signer>;
  refreshRoles: () => Promise<void>;
  clearError: () => void;
}

export const WalletContext = createContext<WalletContextValue | null>(null);
