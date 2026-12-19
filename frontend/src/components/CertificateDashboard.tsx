import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  buildCertificateSummaries,
  CONTRACT_ADDRESS,
  getStats,
  queryAllCertificateEvents,
  REVOKE_REASON_LABELS,
} from "../services/contractService";
import { EXPECTED_CHAIN_ID, getExplorerTxUrl, getNetworkName } from "../services/walletService";
import type { CertificateEventLog, CertificateStats } from "../types/certificate";
import { formatIssueDate, shortenAddress } from "../utils/formatters";

const DEFAULT_PAGE_SIZE = 8;

type DashboardTab = "certificates" | "events";

function formatEventDateTime(unixTimestampSeconds?: number): string {
  if (!unixTimestampSeconds) {
    return "N/A";
  }
  const date = new Date(unixTimestampSeconds * 1000);
  if (Number.isNaN(date.getTime())) {
    return formatIssueDate(unixTimestampSeconds);
  }
  return date.toLocaleString("vi-VN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function CertificateDashboard() {
  const isConfigured = Boolean(CONTRACT_ADDRESS);

  const [activeTab, setActiveTab] = useState<DashboardTab>("certificates");
  const [stats, setStats] = useState<CertificateStats | null>(null);
  const [allEvents, setAllEvents] = useState<CertificateEventLog[]>([]);
  const [certPage, setCertPage] = useState(1);
  const [eventPage, setEventPage] = useState(1);
  const [refreshTick, setRefreshTick] = useState(0);
  const [isLoading, setIsLoading] = useState(isConfigured);
  const [errorMessage, setErrorMessage] = useState<string | null>(
    isConfigured
      ? null
      : "Chưa cấu hình VITE_CONTRACT_ADDRESS trong frontend/.env nên chưa thể tải dữ liệu on-chain."
  );

  useEffect(() => {
    if (!isConfigured) {
      return;
    }

    let isCancelled = false;

    const loadDashboardData = async () => {
      try {
        const [nextStats, nextEvents] = await Promise.all([
          getStats(),
          queryAllCertificateEvents(),
        ]);

        if (isCancelled) return;
        setStats(nextStats);
        setAllEvents(nextEvents);
        setErrorMessage(null);
      } catch (err) {
        if (isCancelled) return;
        const message =
          err instanceof Error
            ? err.message
            : "Không thể kết nối tới blockchain RPC node để tải thống kê và lịch sử sự kiện.";
        setErrorMessage(message);
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    void loadDashboardData();

    return () => {
      isCancelled = true;
    };
  }, [isConfigured, refreshTick]);

  const certificateSummaries = useMemo(
    () => buildCertificateSummaries(allEvents),
    [allEvents]
  );

  const certTotalPages = Math.max(1, Math.ceil(certificateSummaries.length / DEFAULT_PAGE_SIZE));
  const safeCertPage = Math.min(certPage, certTotalPages);
  const paginatedCertificates = certificateSummaries.slice(
    (safeCertPage - 1) * DEFAULT_PAGE_SIZE,
    safeCertPage * DEFAULT_PAGE_SIZE
  );

  const eventTotalPages = Math.max(1, Math.ceil(allEvents.length / DEFAULT_PAGE_SIZE));
  const safeEventPage = Math.min(eventPage, eventTotalPages);
  const paginatedEvents = allEvents.slice(
    (safeEventPage - 1) * DEFAULT_PAGE_SIZE,
    safeEventPage * DEFAULT_PAGE_SIZE
  );

  const currentPage = activeTab === "certificates" ? safeCertPage : safeEventPage;
  const currentTotalPages = activeTab === "certificates" ? certTotalPages : eventTotalPages;
  const currentTotalItems =
    activeTab === "certificates" ? certificateSummaries.length : allEvents.length;
  const currentDisplayedCount =
    activeTab === "certificates" ? paginatedCertificates.length : paginatedEvents.length;

  const handleRefresh = () => {
    if (!isConfigured) return;
    setIsLoading(true);
    setErrorMessage(null);
    setRefreshTick((prev) => prev + 1);
  };

  const handlePageChange = (nextPage: number) => {
    if (nextPage < 1 || nextPage > currentTotalPages) {
      return;
    }
    if (activeTab === "certificates") {
      setCertPage(nextPage);
    } else {
      setEventPage(nextPage);
    }
  };

  return (
    <section className="mb-4" aria-label="On-chain certificate statistics and history">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h2 className="h4 fw-bold mb-0">Thống kê On-Chain</h2>
          <p className="text-muted small mb-0">
            Dữ liệu trực tiếp từ smart contract trên mạng {getNetworkName(EXPECTED_CHAIN_ID)} (Chain ID {EXPECTED_CHAIN_ID})
          </p>
        </div>

        <button
          type="button"
          className="btn btn-outline-primary btn-sm"
          onClick={handleRefresh}
          disabled={!isConfigured || isLoading}
        >
          {isLoading ? "Đang tải..." : "Làm mới dữ liệu"}
        </button>
      </div>

      {errorMessage && (
        <div
          className="alert alert-warning d-flex justify-content-between align-items-center gap-2 mb-3"
          role="alert"
        >
          <div className="small mb-0">
            <strong>Lưu ý kết nối On-Chain:</strong> {errorMessage}
          </div>
        </div>
      )}

      {/* 3 On-Chain Statistics Cards */}
      <div className="row g-3 mb-4">
        <div className="col-md-4">
          <div className="card h-100 border-primary border-opacity-25 shadow-sm">
            <div className="card-body">
              <div className="text-uppercase small fw-semibold text-primary mb-1">
                Tổng đã cấp
              </div>
              <div className="display-6 fw-bold text-primary">
                {isLoading && !stats ? "…" : (stats?.issued ?? 0)}
              </div>
              <div className="text-muted small mt-1">
                Tổng số chứng chỉ đã được ghi nhận trên blockchain
              </div>
            </div>
          </div>
        </div>

        <div className="col-md-4">
          <div className="card h-100 border-danger border-opacity-25 shadow-sm">
            <div className="card-body">
              <div className="text-uppercase small fw-semibold text-danger mb-1">
                Đã thu hồi
              </div>
              <div className="display-6 fw-bold text-danger">
                {isLoading && !stats ? "…" : (stats?.revoked ?? 0)}
              </div>
              <div className="text-muted small mt-1">
                Số chứng chỉ đã bị thu hồi (vẫn lưu lịch sử bất biến)
              </div>
            </div>
          </div>
        </div>

        <div className="col-md-4">
          <div className="card h-100 border-success border-opacity-25 shadow-sm">
            <div className="card-body">
              <div className="text-uppercase small fw-semibold text-success mb-1">
                Đang hiệu lực
              </div>
              <div className="display-6 fw-bold text-success">
                {isLoading && !stats ? "…" : (stats?.active ?? 0)}
              </div>
              <div className="text-muted small mt-1">
                Chứng chỉ hợp lệ đang hoạt động (Tổng đã cấp − Đã thu hồi)
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabbed Certificates / Audit Log Card */}
      <div className="card shadow-sm">
        <div className="card-header bg-white d-flex flex-wrap justify-content-between align-items-center gap-2 py-3">
          <div className="btn-group" role="tablist" aria-label="Dashboard table views">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "certificates"}
              className={`btn btn-sm fw-semibold ${
                activeTab === "certificates" ? "btn-primary" : "btn-outline-primary"
              }`}
              onClick={() => setActiveTab("certificates")}
            >
              Danh sách chứng chỉ{" "}
              <span className="badge text-bg-light text-dark ms-1">
                {certificateSummaries.length}
              </span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "events"}
              className={`btn btn-sm fw-semibold ${
                activeTab === "events" ? "btn-primary" : "btn-outline-primary"
              }`}
              onClick={() => setActiveTab("events")}
            >
              Lịch sử sự kiện (Audit Log){" "}
              <span className="badge text-bg-light text-dark ms-1">
                {allEvents.length}
              </span>
            </button>
          </div>

          <span className="text-muted small">
            {activeTab === "certificates" ? (
              <>Trạng thái hiện tại của từng mã chứng chỉ (1 dòng / mã)</>
            ) : (
              <>
                Nhật ký bất biến <code>CertificateIssued</code> &amp;{" "}
                <code>CertificateRevoked</code>
              </>
            )}
          </span>
        </div>

        <div className="table-responsive">
          {activeTab === "certificates" ? (
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th scope="col">Trạng thái hiện tại</th>
                  <th scope="col">Mã chứng chỉ</th>
                  <th scope="col">Đơn vị cấp</th>
                  <th scope="col">Cập nhật gần nhất</th>
                  <th scope="col">Transaction</th>
                  <th scope="col" className="text-end">
                    Thao tác
                  </th>
                </tr>
              </thead>
              <tbody>
                {isLoading && paginatedCertificates.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-4 text-muted">
                      Đang tải danh sách chứng chỉ từ blockchain...
                    </td>
                  </tr>
                ) : paginatedCertificates.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-4 text-muted">
                      Chưa có chứng chỉ nào được phát hành trên blockchain.
                    </td>
                  </tr>
                ) : (
                  paginatedCertificates.map((cert) => {
                    const isActive = cert.status === "active";
                    const detailUrl = `/certificate/${encodeURIComponent(cert.certId)}`;
                    const explorerUrl = getExplorerTxUrl(cert.latestTransactionHash);

                    return (
                      <tr key={cert.certId}>
                        <td>
                          <span
                            className={`badge ${isActive ? "text-bg-success" : "text-bg-danger"}`}
                          >
                            {isActive ? "Đang hiệu lực" : "Đã thu hồi"}
                          </span>
                          {!isActive && cert.reasonCode ? (
                            <div className="small text-muted mt-1">
                              {REVOKE_REASON_LABELS[cert.reasonCode] ??
                                `Reason #${cert.reasonCode}`}
                            </div>
                          ) : null}
                          {cert.replacesCertId ? (
                            <div className="small text-muted mt-1">
                              Cấp lại thay thế: <code>{cert.replacesCertId}</code>
                            </div>
                          ) : null}
                        </td>

                        <td>
                          <Link
                            to={detailUrl}
                            className="fw-semibold font-monospace text-decoration-none"
                          >
                            {cert.certId}
                          </Link>
                        </td>

                        <td className="font-monospace small" title={cert.issuer}>
                          {cert.issuer ? shortenAddress(cert.issuer) : "N/A"}
                        </td>

                        <td className="small">
                          <div>
                            {isActive
                              ? formatEventDateTime(cert.issuedAt)
                              : formatEventDateTime(cert.revokedAt)}
                          </div>
                          <div className="text-muted">
                            {isActive
                              ? `Cấp tại Block #${cert.latestBlockNumber}`
                              : `Thu hồi tại Block #${cert.latestBlockNumber}`}
                          </div>
                        </td>

                        <td className="font-monospace small">
                          {explorerUrl ? (
                            <a
                              href={explorerUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={cert.latestTransactionHash}
                            >
                              {shortenAddress(cert.latestTransactionHash, 6)}
                            </a>
                          ) : (
                            <span title={cert.latestTransactionHash}>
                              {shortenAddress(cert.latestTransactionHash, 6)}
                            </span>
                          )}
                        </td>

                        <td className="text-end">
                          <Link to={detailUrl} className="btn btn-outline-primary btn-sm">
                            Xem chi tiết
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          ) : (
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th scope="col">Hành động (Event)</th>
                  <th scope="col">Mã chứng chỉ</th>
                  <th scope="col">Người thực hiện</th>
                  <th scope="col">Thời gian / Block</th>
                  <th scope="col">Transaction</th>
                  <th scope="col" className="text-end">
                    Thao tác
                  </th>
                </tr>
              </thead>
              <tbody>
                {isLoading && paginatedEvents.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-4 text-muted">
                      Đang tải lịch sử sự kiện từ blockchain...
                    </td>
                  </tr>
                ) : paginatedEvents.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-4 text-muted">
                      Chưa có sự kiện cấp phát hoặc thu hồi nào được ghi nhận.
                    </td>
                  </tr>
                ) : (
                  paginatedEvents.map((event) => {
                    const isIssued = event.eventName === "CertificateIssued";
                    const detailUrl = `/certificate/${encodeURIComponent(event.certId)}`;
                    const explorerUrl = getExplorerTxUrl(event.transactionHash);

                    return (
                      <tr
                        key={`${event.transactionHash}-${event.logIndex ?? event.certId}-${event.eventName}`}
                      >
                        <td>
                          <span
                            className={`badge ${isIssued ? "text-bg-success" : "text-bg-danger"}`}
                          >
                            {isIssued ? "Cấp phát" : "Thu hồi"}
                          </span>
                          {!isIssued && event.reasonCode ? (
                            <div className="small text-muted mt-1">
                              {REVOKE_REASON_LABELS[event.reasonCode] ??
                                `Reason #${event.reasonCode}`}
                            </div>
                          ) : null}
                          {isIssued && event.replacesCertId ? (
                            <div className="small text-muted mt-1">
                              Cấp lại thay thế: <code>{event.replacesCertId}</code>
                            </div>
                          ) : null}
                        </td>

                        <td>
                          <Link
                            to={detailUrl}
                            className="fw-semibold font-monospace text-decoration-none"
                          >
                            {event.certId}
                          </Link>
                        </td>

                        <td className="font-monospace small" title={event.actor ?? ""}>
                          {event.actor ? shortenAddress(event.actor) : "N/A"}
                        </td>

                        <td className="small">
                          <div>{formatEventDateTime(event.timestamp)}</div>
                          <div className="text-muted">Block #{event.blockNumber}</div>
                        </td>

                        <td className="font-monospace small">
                          {explorerUrl ? (
                            <a
                              href={explorerUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={event.transactionHash}
                            >
                              {shortenAddress(event.transactionHash, 6)}
                            </a>
                          ) : (
                            <span title={event.transactionHash}>
                              {shortenAddress(event.transactionHash, 6)}
                            </span>
                          )}
                        </td>

                        <td className="text-end">
                          <Link to={detailUrl} className="btn btn-outline-primary btn-sm">
                            Xem chi tiết
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}
        </div>

        {currentTotalItems > 0 && (
          <div className="card-footer bg-white d-flex flex-wrap justify-content-between align-items-center gap-2 py-2">
            <div className="small text-muted">
              Trang <strong>{currentPage}</strong> / {currentTotalPages} (Hiển thị{" "}
              {currentDisplayedCount} / {currentTotalItems}{" "}
              {activeTab === "certificates" ? "chứng chỉ" : "sự kiện"})
            </div>

            <nav aria-label="Dashboard pagination">
              <ul className="pagination pagination-sm mb-0">
                <li className={`page-item ${currentPage <= 1 || isLoading ? "disabled" : ""}`}>
                  <button
                    type="button"
                    className="page-link"
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage <= 1 || isLoading}
                  >
                    Trước
                  </button>
                </li>
                <li className="page-item active" aria-current="page">
                  <span className="page-link">{currentPage}</span>
                </li>
                <li
                  className={`page-item ${
                    currentPage >= currentTotalPages || isLoading ? "disabled" : ""
                  }`}
                >
                  <button
                    type="button"
                    className="page-link"
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage >= currentTotalPages || isLoading}
                  >
                    Sau
                  </button>
                </li>
              </ul>
            </nav>
          </div>
        )}
      </div>
    </section>
  );
}
