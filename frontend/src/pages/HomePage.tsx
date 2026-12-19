import { Link } from "react-router-dom";
import { CertificateDashboard } from "../components/CertificateDashboard";
import { useLanguage } from "../hooks/useLanguage";

export function HomePage() {
  const { t } = useLanguage();

  return (
    <div className="py-4">
      <div className="p-5 mb-4 bg-light rounded-3 border">
        <div className="container-fluid py-2">
          <h1 className="display-6 fw-bold">{t.home.heroTitle}</h1>
          <p className="col-lg-9 fs-5 text-muted">{t.home.heroSubtitle}</p>
          <div className="d-flex flex-wrap gap-2 mt-3">
            <Link to="/verify" className="btn btn-primary">
              {t.home.verifyCta}
            </Link>
            <Link to="/admin" className="btn btn-outline-secondary">
              {t.home.adminCta}
            </Link>
          </div>
        </div>
      </div>

      <CertificateDashboard />

      <div className="row g-4">
        <div className="col-md-4">
          <div className="card h-100">
            <div className="card-body">
              <h5 className="card-title">{t.home.feature1Title}</h5>
              <p className="card-text text-muted">{t.home.feature1Desc}</p>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card h-100">
            <div className="card-body">
              <h5 className="card-title">{t.home.feature2Title}</h5>
              <p className="card-text text-muted">{t.home.feature2Desc}</p>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card h-100">
            <div className="card-body">
              <h5 className="card-title">{t.home.feature3Title}</h5>
              <p className="card-text text-muted">{t.home.feature3Desc}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
