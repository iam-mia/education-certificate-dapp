export function VerifyPage() {
  return (
    <div className="py-4">
      <h2 className="mb-3">Verify Certificate</h2>
      <p className="text-muted">
        Enter a Certificate ID to look up its on-chain record and check whether
        it is valid, revoked, or not found.
      </p>

      <div className="card mt-3">
        <div className="card-body">
          <div className="row g-2 align-items-center">
            <div className="col-sm-9">
              <input
                type="text"
                className="form-control"
                placeholder="Enter Certificate ID (e.g. CERT-2026-001)"
                disabled
              />
            </div>
            <div className="col-sm-3 d-grid">
              <button type="button" className="btn btn-primary" disabled>
                Verify (Coming Soon)
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="alert alert-info mt-4 mb-0">
        Verification status and certificate details will appear here once
        Ethers.js contract queries are implemented.
      </div>
    </div>
  );
}

