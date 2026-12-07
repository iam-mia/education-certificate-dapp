import { Link, useParams } from "react-router-dom";

export function CertificateDetailPage() {
  const { certId } = useParams<{ certId: string }>();

  return (
    <div className="py-4">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2 className="mb-0">Certificate Detail</h2>
        <Link to="/verify" className="btn btn-outline-secondary btn-sm">
          Back to Verify
        </Link>
      </div>

      <div className="card">
        <div className="card-header d-flex justify-content-between align-items-center">
          <span>Certificate ID: {certId ?? "N/A"}</span>
          <span className="badge bg-secondary">Placeholder</span>
        </div>
        <div className="card-body">
          <dl className="row mb-0">
            <dt className="col-sm-3">Student Name</dt>
            <dd className="col-sm-9 text-muted">Pending blockchain lookup</dd>

            <dt className="col-sm-3">Course Name</dt>
            <dd className="col-sm-9 text-muted">Pending blockchain lookup</dd>

            <dt className="col-sm-3">Issue Date</dt>
            <dd className="col-sm-9 text-muted">Pending blockchain lookup</dd>

            <dt className="col-sm-3">Revocation Status</dt>
            <dd className="col-sm-9 text-muted">Pending blockchain lookup</dd>

            <dt className="col-sm-3">Transaction Hash</dt>
            <dd className="col-sm-9 text-muted">Available after event log integration</dd>
          </dl>
        </div>
      </div>
    </div>
  );
}

