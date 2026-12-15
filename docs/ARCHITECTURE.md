# System Architecture: Education Certificate Verification DApp

## 1. Overall Architecture (Zero-Backend Web3)

The system uses a **serverless, Zero-Backend Web3 architecture**. There is no separate Express/Node server or centralized SQLite database. All PDF generation, QR embedding, and SHA-256 hashing happen **client-side in the browser**, while certificate proofs, role permissions, and revocation states live on-chain in `EducationCertificate.sol`.

```mermaid
flowchart LR
    User["User (Admin / Issuer / Verifier)"]
    UI["React + Vite + Bootstrap 5 UI"]
    ClientCrypto["Browser Engine (pdf-lib, qrcode, Web Crypto SHA-256)"]
    Service["Frontend Web3 Service Layer (Ethers.js v6)"]
    Wallet["MetaMask (Admin & Issuer Only)"]
    RPC["Ethereum JSON-RPC (Hardhat Local / Sepolia)"]
    Contract["EducationCertificate.sol (Mapping + AccessControl)"]

    User -->|Interacts| UI
    UI -->|Generate PDF/QR & Hash| ClientCrypto
    UI -->|Read / Write calls| Service
    Service -->|Public eth_call & Event logs| RPC
    Service -->|Sign tx| Wallet
    Wallet -->|Signed tx| RPC
    RPC -->|Execute / Query| Contract
    Contract -->|Events & State| RPC
```

## 2. Component Roles

### Smart Contract (`contracts/contracts/EducationCertificate.sol`)
- Inherits OpenZeppelin `AccessControl` (`DEFAULT_ADMIN_ROLE`, `ISSUER_ROLE`).
- Stores compact `Certificate` structs keyed by `certId` plus `usedHashes` to prevent duplicate PDF hashes.
- Supports single issuance, **batch issuance (`batchIssueCertificates`)**, two-layer verification (`verifyCertificate`), revocation with `reasonCode`, and traceable reissuance (`replacesCertId`).
- Emits events for off-chain history querying without needing an indexing server.

### Frontend (`frontend/`)
- Built with **React**, **TypeScript**, **Vite**, and **Bootstrap 5**.
- **Client-side Document Engine**: Generates PDF certificates with embedded QR codes (`/verify/:certId`) and computes SHA-256 hashes locally via `crypto.subtle.digest`—no PDF file ever leaves the user's browser.
- **Pages**:
  - `HomePage`: System overview and quick navigation.
  - `AdminPage`: MetaMask-gated dashboard for role management, single/CSV batch issuance, revocation, and reissuance.
  - `VerifyPage`: Public 2-layer verification (ID/QR lookup + drag-and-drop PDF SHA-256 check) + verification report PDF export.
  - `CertificateDetailPage`: Detailed record view, history, and reissue chain.

### MetaMask (Admin & Issuer Only)
- Used **only** by institutional Admins and Issuers to sign state-changing transactions.
- **Students and Verifiers do not need MetaMask**—public reads go through a read-only JSON-RPC provider.

### Ethers.js (`frontend/src/services/`)
- `walletService.ts`: Connects MetaMask (`BrowserProvider`), monitors account/chain changes, validates Chain ID (`31337` local / `11155111` Sepolia).
- `contractService.ts`: Wraps contract reads, writes, batch calls, and `queryFilter` event log queries.

## 3. Key Interaction Flows

### Issuance Flow (Single or CSV Batch)
1. Issuer connects MetaMask on `AdminPage` (verified to have `ISSUER_ROLE`).
2. Issuer enters certificate details (or uploads a CSV roster).
3. Browser generates the PDF with embedded QR (`/verify/:certId`) and computes its `bytes32` SHA-256 `documentHash`.
4. Frontend sends `issueCertificate` or `batchIssueCertificates` via MetaMask.
5. Contract validates role, non-empty inputs, and uniqueness, stores the record, and emits `CertificateIssued`.
6. Issuer downloads the generated PDF(s) to send to students.

### Two-Layer Verification Flow (Public — No Wallet, No Gas)
1. Verifier scans QR or enters `certId` on `VerifyPage`.
2. **Layer 1 (On-chain)**: Frontend calls `getCertificate(certId)` via RPC to check existence and `isRevoked`.
3. **Layer 2 (PDF Integrity)**: Verifier drops the PDF file; browser computes its SHA-256 locally and calls `verifyCertificate(certId, candidateHash)`.
4. UI displays one of four clear results: `VALID`, `REVOKED`, `HASH_MISMATCH`, or `NOT_FOUND` (and distinguishes `RPC_ERROR` from `NOT_FOUND`).
