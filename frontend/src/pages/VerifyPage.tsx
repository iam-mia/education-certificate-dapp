import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import {
  CONTRACT_ADDRESS,
  REVOKE_REASON_LABELS,
  verifyCertificateTwoLayer,
  type TwoLayerVerificationResult,
} from "../services/contractService";
import type { VerificationStatus } from "../types/certificate";
import { formatIssueDate, shortenAddress } from "../utils/formatters";
import { computeFileSha256 } from "../utils/hashUtils";

const STATUS_BADGES: Record<
  VerificationStatus,
  { label: string; badgeClass: string; alertClass: string }
> = {
  valid: {
    label: "VALID",
    badgeClass: "bg-success",
    alertClass: "alert-success",
  },
  revoked: {
    label: "REVOKED",
    badgeClass: "bg-danger",
    alertClass: "alert-danger",
  },
  hash_mismatch: {
    label: "HASH MISMATCH",
    badgeClass: "bg-warning text-dark",
    alertClass: "alert-warning",
  },
  not_found: {
    label: "NOT FOUND",
    badgeClass: "bg-secondary",
    alertClass: "alert-secondary",
  },
  rpc_error: {
    label: "RPC ERROR",
    badgeClass: "bg-dark",
    alertClass: "alert-danger",
  },
};

export function VerifyPage() {
  const { certId: routeCertId } = useParams<{ certId?: string }>();
  const [certId, setCertId] = useState(routeCertId ?? "");
  const [prevRouteCertId, setPrevRouteCertId] = useState(routeCertId);
  const [pdfFileName, setPdfFileName] = useState<string | null>(null);
  const [computedHash, setComputedHash] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(Boolean(routeCertId));
  const [fileError, setFileError] = useState<string | null>(null);
  const [result, setResult] = useState<TwoLayerVerificationResult | null>(null);

  if (routeCertId !== prevRouteCertId) {
    setPrevRouteCertId(routeCertId);
    if (routeCertId) {
      setCertId(routeCertId);
      setIsLoading(true);
    }
  }

  const runVerification = useCallback(
    async (targetId: string, candidateHash?: string) => {
      setIsLoading(true);
      try {
        const res = await verifyCertificateTwoLayer(targetId, candidateHash);
        setResult(res);
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!routeCertId) {
      return;
    }

    let cancelled = false;

    const loadInitial = async () => {
      const res = await verifyCertificateTwoLayer(routeCertId);
      if (!cancelled) {
        setResult(res);
        setIsLoading(false);
      }
    };

    void loadInitial();

    return () => {
      cancelled = true;
    };
  }, [routeCertId]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runVerification(certId, computedHash ?? undefined);
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    setFileError(null);
    const file = e.target.files?.[0];
    if (!file) {
      setPdfFileName(null);
      setComputedHash(null);
      return;
    }

    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setFileError("Please select a valid PDF file.");
      return;
    }

    try {
      const hash = await computeFileSha256(file);
      setPdfFileName(file.name);
      setComputedHash(hash);
      if (certId.trim()) {
        await runVerification(certId, hash);
      }
    } catch (err) {
      setFileError(err instanceof Error ? err.message : "Failed to hash PDF file.");
    }
  };

  const statusMeta = result ? STATUS_BADGES[result.status] : null;

  return (
    <div className="py-4">
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <div>
          <h2 className="mb-1">Verify Certificate</h2>
          <p className="text-muted mb-0">
            Two-layer public verification: on-chain status lookup + browser-side PDF SHA-256 check. No wallet required.
          </p>
        </div>
        {result && result.status !== "rpc_error" && (
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm d-print-none"
            onClick={() => window.print()}
          >
            Print / Save Verification Report
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="card mb-4 d-print-none">
        <div className="card-body">
          <div className="row g-3">
            <div className="col-md-7">
              <label htmlFor="certIdInput" className="form-label fw-semibold">
                Layer 1 — Certificate ID (or scan QR)
              </label>
              <div className="input-group">
                <input
                  id="certIdInput"
                  type="text"
                  className="form-control"
                  placeholder="e.g. CERT-2026-001"
                  value={certId}
                  onChange={(e) => setCertId(e.target.value)}
                />
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={isLoading || !certId.trim()}
                >
                  {isLoading ? "Checking..." : "Verify"}
                </button>
              </div>
            </div>

            <div className="col-md-5">
              <label htmlFor="pdfFileInput" className="form-label fw-semibold">
                Layer 2 — PDF File (Optional SHA-256 Check)
              </label>
              <input
                id="pdfFileInput"
                type="file"
                accept=".pdf,application/pdf"
                className="form-control"
                onChange={handleFileChange}
              />
              {pdfFileName && computedHash && (
                <div className="form-text text-truncate" title={computedHash}>
                  SHA-256 ({pdfFileName}): <code>{computedHash}</code>
                </div>
              )}
              {fileError && <div className="text-danger small mt-1">{fileError}</div>}
            </div>
          </div>
        </div>
      </form>

      {result && statusMeta && (
        <div className="card">
          <div className="card-header d-flex justify-content-between align-items-center">
            <span className="fw-semibold">Verification Result</span>
            <span className={`badge ${statusMeta.badgeClass}`}>{statusMeta.label}</span>
          </div>
          <div className="card-body">
            <div className={`alert ${statusMeta.alertClass}`}>
              {result.status === "valid" && result.checkedPdfHash && (
                <>
                  <strong>Verified:</strong> Certificate is active on-chain and the uploaded PDF matches the registered SHA-256 hash.
                </>
              )}
              {result.status === "valid" && !result.checkedPdfHash && (
                <>
                  <strong>On-chain record is active.</strong> Note: PDF file integrity has <em>not</em> been checked yet — upload the PDF above to verify its SHA-256 hash.
                </>
              )}
              {result.status === "revoked" && (
                <>
                  <strong>Revoked:</strong> This certificate has been revoked by the issuing institution and is no longer valid.
                </>
              )}
              {result.status === "hash_mismatch" && (
                <>
                  <strong>Warning (Tampering Detected):</strong> The uploaded PDF does not match the SHA-256 hash stored on-chain.
                </>
              )}
              {result.status === "not_found" && (
                <>
                  <strong>Not Found:</strong>{" "}
                  {result.errorMessage ?? "No certificate record exists for this ID."}
                </>
              )}
              {result.status === "rpc_error" && (
                <>
                  <strong>Network / RPC Error:</strong> Unable to query the blockchain node (
                  {result.errorMessage}). Please verify your network connection and contract configuration.
                </>
              )}
            </div>

            {result.certificate && (
              <>
                <dl className="row mb-3">
                  <dt className="col-sm-3">Certificate ID</dt>
                  <dd className="col-sm-9">
                    <code>{result.certificate.certId}</code>
                  </dd>

                  <dt className="col-sm-3">Issuer Address</dt>
                  <dd className="col-sm-9" title={result.certificate.issuer}>
                    <code>{shortenAddress(result.certificate.issuer, 6)}</code>
                  </dd>

                  <dt className="col-sm-3">Issue Date</dt>
                  <dd className="col-sm-9">
                    {formatIssueDate(result.certificate.issuedAt)}
                  </dd>

                  <dt className="col-sm-3">On-Chain SHA-256</dt>
                  <dd className="col-sm-9 text-break">
                    <code>{result.certificate.documentHash}</code>
                  </dd>

                  {result.certificate.isRevoked && (
                    <>
                      <dt className="col-sm-3">Revocation Reason</dt>
                      <dd className="col-sm-9 text-danger">
                        {REVOKE_REASON_LABELS[result.certificate.revokeReasonCode] ??
                          `Code ${result.certificate.revokeReasonCode}`}
                      </dd>
                    </>
                  )}

                  {result.certificate.replacesCertId && (
                    <>
                      <dt className="col-sm-3">Replaces Certificate</dt>
                      <dd className="col-sm-9">
                        <Link to={`/certificate/${encodeURIComponent(result.certificate.replacesCertId)}`}>
                          {result.certificate.replacesCertId}
                        </Link>
                      </dd>
                    </>
                  )}
                </dl>

                <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 border-top pt-3 small text-muted">
                  <span>
                    Contract: <code>{CONTRACT_ADDRESS || "Not configured"}</code>
                  </span>
                  <Link
                    to={`/certificate/${encodeURIComponent(result.certificate.certId)}`}
                    className="btn btn-sm btn-outline-primary d-print-none"
                  >
                    View Full Detail
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
