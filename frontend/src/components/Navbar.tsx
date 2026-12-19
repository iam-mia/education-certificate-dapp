import { Link, NavLink } from "react-router-dom";
import { useLanguage } from "../hooks/useLanguage";
import { useWallet } from "../hooks/useWallet";
import { EXPECTED_CHAIN_ID, getNetworkName } from "../services/walletService";
import { shortenAddress } from "../utils/formatters";

export function Navbar() {
  const wallet = useWallet();
  const { lang, setLang, t } = useLanguage();

  return (
    <header>
      <nav className="navbar navbar-expand-lg navbar-dark bg-primary shadow-sm">
        <div className="container">
          <Link className="navbar-brand fw-semibold" to="/">
            {t.common.appName}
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
                  {t.nav.home}
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink className="nav-link" to="/verify">
                  {t.nav.verify}
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink className="nav-link" to="/admin">
                  {t.nav.admin}
                </NavLink>
              </li>
            </ul>

            <div className="d-flex align-items-center gap-2 flex-wrap">
              <div
                className="btn-group btn-group-sm"
                role="group"
                aria-label="Language switcher"
              >
                <button
                  type="button"
                  className={`btn fw-semibold ${
                    lang === "en" ? "btn-light text-primary" : "btn-outline-light"
                  }`}
                  onClick={() => setLang("en")}
                >
                  EN
                </button>
                <button
                  type="button"
                  className={`btn fw-semibold ${
                    lang === "vi" ? "btn-light text-primary" : "btn-outline-light"
                  }`}
                  onClick={() => setLang("vi")}
                >
                  VI
                </button>
              </div>

              {wallet.address ? (
                <>
                  {wallet.isWrongNetwork ? (
                    <>
                      <span
                        className="badge text-bg-warning text-dark fw-semibold py-2 px-2"
                        title={t.nav.requiredNetworkTooltip(
                          getNetworkName(EXPECTED_CHAIN_ID),
                          EXPECTED_CHAIN_ID
                        )}
                      >
                        {t.nav.wrongNetwork(getNetworkName(wallet.chainId))}
                      </span>
                      <button
                        type="button"
                        className="btn btn-outline-warning btn-sm fw-semibold"
                        onClick={() => void wallet.switchToExpectedNetwork()}
                        disabled={wallet.isSwitchingNetwork}
                      >
                        {wallet.isSwitchingNetwork
                          ? t.nav.switching
                          : t.nav.switchTo(getNetworkName(EXPECTED_CHAIN_ID))}
                      </button>
                    </>
                  ) : (
                    <span className="badge text-bg-light text-primary fw-semibold py-2 px-2">
                      {getNetworkName(wallet.chainId)}
                    </span>
                  )}

                  <span
                    className="badge bg-dark bg-opacity-25 border border-light border-opacity-50 text-white py-2 px-3 font-monospace"
                    title={wallet.address}
                  >
                    {shortenAddress(wallet.address)}
                  </span>
                </>
              ) : (
                <button
                  type="button"
                  className="btn btn-light btn-sm fw-semibold text-primary"
                  onClick={() => void wallet.connect()}
                  disabled={wallet.isConnecting}
                >
                  {wallet.isConnecting
                    ? t.nav.connecting
                    : wallet.isMetaMaskInstalled
                      ? t.nav.connectWallet
                      : t.nav.installMetaMask}
                </button>
              )}
            </div>
          </div>
        </div>
      </nav>

      {wallet.error && (
        <div className="bg-warning-subtle border-bottom border-warning py-2">
          <div className="container d-flex justify-content-between align-items-center gap-2 small text-dark">
            <span>{wallet.error}</span>
            <button
              type="button"
              className="btn-close btn-sm"
              aria-label={t.common.close}
              onClick={wallet.clearError}
            />
          </div>
        </div>
      )}
    </header>
  );
}
