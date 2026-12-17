import { useState, type FormEvent } from "react";
import { isAddress } from "ethers";
import { useWallet } from "../hooks/useWallet";
import {
  CONTRACT_ADDRESS,
  EXPECTED_CHAIN_ID,
  getCertificate,
  getReadProvider,
  grantIssuerRole,
  revokeCertificate,
  revokeIssuerRole,
} from "../services/contractService";

const REVOKE_REASON_LABELS: Record<number, string> = {
  1: "Sai thông tin",
  2: "Gian lận",
  3: "Sai thẩm quyền",
  4: "Khác",
};

function shorten(value: string): string {
  return `${value.slice(0, 6)}...${value.slice(-4)}`;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Giao dịch thất bại.";
}

function getErrorDetails(error: unknown): string {
  const values: string[] = [];
  const visited = new Set<object>();
  const inspect = (value: unknown, depth: number): void => {
    if (depth > 4 || value === null || value === undefined) {
      return;
    }
    if (typeof value === "string" || typeof value === "number") {
      values.push(String(value));
      return;
    }
    if (typeof value !== "object" || visited.has(value)) {
      return;
    }

    visited.add(value);
    const details = value as Record<string, unknown>;
    for (const key of ["message", "shortMessage", "reason", "code", "errorName", "name"]) {
      const detail = details[key];
      if (typeof detail === "string" || typeof detail === "number") {
        values.push(String(detail));
      }
    }
    for (const key of ["error", "info", "cause", "data", "revert"]) {
      inspect(details[key], depth + 1);
    }
  };

  inspect(error, 0);
  return values.join(" ").toLowerCase();
}

function isUserCancelledTransaction(error: unknown): boolean {
  const details = getErrorDetails(error);
  return (
    details.includes("action_rejected") ||
    details.includes("4001") ||
    details.includes("user rejected") ||
    details.includes("user denied")
  );
}

function getTransactionErrorMessage(error: unknown): string {
  if (isUserCancelledTransaction(error)) {
    return "Bạn đã hủy giao dịch trong MetaMask.";
  }

  const details = getErrorDetails(error);
  if (details.includes("certificate already revoked")) {
    return "Văn bằng đã được thu hồi trước đó.";
  }
  if (details.includes("certificate not found")) {
    return "Không tìm thấy văn bằng.";
  }
  if (details.includes("invalid reason code")) {
    return "Mã lý do thu hồi không hợp lệ.";
  }
  if (
    details.includes("not authorized to revoke") ||
    details.includes("missing role")
  ) {
    return "Ví hiện tại không có quyền thu hồi văn bằng.";
  }
  if (details.includes("insufficient funds")) {
    return "Ví không đủ ETH để trả phí giao dịch.";
  }

  return getErrorMessage(error);
}

export function AdminPage() {
  const wallet = useWallet();
  const [roleAddress, setRoleAddress] = useState("");
  const [roleAction, setRoleAction] = useState<"grant" | "revoke" | null>(null);
  const [roleFeedback, setRoleFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [certId, setCertId] = useState("");
  const [reasonCode, setReasonCode] = useState(1);
  const [isRevoking, setIsRevoking] = useState(false);
  const [revokeFeedback, setRevokeFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [replacesCertId, setReplacesCertId] = useState("");
  const [isCheckingReissue, setIsCheckingReissue] = useState(false);
  const [reissueResult, setReissueResult] = useState<
    | { kind: "not_found" }
    | { kind: "active" }
    | { kind: "revoked"; certId: string }
    | { kind: "error"; message: string }
    | null
  >(null);

  const hasConnectedWallet = Boolean(wallet.address);
  const canRevoke = hasConnectedWallet && (wallet.isAdmin || wallet.isIssuer);
  const canManageRoles = hasConnectedWallet && wallet.isAdmin && !wallet.isCheckingRoles;

  const verifyTransactionNetwork = async (signer: Awaited<ReturnType<typeof wallet.getSigner>>) => {
    if (!CONTRACT_ADDRESS) {
      throw new Error("Chưa cấu hình VITE_CONTRACT_ADDRESS.");
    }
    if (!Number.isInteger(EXPECTED_CHAIN_ID)) {
      throw new Error("VITE_CHAIN_ID không hợp lệ.");
    }
    if (!signer.provider) {
      throw new Error("Không thể đọc mạng từ ví MetaMask.");
    }

    const network = await signer.provider.getNetwork();
    const actualChainId = Number(network.chainId);
    if (actualChainId !== EXPECTED_CHAIN_ID) {
      throw new Error(
        `Sai mạng: ví đang ở chain ID ${actualChainId}, cần chuyển về chain ID ${EXPECTED_CHAIN_ID}.`
      );
    }

    const code = await signer.provider.getCode(CONTRACT_ADDRESS);
    if (code === "0x") {
      throw new Error(
        `Không tìm thấy contract tại ${CONTRACT_ADDRESS} trên chain ID ${actualChainId}. Kiểm tra cấu hình địa chỉ contract.`
      );
    }
  };

  const handleRoleChange = async (action: "grant" | "revoke") => {
    setRoleFeedback(null);
    if (!isAddress(roleAddress)) {
      setRoleFeedback({ ok: false, message: "Địa chỉ ví không hợp lệ." });
      return;
    }

    setRoleAction(action);
    try {
      const signer = await wallet.getSigner();
      await verifyTransactionNetwork(signer);
      const txHash =
        action === "grant"
          ? await grantIssuerRole(signer, roleAddress)
          : await revokeIssuerRole(signer, roleAddress);
      await wallet.refreshRoles();
      setRoleFeedback({
        ok: true,
        message: `${action === "grant" ? "Đã cấp" : "Đã tước"} ISSUER_ROLE. Tx: ${shorten(txHash)}`,
      });
    } catch (error) {
      setRoleFeedback({ ok: false, message: getTransactionErrorMessage(error) });
    } finally {
      setRoleAction(null);
    }
  };

  const handleRevoke = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setRevokeFeedback(null);
    const trimmedId = certId.trim();
    if (!trimmedId) {
      setRevokeFeedback({ ok: false, message: "Nhập mã văn bằng cần thu hồi." });
      return;
    }
    if (!window.confirm(`Bạn chắc chắn muốn thu hồi văn bằng ${trimmedId}? Thao tác này không thể hoàn tác.`)) {
      return;
    }

    setIsRevoking(true);
    try {
      const signer = await wallet.getSigner();
      await verifyTransactionNetwork(signer);
      const txHash = await revokeCertificate(signer, trimmedId, reasonCode);
      setRevokeFeedback({
        ok: true,
        message: `Đã thu hồi văn bằng. Tx: ${shorten(txHash)}`,
      });
    } catch (error) {
      setRevokeFeedback({ ok: false, message: getTransactionErrorMessage(error) });
    } finally {
      setIsRevoking(false);
    }
  };

  const handleReissueCheck = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedId = replacesCertId.trim();
    setReissueResult(null);
    if (!trimmedId) {
      setReissueResult({ kind: "error", message: "Nhập mã văn bằng cũ cần kiểm tra." });
      return;
    }

    setIsCheckingReissue(true);
    try {
      const certificate = await getCertificate(getReadProvider(), trimmedId);
      if (!certificate.exists) {
        setReissueResult({ kind: "not_found" });
      } else if (!certificate.isRevoked) {
        setReissueResult({ kind: "active" });
      } else {
        setReissueResult({ kind: "revoked", certId: certificate.certId });
      }
    } catch (error) {
      setReissueResult({ kind: "error", message: getErrorMessage(error) });
    } finally {
      setIsCheckingReissue(false);
    }
  };

  const roleBadge =
    wallet.chainId !== null && wallet.chainId !== EXPECTED_CHAIN_ID
      ? <span className="badge text-bg-warning">Sai mạng - chưa kiểm tra quyền</span>
      : wallet.isCheckingRoles
        ? <span className="badge text-bg-secondary">Đang kiểm tra quyền</span>
        : wallet.isAdmin && wallet.isIssuer
      ? <>
          <span className="badge text-bg-success me-1">Admin</span>
          <span className="badge text-bg-info">Issuer</span>
        </>
        : wallet.isAdmin
          ? <span className="badge text-bg-primary">Admin</span>
          : wallet.isIssuer
            ? <span className="badge text-bg-info">Issuer</span>
            : <span className="badge text-bg-secondary">Không có quyền</span>;

  return (
    <div className="py-4">
      <h2 className="mb-3">Admin Portal</h2>
      <p className="text-muted">
        Kết nối ví được kiểm tra quyền trực tiếp từ smart contract; contract vẫn xác thực quyền khi gửi giao dịch.
      </p>

      <div className="row g-4 mt-1">
        <div className="col-lg-6">
          <div className="card h-100">
            <div className="card-header fw-semibold">Wallet Status</div>
            <div className="card-body">
              <p className="mb-2">
                <strong>Connected Wallet:</strong>{" "}
                {wallet.address ? <code title={wallet.address}>{shorten(wallet.address)}</code> : "Not connected"}
              </p>
              <p className="mb-3">
                <strong>Chain ID:</strong> {wallet.chainId ?? "—"}
                <span className="ms-3"><strong>Vai trò:</strong> {roleBadge}</span>
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => void wallet.connect()}
                disabled={!wallet.isMetaMaskInstalled || wallet.isConnecting}
              >
                {wallet.isConnecting
                  ? "Đang kết nối..."
                  : wallet.isMetaMaskInstalled
                    ? "Connect MetaMask"
                    : "Cần cài MetaMask"}
              </button>
              {wallet.error && <p className="text-danger small mt-3 mb-0">{wallet.error}</p>}
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="card">
            <div className="card-header fw-semibold">Issue Certificate</div>
            <div className="card-body">
              <div className="mb-3">
                <label className="form-label">Certificate ID</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. CERT-2026-001"
                  disabled
                />
              </div>
              <div className="mb-3">
                <label className="form-label">Student Name</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Full name"
                  disabled
                />
              </div>
              <div className="mb-3">
                <label className="form-label">Course Name</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Course or degree title"
                  disabled
                />
              </div>
              <button type="button" className="btn btn-success" disabled>
                Issue Certificate (Coming Soon)
              </button>
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="card h-100">
            <div className="card-header fw-semibold">Role Management</div>
            <div className="card-body">
              <form onSubmit={(event) => {
                event.preventDefault();
                void handleRoleChange("grant");
              }}>
                <label htmlFor="issuer-account" className="form-label">Địa chỉ ví</label>
                <input
                  id="issuer-account"
                  className="form-control mb-3"
                  value={roleAddress}
                  onChange={(event) => setRoleAddress(event.target.value)}
                  placeholder="0x..."
                />
                <div className="d-flex gap-2">
                  <button
                    className="btn btn-success"
                    type="submit"
                    disabled={!canManageRoles || roleAction !== null}
                  >
                    {roleAction === "grant" ? "Đang cấp..." : "Grant ISSUER_ROLE"}
                  </button>
                  <button
                    className="btn btn-outline-danger"
                    type="button"
                    disabled={!canManageRoles || roleAction !== null}
                    onClick={() => void handleRoleChange("revoke")}
                  >
                    {roleAction === "revoke" ? "Đang tước..." : "Revoke ISSUER_ROLE"}
                  </button>
                </div>
              </form>
              {!canManageRoles && (
                <p className="text-muted small mt-3 mb-0">Chỉ ví có quyền Admin mới quản lý Issuer.</p>
              )}
              {roleFeedback && (
                <div className={`alert ${roleFeedback.ok ? "alert-success" : "alert-danger"} mt-3 mb-0`}>
                  {roleFeedback.message}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="card h-100">
            <div className="card-header fw-semibold">Revoke Certificate</div>
            <div className="card-body">
              <form onSubmit={(event) => void handleRevoke(event)}>
                <label htmlFor="revoke-cert-id" className="form-label">Certificate ID</label>
                <input
                  id="revoke-cert-id"
                  className="form-control mb-3"
                  value={certId}
                  onChange={(event) => setCertId(event.target.value)}
                  placeholder="e.g. CERT-2026-001"
                />
                <label htmlFor="revoke-reason" className="form-label">Lý do thu hồi</label>
                <select
                  id="revoke-reason"
                  className="form-select mb-3"
                  value={reasonCode}
                  onChange={(event) => setReasonCode(Number(event.target.value))}
                >
                  {Object.entries(REVOKE_REASON_LABELS).map(([code, label]) => (
                    <option key={code} value={code}>{code}: {label}</option>
                  ))}
                </select>
                <button className="btn btn-danger" type="submit" disabled={!canRevoke || isRevoking}>
                  {isRevoking ? "Đang gửi giao dịch..." : "Thu hồi văn bằng"}
                </button>
              </form>
              {!canRevoke && (
                <p className="text-muted small mt-3 mb-0">Cần kết nối ví Admin hoặc Issuer để thu hồi.</p>
              )}
              {revokeFeedback && (
                <div className={`alert ${revokeFeedback.ok ? "alert-success" : "alert-danger"} mt-3 mb-0`}>
                  {revokeFeedback.message}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="card h-100">
            <div className="card-header fw-semibold">Reissue Check</div>
            <div className="card-body">
              <form onSubmit={(event) => void handleReissueCheck(event)}>
                <label htmlFor="replaces-cert-id" className="form-label">Replaces Certificate ID</label>
                <div className="input-group">
                  <input
                    id="replaces-cert-id"
                    className="form-control"
                    value={replacesCertId}
                    onChange={(event) => setReplacesCertId(event.target.value)}
                    placeholder="Mã văn bằng cũ"
                  />
                  <button className="btn btn-outline-primary" type="submit" disabled={isCheckingReissue}>
                    {isCheckingReissue ? "Đang kiểm tra..." : "Kiểm tra"}
                  </button>
                </div>
              </form>
              {reissueResult?.kind === "not_found" && (
                <p className="text-danger mt-3 mb-0">Không tìm thấy văn bằng này.</p>
              )}
              {reissueResult?.kind === "active" && (
                <p className="text-warning-emphasis mt-3 mb-0">
                  Văn bằng tồn tại nhưng chưa thu hồi; chưa đủ điều kiện cấp lại.
                </p>
              )}
              {reissueResult?.kind === "revoked" && (
                <div className="alert alert-success mt-3 mb-0">
                  Văn bằng đã thu hồi, đủ điều kiện cấp lại. Mã cần điền vào luồng cấp phát Member 1:{" "}
                  <code>{reissueResult.certId}</code>
                </div>
              )}
              {reissueResult?.kind === "error" && (
                <p className="text-danger mt-3 mb-0">{reissueResult.message}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
