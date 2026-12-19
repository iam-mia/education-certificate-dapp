import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Navbar } from "./components/Navbar";
import { WalletProvider } from "./context/WalletContext";
import { AdminPage } from "./pages/AdminPage";
import { CertificateDetailPage } from "./pages/CertificateDetailPage";
import { HomePage } from "./pages/HomePage";
import { VerifyPage } from "./pages/VerifyPage";

function App() {
  return (
    <WalletProvider>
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
            <div className="container">
              Education Certificate Verification DApp &mdash; University Group Project
            </div>
          </footer>
        </div>
      </BrowserRouter>
    </WalletProvider>
  );
}

export default App;
