# Team Tasks & Module Division (4 Members)

Each team member owns one complete vertical slice (Smart Contract + Hardhat Unit Tests + Frontend UI/Integration) and will present and defend their module during grading.

---

## Member 1 — Bách: Certificate Management & Batch Issuance

- **Responsibilities**:
  - Implement `issueCertificate` and `batchIssueCertificates` in `EducationCertificate.sol`.
  - Write unit tests for single issuance, CSV batch issuance, duplicate `certId`/`documentHash` rejection, and gas comparison (`1` tx vs batch of `5/10/20`).
  - Build client-side PDF+QR generation (`pdf-lib`, `qrcode`), CSV import/preview, and single/batch issue forms on `AdminPage`.
- **Files**:
  - `contracts/contracts/EducationCertificate.sol`
  - `contracts/test/` (issuance & batch gas tests)
  - `frontend/src/pages/AdminPage.tsx` & `frontend/src/utils/pdfGenerator.ts`
  - `frontend/src/services/contractService.ts` (`issueCertificate`, `batchIssueCertificates`)
- **Presentation Focus**:
  - How `mapping(string => Certificate)` and `usedHashes` prevent duplicates.
  - Why batch issuance saves transaction overhead and how gas scales per item.
  - Why PDF + QR + SHA-256 are generated before signing on-chain.

---

## Member 2 — Minh Anh: Two-Layer Verification & Certificate Detail

- **Responsibilities**:
  - Implement `getCertificate` and `verifyCertificate` (status codes `0..3`) in `EducationCertificate.sol`.
  - Write unit tests covering `NOT_FOUND (0)`, `VALID (1)`, `REVOKED (2)`, `HASH_MISMATCH (3)`.
  - Build public `VerifyPage` (QR/ID lookup + drag-and-drop PDF SHA-256 check via Web Crypto API), `CertificateDetailPage`, and verification report PDF export.
- **Files**:
  - `contracts/contracts/EducationCertificate.sol`
  - `contracts/test/` (verification tests)
  - `frontend/src/pages/VerifyPage.tsx`, `frontend/src/pages/CertificateDetailPage.tsx`
  - `frontend/src/utils/hashUtils.ts`, `frontend/src/services/contractService.ts` (`getCertificate`, `verifyCertificate`)
- **Presentation Focus**:
  - Why `view` functions cost 0 gas for verifiers and require no MetaMask wallet.
  - Difference between Layer 1 (on-chain status) and Layer 2 (SHA-256 PDF integrity).
  - How tampering 1 byte in a PDF changes SHA-256 and triggers `HASH_MISMATCH`.

---

## Member 3 — Đài: Access Control, Revocation & Reissuance

- **Responsibilities**:
  - Configure OpenZeppelin `AccessControl` (`DEFAULT_ADMIN_ROLE`, `ISSUER_ROLE`), `revokeCertificate(certId, reasonCode)`, and `replacesCertId` validation in `EducationCertificate.sol`.
  - Write unit tests for unauthorized calls, `grantRole`/`revokeRole`, revocation rules, `reasonCode` validation, and reissuance linkage.
  - Build Admin role management UI, Revoke form (with reason codes 1–4), and Reissue flow on `AdminPage`.
- **Files**:
  - `contracts/contracts/EducationCertificate.sol`
  - `contracts/test/` (access control, revocation & reissue tests)
  - `frontend/src/hooks/useWallet.ts`, `frontend/src/pages/AdminPage.tsx`
  - `frontend/src/services/contractService.ts` (`revokeCertificate`, `grantIssuerRole`, `revokeIssuerRole`)
- **Presentation Focus**:
  - How `AccessControl` enforces security on-chain (`msg.sender`), not just hiding buttons in UI.
  - Why revoked certificates are never deleted, and why reissuing creates a linked new record (`replacesCertId`).

---

## Member 4 — Đăng: Events, Dashboard, Web3 Integration & Sepolia Deployment

- **Responsibilities**:
  - Define and emit `CertificateIssued` / `CertificateRevoked` events and implement `getStats()` in `EducationCertificate.sol`.
  - Write event & stats tests and deploy to Hardhat Local + **Sepolia Testnet** via Hardhat Ignition.
  - Complete `walletService.ts` (MetaMask, network switching, `accountsChanged`/`chainChanged`), `Navbar.tsx`, `queryFilter` event history table, and on-chain stats dashboard.
- **Files**:
  - `contracts/contracts/EducationCertificate.sol`, `contracts/ignition/modules/EducationCertificate.ts`
  - `contracts/test/` (events & stats tests)
  - `frontend/src/services/walletService.ts`, `frontend/src/services/contractService.ts` (`getStats`, `getCertificateHistory`)
  - `frontend/src/components/Navbar.tsx`, `frontend/src/pages/HomePage.tsx` (or Dashboard section)
- **Presentation Focus**:
  - Why Solidity events are used for audit history (cheaper than storing arrays of logs).
  - How Ethers.js `BrowserProvider`, `JsonRpcProvider`, and `queryFilter` work.
  - Live demo & Sepolia Etherscan transaction verification.
