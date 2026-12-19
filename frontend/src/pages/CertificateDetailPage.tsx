import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useLanguage } from "../hooks/useLanguage";
import {
  verifyCertificateTwoLayer,
  type TwoLayerVerificationResult,
} from "../services/contractService";
import { formatIssueDate } from "../utils/formatters";
import { formatFriendlyRpcError } from "../utils/rpcErrors";

interface LoadedCertificateState {
  certId: string;
  result: TwoLayerVerificationResult;
}

export function CertificateDetailPage() {
  const { lang, t } = useLanguage();
  const { certId } = useParams<{ certId: string }>();
  const [loaded, setLoaded] = useState<LoadedCertificateState | null>(null);

  useEffect(() => {
    if (!certId) {
      return;
    }

    let cancelled = false;

    const loadCertificate = async () => {
      const res = await verifyCertificateTwoLayer(certId);
      if (!cancelled) {
        setLoaded({ certId, result: res });
      }
    };

    void loadCertificate();

    return () => {
      cancelled = true;
    };
  }, [certId]);

  const isLoading = Boolean(certId) && loaded?.certId !== certId;
  const result = certId && loaded?.certId === certId ? loaded.result : null;
  const cert = result?.certificate ?? null;

  return (
    <div className="py-4">
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <h2 className="mb-0">{t.detail.title}</h2>
        <div className="d-flex gap-2 d-print-none">
          {cert && (
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              onClick={() => window.print()}
            >
              {t.common.printReport}
            </button>
          )}
          {certId && (
            <Link
              to={`/verify/${encodeURIComponent(certId)}`}
              className="btn btn-primary btn-sm"
            >
              {t.detail.verifyPdfBtn}
            </Link>
          )}
          <Link to="/verify" className="btn btn-outline-secondary btn-sm">
            {t.detail.backToVerify}
          </Link>
        </div>
      </div>

      {isLoading && <div className="alert alert-info">{t.detail.loading}</div>}

      {!isLoading && result?.status === "rpc_error" && (
        <div className="alert alert-danger">
          <strong>{t.detail.rpcErrorPrefix}</strong>{" "}
          {formatFriendlyRpcError(result.errorMessage, t, t.hints.errRpcUnreachable)}
        </div>
      )}

      {!isLoading && result?.status === "not_found" && (
        <div className="alert alert-secondary">
          {t.detail.notFoundText} <code>{certId}</code>.
        </div>
      )}

      {!isLoading && cert && (
        <div className="card">
          <div className="card-header d-flex justify-content-between align-items-center">
            <span>
              {t.detail.certIdLabel} <code>{cert.certId}</code>
            </span>
            {cert.isRevoked ? (
              <span className="badge bg-danger">{t.detail.badgeRevoked}</span>
            ) : (
              <span className="badge bg-success">{t.detail.badgeActive}</span>
            )}
          </div>
          <div className="card-body">
            <dl className="row mb-0">
              <dt className="col-sm-3">{t.detail.fieldIssuer}</dt>
              <dd className="col-sm-9 text-break">
                <code>{cert.issuer}</code>
              </dd>

              <dt className="col-sm-3">{t.detail.fieldIssueDate}</dt>
              <dd className="col-sm-9">{formatIssueDate(cert.issuedAt, lang)}</dd>

              <dt className="col-sm-3">{t.detail.fieldSha256}</dt>
              <dd className="col-sm-9 text-break">
                <code>{cert.documentHash}</code>
              </dd>

              <dt className="col-sm-3">{t.detail.fieldRevocationStatus}</dt>
              <dd className="col-sm-9">
                {cert.isRevoked ? (
                  <span className="text-danger fw-semibold">
                    {t.detail.statusRevokedPrefix} (
                    {t.revokeReasons[cert.revokeReasonCode] ?? `Code ${cert.revokeReasonCode}`})
                  </span>
                ) : (
                  <span className="text-success fw-semibold">{t.detail.statusActive}</span>
                )}
              </dd>

              <dt className="col-sm-3">{t.detail.fieldReplaces}</dt>
              <dd className="col-sm-9">
                {cert.replacesCertId ? (
                  <Link to={`/certificate/${encodeURIComponent(cert.replacesCertId)}`}>
                    <code>{cert.replacesCertId}</code>
                  </Link>
                ) : (
                  <span className="text-muted">{t.detail.replacesNone}</span>
                )}
              </dd>
            </dl>
          </div>
        </div>
      )}
    </div>
  );
}
