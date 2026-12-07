export function AdminPage() {
  return (
    <div className="py-4">
      <h2 className="mb-3">Admin Portal</h2>
      <p className="text-muted">
        Placeholder page for institution administrators. Blockchain wallet
        connection and contract calls will be implemented in the next phase.
      </p>

      <div className="row g-4 mt-1">
        <div className="col-lg-6">
          <div className="card">
            <div className="card-header fw-semibold">Wallet Status</div>
            <div className="card-body">
              <p className="mb-2">
                <strong>Connected Wallet:</strong> Not connected
              </p>
              <p className="mb-3">
                <strong>Admin Role:</strong> Pending contract integration
              </p>
              <button type="button" className="btn btn-primary" disabled>
                Connect MetaMask (Coming Soon)
              </button>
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
      </div>
    </div>
  );
}

