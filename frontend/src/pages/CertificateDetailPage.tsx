import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  REVOKE_REASON_LABELS,
  verifyCertificateTwoLayer,
  type TwoLayerVerificationResult,
} from "../services/contractService";
import { formatIssueDate } from "../utils/formatters";

interface LoadedCertificateState {
  certId: string;
  result: TwoLayerVerificationResult;
}

export function CertificateDetailPage() {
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
        <h2 className="mb-0">Certificate Detail</h2>
        <div className="d-flex gap-2 d-print-none">
          {cert && (
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              onClick={() => window.print()}
            >
              Print / Save Report
            </button>
          )}
          {certId && (
            <Link
              to={`/verify/${encodeURIComponent(certId)}`}
              className="btn btn-primary btn-sm"
            >
              Verify PDF Integrity
            </Link>
          )}
          <Link to="/verify" className="btn btn-outline-secondary btn-sm">
            Back to Verify
          </Link>
        </div>
      </div>

      {isLoading && (
        <div className="alert alert-info">Loading certificate from blockchain...</div>
      )}

      {!isLoading && result?.status === "rpc_error" && (
        <div className="alert alert-danger">
          <strong>RPC Error:</strong> {result.errorMessage}
        </div>
      )}

      {!isLoading && result?.status === "not_found" && (
        <div className="alert alert-secondary">
          No certificate found on-chain for ID <code>{certId}</code>.
        </div>
      )}

      {!isLoading && cert && (
        <div className="card">
          <div className="card-header d-flex justify-content-between align-items-center">
            <span>
              Certificate ID: <code>{cert.certId}</code>
            </span>
            {cert.isRevoked ? (
              <span className="badge bg-danger">REVOKED</span>
            ) : (
              <span className="badge bg-success">ACTIVE ON-CHAIN</span>
            )}
          </div>
          <div className="card-body">
            <dl className="row mb-0">
              <dt className="col-sm-3">Issuer Address</dt>
              <dd className="col-sm-9 text-break">
                <code>{cert.issuer}</code>
              </dd>

              <dt className="col-sm-3">Issue Date</dt>
              <dd className="col-sm-9">{formatIssueDate(cert.issuedAt)}</dd>

              <dt className="col-sm-3">Document SHA-256</dt>
              <dd className="col-sm-9 text-break">
                <code>{cert.documentHash}</code>
              </dd>

              <dt className="col-sm-3">Revocation Status</dt>
              <dd className="col-sm-9">
                {cert.isRevoked ? (
                  <span className="text-danger fw-semibold">
                    Revoked (
                    {REVOKE_REASON_LABELS[cert.revokeReasonCode] ??
                      `Code ${cert.revokeReasonCode}`}
                    )
                  </span>
                ) : (
                  <span className="text-success fw-semibold">Active</span>
                )}
              </dd>

              <dt className="col-sm-3">Replaces Certificate</dt>
              <dd className="col-sm-9">
                {cert.replacesCertId ? (
                  <Link to={`/certificate/${encodeURIComponent(cert.replacesCertId)}`}>
                    <code>{cert.replacesCertId}</code>
                  </Link>
                ) : (
                  <span className="text-muted">None (Original issuance)</span>
                )}
              </dd>
            </dl>
          </div>
        </div>
      )}
    </div>
  );
}
