import { useState, type ChangeEvent, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { isAddress } from "ethers";
import { useWallet } from "../hooks/useWallet";
import {
  CONTRACT_ADDRESS,
  EXPECTED_CHAIN_ID,
  MAX_BATCH_SIZE,
  batchIssueCertificates,
  getCertificate,
  getReadProvider,
  grantIssuerRole,
  issueCertificate,
  revokeCertificate,
  revokeIssuerRole,
} from "../services/contractService";
import {
  downloadCertificatePdf,
  generateCertificatePdf,
  type GeneratedCertificatePdf,
} from "../utils/pdfGenerator";
import { computeFileSha256 } from "../utils/hashUtils";
import { getNetworkName } from "../services/walletService";

const REVOKE_REASON_LABELS: Record<number, string> = {
  1: "Sai thông tin",
  2: "Gian lận",
  3: "Sai thẩm quyền",
  4: "Khác",
};

interface CsvCertificateRow {
  lineNumber: number;
  certId: string;
  studentName: string;
  courseName: string;
  issueDate: string;
  error?: string;
}

function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function shorten(value: string): string {
  return `${value.slice(0, 6)}...${value.slice(-4)}`;
}

function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      fields.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  fields.push(current.trim());
  return fields;
}

function parseCertificatesCsv(csvText: string): CsvCertificateRow[] {
  const cleaned = csvText.replace(/^\uFEFF/, "");
  const rawLines = cleaned.split(/\r?\n/);
  const rows: CsvCertificateRow[] = [];
  const seenIds = new Map<string, number>();
  const defaultDate = getTodayIsoDate();

  let headerChecked = false;

  for (let idx = 0; idx < rawLines.length; idx++) {
    const rawLine = rawLines[idx];
    if (!rawLine.trim()) {
      continue;
    }

    const columns = parseCsvLine(rawLine);
    const lineNumber = idx + 1;

    if (!headerChecked) {
      headerChecked = true;
      const firstCol = (columns[0] ?? "").toLowerCase();
      const secondCol = (columns[1] ?? "").toLowerCase();
      if (
        firstCol === "certid" ||
        firstCol === "cert_id" ||
        firstCol === "certificate_id" ||
        secondCol === "studentname" ||
        secondCol === "student_name"
      ) {
        continue;
      }
    }

    const certId = (columns[0] ?? "").trim();
    const studentName = (columns[1] ?? "").trim();
    const courseName = (columns[2] ?? "").trim();
    const issueDate = (columns[3] ?? "").trim() || defaultDate;

    const errors: string[] = [];
    if (!certId) {
      errors.push("Thiếu Certificate ID");
    }
    if (!studentName) {
      errors.push("Thiếu tên sinh viên");
    }
    if (!courseName) {
      errors.push("Thiếu tên khóa học");
    }
    if (certId) {
      const firstSeenLine = seenIds.get(certId);
      if (firstSeenLine !== undefined) {
        errors.push(`Trùng Certificate ID với dòng ${firstSeenLine}`);
      } else {
        seenIds.set(certId, lineNumber);
      }
    }

    rows.push({
      lineNumber,
      certId,
      studentName,
      courseName,
      issueDate,
      error: errors.length > 0 ? errors.join("; ") : undefined,
    });
  }

  return rows;
}

function downloadSampleCsv(): void {
  const today = getTodayIsoDate();
  const sample = [
    "certId,studentName,courseName,issueDate",
    `CERT-2026-101,Nguyen Van An,Blockchain Engineering,${today}`,
    `CERT-2026-102,Tran Thi Binh,Smart Contract Security,${today}`,
    `CERT-2026-103,Le Hoang Cuong,Web3 Fullstack Development,${today}`,
  ].join("\n");

  const blob = new Blob([sample], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "sample-certificates.csv";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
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
  if (details.includes("certificate already exists")) {
    return "Mã văn bằng đã tồn tại trên blockchain.";
  }
  if (details.includes("document hash already used")) {
    return "Mã băm SHA-256 của file PDF này đã được đăng ký trước đó.";
  }
  if (details.includes("certificate id cannot be empty")) {
    return "Mã văn bằng không được để trống.";
  }
  if (details.includes("document hash cannot be empty")) {
    return "Mã băm tài liệu không hợp lệ.";
  }
  if (details.includes("replaced certificate not found")) {
    return "Không tìm thấy mã văn bằng cũ cần thay thế.";
  }
  if (details.includes("replaced certificate not revoked")) {
    return "Văn bằng cũ chưa bị thu hồi nên chưa thể cấp lại.";
  }
  if (details.includes("batch exceeds maximum size")) {
    return `Số lượng văn bằng vượt quá giới hạn tối đa ${MAX_BATCH_SIZE} mỗi giao dịch.`;
  }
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
    details.includes("accesscontrolunauthorizedaccount") ||
    details.includes("not authorized to revoke") ||
    details.includes("missing role")
  ) {
    return "Ví hiện tại không có đủ quyền để thực hiện giao dịch này.";
  }
  if (details.includes("insufficient funds")) {
    return "Ví không đủ ETH để trả phí giao dịch.";
  }

  return getErrorMessage(error);
}

export function AdminPage() {
  const wallet = useWallet();

  // Single issuance state (Member 1)
  const [singleIssueMode, setSingleIssueMode] = useState<"generate" | "upload">("generate");
  const [issueCertId, setIssueCertId] = useState("");
  const [issueStudentName, setIssueStudentName] = useState("");
  const [issueCourseName, setIssueCourseName] = useState("");
  const [issueDate, setIssueDate] = useState(getTodayIsoDate);
  const [issueReplacesId, setIssueReplacesId] = useState("");
  const [uploadedPdfName, setUploadedPdfName] = useState<string | null>(null);
  const [uploadedPdfHash, setUploadedPdfHash] = useState<string | null>(null);
  const [isIssuing, setIsIssuing] = useState(false);
  const [issueStatusText, setIssueStatusText] = useState<string | null>(null);
  const [generatedSinglePdf, setGeneratedSinglePdf] =
    useState<GeneratedCertificatePdf | null>(null);
  const [issueFeedback, setIssueFeedback] = useState<{
    ok: boolean;
    message: string;
    txHash?: string;
    certId?: string;
  } | null>(null);

  // Batch CSV issuance state (Member 1)
  const [csvFileName, setCsvFileName] = useState<string | null>(null);
  const [csvRows, setCsvRows] = useState<CsvCertificateRow[]>([]);
  const [batchGeneratedPdfs, setBatchGeneratedPdfs] = useState<
    Record<string, GeneratedCertificatePdf>
  >({});
  const [isBatchIssuing, setIsBatchIssuing] = useState(false);
  const [batchProgress, setBatchProgress] = useState<string | null>(null);
  const [batchFeedback, setBatchFeedback] = useState<{
    ok: boolean;
    message: string;
    txHash?: string;
  } | null>(null);

  // Role management, revocation & reissue check state (Member 3)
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
  const isReadyOnNetwork = hasConnectedWallet && !wallet.isWrongNetwork && !wallet.isCheckingRoles;
  const canIssue = isReadyOnNetwork && wallet.isIssuer;
  const canRevoke = isReadyOnNetwork && (wallet.isAdmin || wallet.isIssuer);
  const canManageRoles = isReadyOnNetwork && wallet.isAdmin;

  const validCsvRows = csvRows.filter((row) => !row.error);
  const errorCsvRows = csvRows.filter((row) => Boolean(row.error));
  const csvExceedsLimit = validCsvRows.length > MAX_BATCH_SIZE;
  const generatedBatchList = validCsvRows
    .map((row) => batchGeneratedPdfs[row.certId])
    .filter((item): item is GeneratedCertificatePdf => Boolean(item));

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

  const handlePreviewSinglePdf = async () => {
    setIssueFeedback(null);
    if (!issueCertId.trim() || !issueStudentName.trim() || !issueCourseName.trim()) {
      setIssueFeedback({
        ok: false,
        message: "Vui lòng nhập đầy đủ Certificate ID, Tên sinh viên và Khóa học.",
      });
      return;
    }

    setIsIssuing(true);
    setIssueStatusText("Đang tạo PDF + mã QR và tính SHA-256...");
    try {
      const generated = await generateCertificatePdf({
        certId: issueCertId,
        studentName: issueStudentName,
        courseName: issueCourseName,
        issueDate,
        replacesCertId: issueReplacesId,
      });
      setGeneratedSinglePdf(generated);
      downloadCertificatePdf(generated);
      setIssueFeedback({
        ok: true,
        message: `Đã tạo và tải PDF mẫu (${generated.fileName}). Bạn có thể kiểm tra trước khi ký lên blockchain.`,
      });
    } catch (error) {
      setIssueFeedback({ ok: false, message: getErrorMessage(error) });
    } finally {
      setIsIssuing(false);
      setIssueStatusText(null);
    }
  };

  const handleExistingPdfChange = async (event: ChangeEvent<HTMLInputElement>) => {
    setIssueFeedback(null);
    const file = event.target.files?.[0];
    if (!file) {
      setUploadedPdfName(null);
      setUploadedPdfHash(null);
      return;
    }

    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setUploadedPdfName(null);
      setUploadedPdfHash(null);
      setIssueFeedback({
        ok: false,
        message: "Vui lòng chọn tệp định dạng PDF (.pdf) hợp lệ.",
      });
      return;
    }

    try {
      setIssueStatusText("Đang tính mã băm SHA-256 của tệp PDF cục bộ...");
      const hash = await computeFileSha256(file);
      setUploadedPdfName(file.name);
      setUploadedPdfHash(hash);
    } catch (error) {
      setUploadedPdfName(null);
      setUploadedPdfHash(null);
      setIssueFeedback({ ok: false, message: getErrorMessage(error) });
    } finally {
      setIssueStatusText(null);
    }
  };

  const handleIssueSingle = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIssueFeedback(null);

    const trimmedCertId = issueCertId.trim();
    const trimmedStudent = issueStudentName.trim();
    const trimmedCourse = issueCourseName.trim();
    const trimmedReplaces = issueReplacesId.trim();

    if (!trimmedCertId) {
      setIssueFeedback({
        ok: false,
        message: "Vui lòng nhập Certificate ID.",
      });
      return;
    }

    if (singleIssueMode === "generate" && (!trimmedStudent || !trimmedCourse)) {
      setIssueFeedback({
        ok: false,
        message: "Vui lòng nhập đầy đủ Certificate ID, Tên sinh viên và Khóa học.",
      });
      return;
    }

    if (singleIssueMode === "upload" && !uploadedPdfHash) {
      setIssueFeedback({
        ok: false,
        message: "Vui lòng chọn tệp PDF có sẵn để tính mã băm SHA-256 trước khi ký.",
      });
      return;
    }

    setIsIssuing(true);
    try {
      let documentHash = uploadedPdfHash ?? "";
      let generated: GeneratedCertificatePdf | null = null;

      if (singleIssueMode === "generate") {
        setIssueStatusText("Đang tạo PDF + mã QR và tính SHA-256...");
        generated = await generateCertificatePdf({
          certId: trimmedCertId,
          studentName: trimmedStudent,
          courseName: trimmedCourse,
          issueDate,
          replacesCertId: trimmedReplaces,
        });
        setGeneratedSinglePdf(generated);
        documentHash = generated.documentHash;
      }

      setIssueStatusText("Đang chờ xác nhận giao dịch trên MetaMask...");
      const signer = await wallet.getSigner();
      await verifyTransactionNetwork(signer);

      const txHash = await issueCertificate(
        signer,
        trimmedCertId,
        documentHash,
        trimmedReplaces
      );

      if (generated) {
        downloadCertificatePdf(generated);
      }

      setIssueFeedback({
        ok: true,
        message: generated
          ? `Cấp phát thành công văn bằng ${generated.certId} và đã tự động tải PDF (${generated.fileName}).`
          : `Cấp phát thành công văn bằng ${trimmedCertId} từ tệp PDF có sẵn (${uploadedPdfName ?? "PDF"}).`,
        txHash,
        certId: trimmedCertId,
      });
    } catch (error) {
      setIssueFeedback({ ok: false, message: getTransactionErrorMessage(error) });
    } finally {
      setIsIssuing(false);
      setIssueStatusText(null);
    }
  };

  const handleCsvFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    setBatchFeedback(null);
    setBatchGeneratedPdfs({});
    const file = event.target.files?.[0];
    if (!file) {
      setCsvFileName(null);
      setCsvRows([]);
      return;
    }

    try {
      const content = await file.text();
      const parsed = parseCertificatesCsv(content);
      setCsvFileName(file.name);
      setCsvRows(parsed);
      if (parsed.length === 0) {
        setBatchFeedback({
          ok: false,
          message: "File CSV không có dữ liệu hợp lệ. Cần các cột: certId, studentName, courseName, issueDate.",
        });
      }
    } catch (error) {
      setCsvFileName(null);
      setCsvRows([]);
      setBatchFeedback({ ok: false, message: getErrorMessage(error) });
    }
  };

  const handleBatchIssue = async () => {
    setBatchFeedback(null);
    if (csvRows.length === 0) {
      setBatchFeedback({ ok: false, message: "Vui lòng chọn file CSV trước." });
      return;
    }
    if (errorCsvRows.length > 0) {
      setBatchFeedback({
        ok: false,
        message: `File CSV có ${errorCsvRows.length} dòng lỗi. Hãy sửa dữ liệu trước khi ký giao dịch.`,
      });
      return;
    }
    if (csvExceedsLimit) {
      setBatchFeedback({
        ok: false,
        message: `Số lượng dòng (${validCsvRows.length}) vượt quá giới hạn tối đa ${MAX_BATCH_SIZE} văn bằng/lần.`,
      });
      return;
    }

    setIsBatchIssuing(true);
    try {
      const generatedMap: Record<string, GeneratedCertificatePdf> = {};
      const certIds: string[] = [];
      const documentHashes: string[] = [];

      for (let i = 0; i < validCsvRows.length; i++) {
        const row = validCsvRows[i];
        setBatchProgress(
          `Đang tạo PDF + QR & tính SHA-256 (${i + 1}/${validCsvRows.length}): ${row.certId}...`
        );
        const generated = await generateCertificatePdf({
          certId: row.certId,
          studentName: row.studentName,
          courseName: row.courseName,
          issueDate: row.issueDate,
        });
        generatedMap[row.certId] = generated;
        certIds.push(generated.certId);
        documentHashes.push(generated.documentHash);
      }

      setBatchGeneratedPdfs(generatedMap);

      setBatchProgress(
        `Đang gửi giao dịch batchIssueCertificates (${certIds.length} văn bằng) qua MetaMask...`
      );
      const signer = await wallet.getSigner();
      await verifyTransactionNetwork(signer);

      const txHash = await batchIssueCertificates(signer, certIds, documentHashes);
      setBatchFeedback({
        ok: true,
        message: `Đã cấp phát hàng loạt thành công ${certIds.length} văn bằng trong 1 giao dịch.`,
        txHash,
      });
    } catch (error) {
      setBatchFeedback({ ok: false, message: getTransactionErrorMessage(error) });
    } finally {
      setIsBatchIssuing(false);
      setBatchProgress(null);
    }
  };

  const handleDownloadAllBatchPdfs = () => {
    generatedBatchList.forEach((pdf, index) => {
      setTimeout(() => {
        downloadCertificatePdf(pdf);
      }, index * 200);
    });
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
                <strong>Chain ID:</strong>{" "}
                {wallet.chainId !== null
                  ? `${wallet.chainId} (${getNetworkName(wallet.chainId)})`
                  : "—"}
                <span className="ms-3"><strong>Vai trò:</strong> {roleBadge}</span>
              </p>
              <div className="d-flex flex-wrap gap-2">
                {!wallet.address ? (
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
                ) : (
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm"
                    onClick={() => void wallet.refreshRoles()}
                    disabled={wallet.isCheckingRoles}
                  >
                    {wallet.isCheckingRoles ? "Đang kiểm tra..." : "Làm mới quyền"}
                  </button>
                )}

                {wallet.isWrongNetwork && (
                  <button
                    type="button"
                    className="btn btn-warning btn-sm fw-semibold"
                    onClick={() => void wallet.switchToExpectedNetwork()}
                    disabled={wallet.isSwitchingNetwork}
                  >
                    {wallet.isSwitchingNetwork
                      ? "Đang chuyển mạng..."
                      : `Chuyển sang ${getNetworkName(EXPECTED_CHAIN_ID)}`}
                  </button>
                )}
              </div>
              {wallet.error && <p className="text-danger small mt-3 mb-0">{wallet.error}</p>}
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="card h-100">
            <div className="card-header d-flex justify-content-between align-items-center flex-wrap gap-2">
              <span className="fw-semibold">Issue Single Certificate</span>
              <div className="btn-group btn-group-sm" role="group" aria-label="Single issuance mode">
                <button
                  type="button"
                  className={`btn ${singleIssueMode === "generate" ? "btn-primary" : "btn-outline-primary"}`}
                  onClick={() => {
                    setSingleIssueMode("generate");
                    setIssueFeedback(null);
                  }}
                  disabled={isIssuing}
                >
                  Tạo PDF + QR mới
                </button>
                <button
                  type="button"
                  className={`btn ${singleIssueMode === "upload" ? "btn-primary" : "btn-outline-primary"}`}
                  onClick={() => {
                    setSingleIssueMode("upload");
                    setIssueFeedback(null);
                  }}
                  disabled={isIssuing}
                >
                  Tải PDF có sẵn
                </button>
              </div>
            </div>
            <div className="card-body">
              <form onSubmit={(event) => void handleIssueSingle(event)}>
                <div className="row g-2 mb-3">
                  <div className={singleIssueMode === "generate" ? "col-sm-7" : "col-12"}>
                    <label htmlFor="issue-cert-id" className="form-label">Certificate ID</label>
                    <input
                      id="issue-cert-id"
                      type="text"
                      className="form-control"
                      placeholder="e.g. CERT-2026-001"
                      value={issueCertId}
                      onChange={(event) => setIssueCertId(event.target.value)}
                      disabled={isIssuing}
                      required
                    />
                  </div>
                  {singleIssueMode === "generate" && (
                    <div className="col-sm-5">
                      <label htmlFor="issue-date" className="form-label">Ngày cấp</label>
                      <input
                        id="issue-date"
                        type="date"
                        className="form-control"
                        value={issueDate}
                        onChange={(event) => setIssueDate(event.target.value)}
                        disabled={isIssuing}
                      />
                    </div>
                  )}
                </div>

                {singleIssueMode === "generate" ? (
                  <>
                    <div className="mb-3">
                      <label htmlFor="issue-student-name" className="form-label">Tên sinh viên</label>
                      <input
                        id="issue-student-name"
                        type="text"
                        className="form-control"
                        placeholder="Nguyễn Văn A"
                        value={issueStudentName}
                        onChange={(event) => setIssueStudentName(event.target.value)}
                        disabled={isIssuing}
                        required
                      />
                    </div>
                    <div className="mb-3">
                      <label htmlFor="issue-course-name" className="form-label">Khóa học / Chương trình</label>
                      <input
                        id="issue-course-name"
                        type="text"
                        className="form-control"
                        placeholder="Blockchain Engineering"
                        value={issueCourseName}
                        onChange={(event) => setIssueCourseName(event.target.value)}
                        disabled={isIssuing}
                        required
                      />
                    </div>
                  </>
                ) : (
                  <div className="mb-3">
                    <label htmlFor="existing-pdf-upload" className="form-label">
                      Chọn tệp PDF chứng chỉ có sẵn
                    </label>
                    <input
                      id="existing-pdf-upload"
                      type="file"
                      accept=".pdf,application/pdf"
                      className="form-control"
                      onChange={(event) => void handleExistingPdfChange(event)}
                      disabled={isIssuing}
                    />
                    {uploadedPdfName && uploadedPdfHash && (
                      <div className="border rounded p-2 bg-light mt-2 small">
                        <strong>SHA-256 ({uploadedPdfName}):</strong>
                        <div className="text-break mt-1">
                          <code>{uploadedPdfHash}</code>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="mb-3">
                  <label htmlFor="issue-replaces-id" className="form-label">
                    Replaces Certificate ID <span className="text-muted small">(tùy chọn, dùng khi cấp lại)</span>
                  </label>
                  <input
                    id="issue-replaces-id"
                    type="text"
                    className="form-control"
                    placeholder="Để trống nếu cấp mới"
                    value={issueReplacesId}
                    onChange={(event) => setIssueReplacesId(event.target.value)}
                    disabled={isIssuing}
                  />
                </div>
                <div className="d-flex flex-wrap gap-2">
                  <button
                    type="submit"
                    className="btn btn-success"
                    disabled={
                      !canIssue ||
                      isIssuing ||
                      (singleIssueMode === "upload" && !uploadedPdfHash)
                    }
                  >
                    {isIssuing
                      ? "Đang xử lý..."
                      : singleIssueMode === "generate"
                        ? "Tạo PDF + QR & Ký MetaMask"
                        : "Ký MetaMask với PDF đã chọn"}
                  </button>
                  {singleIssueMode === "generate" && (
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      disabled={isIssuing}
                      onClick={() => void handlePreviewSinglePdf()}
                    >
                      Tải PDF mẫu
                    </button>
                  )}
                </div>
              </form>

              {issueStatusText && (
                <p className="text-primary small mt-3 mb-0">{issueStatusText}</p>
              )}

              {!canIssue && (
                <p className="text-muted small mt-3 mb-0">
                  Cần kết nối ví có quyền <code>ISSUER_ROLE</code> để ký phát hành lên blockchain.
                </p>
              )}

              {generatedSinglePdf && (
                <div className="border rounded p-2 bg-light mt-3 small">
                  <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                    <strong>SHA-256 PDF ({generatedSinglePdf.fileName}):</strong>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-primary"
                      onClick={() => downloadCertificatePdf(generatedSinglePdf)}
                    >
                      Tải lại PDF
                    </button>
                  </div>
                  <div className="text-break mt-1">
                    <code>{generatedSinglePdf.documentHash}</code>
                  </div>
                </div>
              )}

              {issueFeedback && (
                <div className={`alert ${issueFeedback.ok ? "alert-success" : "alert-danger"} mt-3 mb-0`}>
                  <div>{issueFeedback.message}</div>
                  {issueFeedback.txHash && (
                    <div className="small mt-1">
                      Tx: <code title={issueFeedback.txHash}>{shorten(issueFeedback.txHash)}</code>
                      {issueFeedback.certId && (
                        <>
                          {" · "}
                          <Link to={`/verify/${encodeURIComponent(issueFeedback.certId)}`}>
                            Mở trang xác thực
                          </Link>
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="col-12">
          <div className="card">
            <div className="card-header d-flex justify-content-between align-items-center flex-wrap gap-2">
              <span className="fw-semibold">Batch Issue Certificates (CSV Upload)</span>
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary"
                onClick={downloadSampleCsv}
              >
                Tải file CSV mẫu
              </button>
            </div>
            <div className="card-body">
              <p className="text-muted small mb-3">
                Định dạng CSV: <code>certId,studentName,courseName,issueDate</code> (cột <code>issueDate</code> tùy chọn,
                tối đa {MAX_BATCH_SIZE} văn bằng mỗi giao dịch). Hệ thống sẽ tạo PDF + QR và tính SHA-256 cho từng dòng
                trước khi gọi <code>batchIssueCertificates</code>.
              </p>

              <div className="row g-3 align-items-end mb-3">
                <div className="col-md-6">
                  <label htmlFor="csv-upload-input" className="form-label fw-semibold">
                    Chọn file CSV danh sách sinh viên
                  </label>
                  <input
                    id="csv-upload-input"
                    type="file"
                    accept=".csv,text/csv"
                    className="form-control"
                    onChange={(event) => void handleCsvFileChange(event)}
                    disabled={isBatchIssuing}
                  />
                </div>
                <div className="col-md-6 d-flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn btn-success"
                    disabled={
                      !canIssue ||
                      isBatchIssuing ||
                      validCsvRows.length === 0 ||
                      errorCsvRows.length > 0 ||
                      csvExceedsLimit
                    }
                    onClick={() => void handleBatchIssue()}
                  >
                    {isBatchIssuing
                      ? "Đang cấp phát hàng loạt..."
                      : `Tạo PDF & Ký batchIssueCertificates (${validCsvRows.length})`}
                  </button>
                  {generatedBatchList.length > 0 && (
                    <button
                      type="button"
                      className="btn btn-outline-primary"
                      onClick={handleDownloadAllBatchPdfs}
                      disabled={isBatchIssuing}
                    >
                      Tải tất cả PDF ({generatedBatchList.length})
                    </button>
                  )}
                </div>
              </div>

              {csvFileName && (
                <div className="d-flex flex-wrap align-items-center gap-2 mb-3 small">
                  <span>
                    File: <strong>{csvFileName}</strong>
                  </span>
                  <span className="badge text-bg-secondary">Tổng: {csvRows.length}</span>
                  <span className="badge text-bg-success">Hợp lệ: {validCsvRows.length}</span>
                  {errorCsvRows.length > 0 && (
                    <span className="badge text-bg-danger">Lỗi: {errorCsvRows.length}</span>
                  )}
                  {csvExceedsLimit && (
                    <span className="badge text-bg-warning">
                      Vượt giới hạn {MAX_BATCH_SIZE} dòng
                    </span>
                  )}
                </div>
              )}

              {batchProgress && (
                <div className="alert alert-info py-2 small mb-3">{batchProgress}</div>
              )}

              {batchFeedback && (
                <div className={`alert ${batchFeedback.ok ? "alert-success" : "alert-danger"} mb-3`}>
                  <div>{batchFeedback.message}</div>
                  {batchFeedback.txHash && (
                    <div className="small mt-1">
                      Tx: <code title={batchFeedback.txHash}>{shorten(batchFeedback.txHash)}</code>
                    </div>
                  )}
                </div>
              )}

              {csvRows.length > 0 && (
                <div className="table-responsive">
                  <table className="table table-sm table-bordered align-middle mb-0">
                    <thead className="table-light">
                      <tr>
                        <th>Dòng</th>
                        <th>Certificate ID</th>
                        <th>Tên sinh viên</th>
                        <th>Khóa học</th>
                        <th>Ngày cấp</th>
                        <th>Trạng thái</th>
                        <th>PDF / SHA-256</th>
                      </tr>
                    </thead>
                    <tbody>
                      {csvRows.map((row) => {
                        const generated = row.certId ? batchGeneratedPdfs[row.certId] : undefined;
                        return (
                          <tr key={`${row.lineNumber}-${row.certId}`} className={row.error ? "table-danger" : undefined}>
                            <td>{row.lineNumber}</td>
                            <td>
                              <code>{row.certId || "—"}</code>
                            </td>
                            <td>{row.studentName || "—"}</td>
                            <td>{row.courseName || "—"}</td>
                            <td>{row.issueDate}</td>
                            <td>
                              {row.error ? (
                                <span className="text-danger small fw-semibold">{row.error}</span>
                              ) : generated ? (
                                <span className="badge text-bg-success">Đã tạo PDF</span>
                              ) : (
                                <span className="badge text-bg-secondary">Sẵn sàng</span>
                              )}
                            </td>
                            <td>
                              {generated ? (
                                <div className="d-flex align-items-center gap-2">
                                  <code className="small" title={generated.documentHash}>
                                    {shorten(generated.documentHash)}
                                  </code>
                                  <button
                                    type="button"
                                    className="btn btn-sm btn-outline-primary py-0 px-2"
                                    onClick={() => downloadCertificatePdf(generated)}
                                  >
                                    PDF
                                  </button>
                                </div>
                              ) : (
                                <span className="text-muted small">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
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
                  <div>
                    Văn bằng đã thu hồi, đủ điều kiện cấp lại. Mã cần điền vào luồng cấp phát Member 1:{" "}
                    <code>{reissueResult.certId}</code>
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-success mt-2"
                    onClick={() => setIssueReplacesId(reissueResult.certId)}
                  >
                    Điền vào form Cấp lại
                  </button>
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
