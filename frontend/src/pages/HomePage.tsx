import { Link } from "react-router-dom";
import { CertificateDashboard } from "../components/CertificateDashboard";

export function HomePage() {
  return (
    <div className="py-4">
      <div className="p-5 mb-4 bg-light rounded-3 border">
        <div className="container-fluid py-2">
          <h1 className="display-6 fw-bold">Education Certificate Verification DApp</h1>
          <p className="col-lg-9 fs-5 text-muted">
            A decentralized application for issuing, looking up, and verifying
            academic certificates on an Ethereum-compatible blockchain.
          </p>
          <div className="d-flex flex-wrap gap-2 mt-3">
            <Link to="/verify" className="btn btn-primary">
              Verify a Certificate
            </Link>
            <Link to="/admin" className="btn btn-outline-secondary">
              Institution Admin Portal
            </Link>
          </div>
        </div>
      </div>

      <CertificateDashboard />

      <div className="row g-4">
        <div className="col-md-4">
          <div className="card h-100">
            <div className="card-body">
              <h5 className="card-title">Admin Issuance</h5>
              <p className="card-text text-muted">
                Authorized educational institutions can issue tamper-evident
                certificates and revoke compromised or invalid records.
              </p>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card h-100">
            <div className="card-body">
              <h5 className="card-title">Student Ownership</h5>
              <p className="card-text text-muted">
                Students receive a unique certificate ID that can be shared with
                employers or universities for instant verification.
              </p>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card h-100">
            <div className="card-body">
              <h5 className="card-title">Public Verification</h5>
              <p className="card-text text-muted">
                Anyone can look up a certificate ID and confirm whether it is
                valid, revoked, or not found without special permissions.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

