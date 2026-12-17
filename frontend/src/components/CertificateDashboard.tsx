import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CONTRACT_ADDRESS,
  getCertificateHistory,
  getStats,
  REVOKE_REASON_LABELS,
} from "../services/contractService";
import { EXPECTED_CHAIN_ID, getExplorerTxUrl, getNetworkName } from "../services/walletService";
import type { CertificateStats, PaginatedCertificateHistory } from "../types/certificate";
import { formatIssueDate, shortenAddress } from "../utils/formatters";

const DEFAULT_PAGE_SIZE = 8;

const EMPTY_HISTORY: PaginatedCertificateHistory = {
  items: [],
  page: 1,
  pageSize: DEFAULT_PAGE_SIZE,
  totalItems: 0,
  totalPages: 1,
};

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

  const [stats, setStats] = useState<CertificateStats | null>(null);
  const [history, setHistory] = useState<PaginatedCertificateHistory>(EMPTY_HISTORY);
  const [page, setPage] = useState(1);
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
        const [nextStats, nextHistory] = await Promise.all([
          getStats(),
          getCertificateHistory(undefined, {
            page,
            pageSize: DEFAULT_PAGE_SIZE,
          }),
        ]);

        if (isCancelled) return;
        setStats(nextStats);
        setHistory(nextHistory);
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
  }, [isConfigured, page, refreshTick]);

  const handleRefresh = () => {
    if (!isConfigured) return;
    setIsLoading(true);
    setErrorMessage(null);
    setRefreshTick((prev) => prev + 1);
  };

  const handlePageChange = (nextPage: number) => {
    if (nextPage === page || nextPage < 1 || nextPage > history.totalPages) {
      return;
    }
    setIsLoading(true);
    setPage(nextPage);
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
        <div className="alert alert-warning d-flex justify-content-between align-items-center gap-2 mb-3" role="alert">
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

      {/* Recent Event History Table with Pagination */}
      <div className="card shadow-sm">
        <div className="card-header bg-white d-flex flex-wrap justify-content-between align-items-center gap-2 py-3">
          <div>
            <h3 className="h5 fw-semibold mb-0">Lịch sử sự kiện gần đây</h3>
            <span className="text-muted small">
              Event logs <code>CertificateIssued</code> &amp; <code>CertificateRevoked</code>
            </span>
          </div>
          <span className="badge text-bg-secondary">
            {history.totalItems} sự kiện
          </span>
        </div>

        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th scope="col">Sự kiện</th>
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
              {isLoading && history.items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-4 text-muted">
                    Đang tải lịch sử sự kiện từ blockchain...
                  </td>
                </tr>
              ) : history.items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-4 text-muted">
                    Chưa có sự kiện cấp phát hoặc thu hồi nào được ghi nhận.
                  </td>
                </tr>
              ) : (
                history.items.map((event) => {
                  const isIssued = event.eventName === "CertificateIssued";
                  const detailUrl = `/certificate/${encodeURIComponent(event.certId)}`;
                  const explorerUrl = getExplorerTxUrl(event.transactionHash);

                  return (
                    <tr key={`${event.transactionHash}-${event.logIndex ?? event.certId}-${event.eventName}`}>
                      <td>
                        <span
                          className={`badge ${isIssued ? "text-bg-success" : "text-bg-danger"}`}
                        >
                          {isIssued ? "Đã cấp" : "Đã thu hồi"}
                        </span>
                        {!isIssued && event.reasonCode ? (
                          <div className="small text-muted mt-1">
                            {REVOKE_REASON_LABELS[event.reasonCode] ?? `Reason #${event.reasonCode}`}
                          </div>
                        ) : null}
                        {isIssued && event.replacesCertId ? (
                          <div className="small text-muted mt-1">
                            Cấp lại thay thế: <code>{event.replacesCertId}</code>
                          </div>
                        ) : null}
                      </td>

                      <td>
                        <Link to={detailUrl} className="fw-semibold font-monospace text-decoration-none">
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
        </div>

        {history.totalItems > 0 && (
          <div className="card-footer bg-white d-flex flex-wrap justify-content-between align-items-center gap-2 py-2">
            <div className="small text-muted">
              Trang <strong>{history.page}</strong> / {history.totalPages} (Hiển thị{" "}
              {history.items.length} / {history.totalItems} sự kiện)
            </div>

            <nav aria-label="Event history pagination">
              <ul className="pagination pagination-sm mb-0">
                <li className={`page-item ${history.page <= 1 || isLoading ? "disabled" : ""}`}>
                  <button
                    type="button"
                    className="page-link"
                    onClick={() => handlePageChange(history.page - 1)}
                    disabled={history.page <= 1 || isLoading}
                  >
                    Trước
                  </button>
                </li>
                <li className="page-item active" aria-current="page">
                  <span className="page-link">{history.page}</span>
                </li>
                <li
                  className={`page-item ${
                    history.page >= history.totalPages || isLoading ? "disabled" : ""
                  }`}
                >
                  <button
                    type="button"
                    className="page-link"
                    onClick={() => handlePageChange(history.page + 1)}
                    disabled={history.page >= history.totalPages || isLoading}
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
