import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  REVOKE_REASON_LABELS,
  verifyCertificateTwoLayer,
  type TwoLayerVerificationResult,
} from "../services/contractService";
import { formatIssueDate } from "../utils/formatters";

export function CertificateDetailPage() {
  const { certId } = useParams<{ certId: string }>();
  const [isLoading, setIsLoading] = useState(true);
  const [result, setResult] = useState<TwoLayerVerificationResult | null>(null);

  useEffect(() => {
    if (!certId) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);

    void verifyCertificateTwoLayer(certId).then((res) => {
      if (!cancelled) {
        setResult(res);
        setIsLoading(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [certId]);

  const cert = result?.certificate ?? null;

  return (
    <div className="py-4">
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <h2 className="mb-0">Certificate Detail</h2>
        <div className="d-flex gap-2">
          {certId && (
            <Link
              to={`/verify/${certId}`}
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
                  <Link to={`/certificate/${cert.replacesCertId}`}>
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
