import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Navbar } from "./components/Navbar";
import { LanguageProvider } from "./context/LanguageContext";
import { WalletProvider } from "./context/WalletContext";
import { useLanguage } from "./hooks/useLanguage";
import { AdminPage } from "./pages/AdminPage";
import { CertificateDetailPage } from "./pages/CertificateDetailPage";
import { HomePage } from "./pages/HomePage";
import { VerifyPage } from "./pages/VerifyPage";

function AppShell() {
  const { t } = useLanguage();

  return (
    <BrowserRouter>
      <div className="min-vh-100 d-flex flex-column bg-body-tertiary">
        <Navbar />
        <main className="container flex-grow-1">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/verify" element={<VerifyPage />} />
            <Route path="/verify/:certId" element={<VerifyPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/certificate/:certId" element={<CertificateDetailPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <footer className="border-top py-3 bg-white text-center text-muted small">
          <div className="container">{t.common.footer}</div>
        </footer>
      </div>
    </BrowserRouter>
  );
}

function App() {
  return (
    <LanguageProvider>
      <WalletProvider>
        <AppShell />
      </WalletProvider>
    </LanguageProvider>
  );
}

export default App;
