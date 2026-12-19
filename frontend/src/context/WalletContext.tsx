import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { BrowserProvider, type Signer } from "ethers";
import {
  connectWallet,
  EXPECTED_CHAIN_ID,
  getConnectedWallet,
  getCurrentChainId,
  getNetworkName,
  isExpectedNetwork,
  isMetaMaskInstalled,
  onAccountsChanged,
  onChainChanged,
  switchNetwork,
} from "../services/walletService";
import { CONTRACT_ADDRESS, getReadProvider, getWalletRoles } from "../services/contractService";
import { useLanguage } from "../hooks/useLanguage";
import { formatFriendlyRpcError } from "../utils/rpcErrors";
import { WalletContext } from "./walletContextStore";

interface WalletState {
  address: string | null;
  chainId: number | null;
  isConnecting: boolean;
  isSwitchingNetwork: boolean;
  isAdmin: boolean;
  isIssuer: boolean;
  isCheckingRoles: boolean;
  error: string | null;
}

const initialWalletState: WalletState = {
  address: null,
  chainId: null,
  isConnecting: false,
  isSwitchingNetwork: false,
  isAdmin: false,
  isIssuer: false,
  isCheckingRoles: false,
  error: null,
};

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const { t } = useLanguage();
  const tRef = useRef(t);
  useEffect(() => {
    tRef.current = t;
  }, [t]);

  const [wallet, setWallet] = useState<WalletState>(initialWalletState);
  const requestId = useRef(0);
  const metaMaskAvailable = isMetaMaskInstalled();

  const syncWallet = useCallback(async (accountOverride?: string | null) => {
    const currentRequestId = ++requestId.current;

    if (!window.ethereum || accountOverride === null) {
      const currentChain = window.ethereum ? await getCurrentChainId().catch(() => null) : null;
      if (currentRequestId === requestId.current) {
        setWallet({
          ...initialWalletState,
          chainId: currentChain,
        });
      }
      return;
    }

    let address: string | null = null;
    let chainId: number | null = null;

    try {
      if (accountOverride) {
        address = accountOverride;
        chainId = await getCurrentChainId();
      } else {
        const existing = await getConnectedWallet();
        if (existing) {
          address = existing.address;
          chainId = existing.chainId;
        } else {
          chainId = await getCurrentChainId();
        }
      }

      if (currentRequestId !== requestId.current) {
        return;
      }

      if (!address) {
        setWallet({
          ...initialWalletState,
          chainId,
        });
        return;
      }

      if (!isExpectedNetwork(chainId)) {
        setWallet((current) => ({
          ...current,
          address,
          chainId,
          isAdmin: false,
          isIssuer: false,
          isCheckingRoles: false,
          error: null,
        }));
        return;
      }

      if (!CONTRACT_ADDRESS) {
        setWallet((current) => ({
          ...current,
          address,
          chainId,
          isAdmin: false,
          isIssuer: false,
          isCheckingRoles: false,
          error: null,
        }));
        return;
      }

      setWallet((current) => ({
        ...current,
        address,
        chainId,
        isCheckingRoles: true,
        error: null,
      }));

      const roles = await getWalletRoles(getReadProvider(), address);
      if (currentRequestId === requestId.current) {
        setWallet((current) => ({
          ...current,
          address,
          chainId,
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
          address,
          chainId,
          isAdmin: false,
          isIssuer: false,
          isCheckingRoles: false,
          error: formatFriendlyRpcError(error, tRef.current, tRef.current.walletErrors.readRolesFailed),
        }));
      }
    }
  }, []);

  useEffect(() => {
    if (!metaMaskAvailable) {
      return;
    }

    void syncWallet();

    const unsubscribeAccounts = onAccountsChanged((accounts) => {
      const nextAccount = accounts[0] ?? null;
      void syncWallet(nextAccount);
    });

    const unsubscribeChain = onChainChanged(() => {
      void syncWallet();
    });

    return () => {
      unsubscribeAccounts();
      unsubscribeChain();
      requestId.current += 1;
    };
  }, [metaMaskAvailable, syncWallet]);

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
        error: getErrorMessage(error, tRef.current.walletErrors.connectFailed),
      }));
      return;
    }
    setWallet((current) => ({ ...current, isConnecting: false }));
  }, [syncWallet]);

  const switchToExpectedNetwork = useCallback(async () => {
    setWallet((current) => ({
      ...current,
      isSwitchingNetwork: true,
      error: null,
    }));
    try {
      await switchNetwork(EXPECTED_CHAIN_ID);
      await syncWallet();
    } catch (error) {
      setWallet((current) => ({
        ...current,
        error: getErrorMessage(error, tRef.current.walletErrors.switchFailed(getNetworkName(EXPECTED_CHAIN_ID))),
      }));
    } finally {
      setWallet((current) => ({ ...current, isSwitchingNetwork: false }));
    }
  }, [syncWallet]);

  const getSigner = useCallback(async (): Promise<Signer> => {
    if (!window.ethereum) {
      throw new Error(tRef.current.walletErrors.notInstalled);
    }

    const provider = new BrowserProvider(window.ethereum);
    const [signer, network] = await Promise.all([
      provider.getSigner(),
      provider.getNetwork(),
    ]);
    const address = await signer.getAddress();
    const chainId = Number(network.chainId);
    if (
      address.toLowerCase() !== wallet.address?.toLowerCase() ||
      chainId !== wallet.chainId
    ) {
      await syncWallet(address);
    }
    return signer;
  }, [syncWallet, wallet.address, wallet.chainId]);

  const refreshRoles = useCallback(async () => {
    await syncWallet();
  }, [syncWallet]);

  const clearError = useCallback(() => {
    setWallet((current) => ({ ...current, error: null }));
  }, []);

  const isWrongNetwork = Boolean(wallet.address) && !isExpectedNetwork(wallet.chainId);
  const resolvedError =
    wallet.error ??
    (isWrongNetwork
      ? t.walletErrors.wrongNetworkNotice(
          getNetworkName(wallet.chainId),
          getNetworkName(EXPECTED_CHAIN_ID),
          EXPECTED_CHAIN_ID
        )
      : null);

  return (
    <WalletContext.Provider
      value={{
        ...wallet,
        error: resolvedError,
        isWrongNetwork,
        isMetaMaskInstalled: metaMaskAvailable,
        connect,
        switchToExpectedNetwork,
        getSigner,
        refreshRoles,
        clearError,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
}
