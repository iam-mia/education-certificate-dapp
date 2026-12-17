import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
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
import { shortenAddress } from "../utils/formatters";

export function Navbar() {
  const [address, setAddress] = useState<string | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isSwitching, setIsSwitching] = useState(false);
  const [walletError, setWalletError] = useState<string | null>(null);

  const metaMaskAvailable = isMetaMaskInstalled();
  const wrongNetwork = Boolean(address) && !isExpectedNetwork(chainId);

  useEffect(() => {
    if (!metaMaskAvailable) {
      return;
    }

    let isMounted = true;

    const initWallet = async () => {
      try {
        const existing = await getConnectedWallet();
        if (!isMounted) return;
        if (existing) {
          setAddress(existing.address);
          setChainId(existing.chainId);
        } else {
          const currentChain = await getCurrentChainId();
          if (isMounted) {
            setChainId(currentChain);
          }
        }
      } catch {
        // Ignore silent auto-detection errors
      }
    };

    void initWallet();

    const unsubscribeAccounts = onAccountsChanged((accounts) => {
      if (accounts.length === 0) {
        setAddress(null);
      } else {
        setAddress(accounts[0]);
        setWalletError(null);
        void getCurrentChainId().then((id) => {
          if (isMounted) {
            setChainId(id);
          }
        });
      }
    });

    const unsubscribeChain = onChainChanged((nextChainId) => {
      setChainId(nextChainId);
      setWalletError(null);
    });

    return () => {
      isMounted = false;
      unsubscribeAccounts();
      unsubscribeChain();
    };
  }, [metaMaskAvailable]);

  const handleConnect = async () => {
    setWalletError(null);
    setIsConnecting(true);
    try {
      const connection = await connectWallet();
      setAddress(connection.address);
      setChainId(connection.chainId);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Không thể kết nối ví MetaMask.";
      setWalletError(message);
    } finally {
      setIsConnecting(false);
    }
  };

  const handleSwitchNetwork = async () => {
    setWalletError(null);
    setIsSwitching(true);
    try {
      await switchNetwork(EXPECTED_CHAIN_ID);
      const updatedChain = await getCurrentChainId();
      setChainId(updatedChain);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Không thể chuyển mạng trong MetaMask.";
      setWalletError(message);
    } finally {
      setIsSwitching(false);
    }
  };

  return (
    <header>
      <nav className="navbar navbar-expand-lg navbar-dark bg-primary shadow-sm">
        <div className="container">
          <Link className="navbar-brand fw-semibold" to="/">
            EduCert DApp
          </Link>

          <button
            className="navbar-toggler"
            type="button"
            data-bs-toggle="collapse"
            data-bs-target="#mainNavbar"
            aria-controls="mainNavbar"
            aria-expanded="false"
            aria-label="Toggle navigation"
          >
            <span className="navbar-toggler-icon" />
          </button>

          <div className="collapse navbar-collapse" id="mainNavbar">
            <ul className="navbar-nav me-auto mb-2 mb-lg-0">
              <li className="nav-item">
                <NavLink className="nav-link" to="/" end>
                  Home
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink className="nav-link" to="/verify">
                  Verify Certificate
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink className="nav-link" to="/admin">
                  Admin
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink className="nav-link" to="/certificate/sample-id">
                  Certificate Detail
                </NavLink>
              </li>
            </ul>

            <div className="d-flex align-items-center gap-2 flex-wrap">
              {address ? (
                <>
                  {wrongNetwork ? (
                    <>
                      <span
                        className="badge text-bg-warning text-dark fw-semibold py-2 px-2"
                        title={`Mạng yêu cầu: ${getNetworkName(EXPECTED_CHAIN_ID)} (Chain ID ${EXPECTED_CHAIN_ID})`}
                      >
                        Sai mạng ({getNetworkName(chainId)})
                      </span>
                      <button
                        type="button"
                        className="btn btn-outline-warning btn-sm fw-semibold"
                        onClick={handleSwitchNetwork}
                        disabled={isSwitching}
                      >
                        {isSwitching
                          ? "Đang chuyển..."
                          : `Chuyển sang ${getNetworkName(EXPECTED_CHAIN_ID)}`}
                      </button>
                    </>
                  ) : (
                    <span className="badge text-bg-light text-primary fw-semibold py-2 px-2">
                      {getNetworkName(chainId)}
                    </span>
                  )}

                  <span
                    className="badge bg-dark bg-opacity-25 border border-light border-opacity-50 text-white py-2 px-3 font-monospace"
                    title={address}
                  >
                    {shortenAddress(address)}
                  </span>
                </>
              ) : (
                <button
                  type="button"
                  className="btn btn-light btn-sm fw-semibold text-primary"
                  onClick={handleConnect}
                  disabled={isConnecting}
                >
                  {isConnecting
                    ? "Đang kết nối..."
                    : metaMaskAvailable
                      ? "Connect Wallet"
                      : "Cài đặt MetaMask"}
                </button>
              )}
            </div>
          </div>
        </div>
      </nav>

      {walletError && (
        <div className="bg-warning-subtle border-bottom border-warning py-2">
          <div className="container d-flex justify-content-between align-items-center gap-2 small text-dark">
            <span>{walletError}</span>
            <button
              type="button"
              className="btn-close btn-sm"
              aria-label="Close"
              onClick={() => setWalletError(null)}
            />
          </div>
        </div>
      )}
    </header>
  );
}
