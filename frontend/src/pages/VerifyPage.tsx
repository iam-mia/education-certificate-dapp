import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { useLanguage } from "../hooks/useLanguage";
import {
  CONTRACT_ADDRESS,
  verifyCertificateTwoLayer,
  type TwoLayerVerificationResult,
} from "../services/contractService";
import type { VerificationStatus } from "../types/certificate";
import { formatIssueDate, shortenAddress } from "../utils/formatters";
import { computeFileSha256 } from "../utils/hashUtils";
import { formatFriendlyRpcError } from "../utils/rpcErrors";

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
  const { lang, t } = useLanguage();
  const { certId: routeCertId } = useParams<{ certId?: string }>();
  const [certId, setCertId] = useState(routeCertId ?? "");
  const [prevRouteCertId, setPrevRouteCertId] = useState(routeCertId);
  const [pdfFileName, setPdfFileName] = useState<string | null>(null);
  const [computedHash, setComputedHash] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(Boolean(routeCertId));
  const [fileError, setFileError] = useState<string | null>(null);
  const [result, setResult] = useState<TwoLayerVerificationResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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
      setFileError(t.verify.invalidPdfError);
      e.target.value = "";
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
      setFileError(formatFriendlyRpcError(err, t, t.verify.hashPdfError));
    } finally {
      e.target.value = "";
    }
  };

  const handleClearPdf = () => {
    setPdfFileName(null);
    setComputedHash(null);
    setFileError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    if (certId.trim() && result) {
      void runVerification(certId);
    }
  };

  const statusMeta = result ? STATUS_BADGES[result.status] : null;

  return (
    <div className="py-4">
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <div>
          <h2 className="mb-1">{t.verify.title}</h2>
          <p className="text-muted mb-0">{t.verify.subtitle}</p>
        </div>
        {result && result.status !== "rpc_error" && (
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm d-print-none"
            onClick={() => window.print()}
          >
            {t.common.printReport}
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="card mb-4 d-print-none">
        <div className="card-body">
          <div className="row g-3">
            <div className="col-md-7">
              <label htmlFor="certIdInput" className="form-label fw-semibold">
                {t.verify.layer1Label}
              </label>
              <div className="input-group">
                <input
                  id="certIdInput"
                  type="text"
                  className="form-control"
                  placeholder={t.verify.certIdPlaceholder}
                  value={certId}
                  onChange={(e) => setCertId(e.target.value)}
                />
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={isLoading || !certId.trim()}
                >
                  {isLoading ? t.verify.checking : t.verify.verifyButton}
                </button>
              </div>
            </div>

            <div className="col-md-5">
              <div className="d-flex justify-content-between align-items-center">
                <label htmlFor="pdfFileInput" className="form-label fw-semibold mb-1">
                  {t.verify.layer2Label}
                </label>
                {pdfFileName && (
                  <button
                    type="button"
                    className="btn btn-link btn-sm p-0 text-decoration-none"
                    onClick={handleClearPdf}
                  >
                    {t.hints.verifyClearFile}
                  </button>
                )}
              </div>
              <input
                ref={fileInputRef}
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
            <span className="fw-semibold">{t.verify.resultHeader}</span>
            <span className={`badge ${statusMeta.badgeClass}`}>{statusMeta.label}</span>
          </div>
          <div className="card-body">
            <div className={`alert ${statusMeta.alertClass}`}>
              {result.status === "valid" && result.checkedPdfHash && (
                <>
                  <strong>{t.verify.validFullPrefix}</strong> {t.verify.validFullText}
                </>
              )}
              {result.status === "valid" && !result.checkedPdfHash && (
                <>
                  <strong>{t.verify.validLayer1Prefix}</strong> {t.verify.validLayer1TextBefore}{" "}
                  <em>{t.verify.validLayer1Em}</em> {t.verify.validLayer1TextAfter}
                </>
              )}
              {result.status === "revoked" && (
                <>
                  <strong>{t.verify.revokedPrefix}</strong> {t.verify.revokedText}
                </>
              )}
              {result.status === "hash_mismatch" && (
                <>
                  <strong>{t.verify.mismatchPrefix}</strong> {t.verify.mismatchText}
                </>
              )}
              {result.status === "not_found" && (
                <>
                  <strong>{t.verify.notFoundPrefix}</strong>{" "}
                  {result.errorMessage ?? t.verify.notFoundDefault}
                </>
              )}
              {result.status === "rpc_error" && (
                <>
                  <strong>{t.verify.rpcErrorPrefix}</strong>{" "}
                  {formatFriendlyRpcError(
                    result.errorMessage,
                    t,
                    `${t.verify.rpcErrorBefore}${result.errorMessage ?? ""}${t.verify.rpcErrorAfter}`
                  )}
                </>
              )}
            </div>

            {result.certificate && (
              <>
                <dl className="row mb-3">
                  <dt className="col-sm-3">{t.verify.fieldCertId}</dt>
                  <dd className="col-sm-9">
                    <code>{result.certificate.certId}</code>
                  </dd>

                  <dt className="col-sm-3">{t.verify.fieldIssuer}</dt>
                  <dd className="col-sm-9" title={result.certificate.issuer}>
                    <code>{shortenAddress(result.certificate.issuer, 6)}</code>
                  </dd>

                  <dt className="col-sm-3">{t.verify.fieldIssueDate}</dt>
                  <dd className="col-sm-9">
                    {formatIssueDate(result.certificate.issuedAt, lang)}
                  </dd>

                  <dt className="col-sm-3">{t.verify.fieldSha256}</dt>
                  <dd className="col-sm-9 text-break">
                    <code>{result.certificate.documentHash}</code>
                  </dd>

                  {result.certificate.isRevoked && (
                    <>
                      <dt className="col-sm-3">{t.verify.fieldRevokeReason}</dt>
                      <dd className="col-sm-9 text-danger">
                        {t.revokeReasons[result.certificate.revokeReasonCode] ??
                          `Code ${result.certificate.revokeReasonCode}`}
                      </dd>
                    </>
                  )}

                  {result.certificate.replacesCertId && (
                    <>
                      <dt className="col-sm-3">{t.verify.fieldReplaces}</dt>
                      <dd className="col-sm-9">
                        <Link
                          to={`/certificate/${encodeURIComponent(result.certificate.replacesCertId)}`}
                        >
                          {result.certificate.replacesCertId}
                        </Link>
                      </dd>
                    </>
                  )}
                </dl>

                <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 border-top pt-3 small text-muted">
                  <span>
                    {t.verify.contractLabel}{" "}
                    <code>{CONTRACT_ADDRESS || t.verify.notConfigured}</code>
                  </span>
                  <Link
                    to={`/certificate/${encodeURIComponent(result.certificate.certId)}`}
                    className="btn btn-sm btn-outline-primary d-print-none"
                  >
                    {t.verify.viewFullDetail}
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
