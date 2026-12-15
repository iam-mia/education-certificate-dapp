# Project Requirements: Education Certificate Verification DApp

## 1. Problem Statement

Paper-based and centralized digital academic certificates are vulnerable to forgery, unauthorized alteration, and slow manual verification. Employers, universities, and third-party verifiers often need to contact the issuing institution directly to confirm whether a certificate is authentic and has not been revoked.

This project solves the problem using a **Zero-Backend Web3 architecture** combining **Solidity Smart Contracts (Mapping + OpenZeppelin AccessControl)** with **SHA-256 cryptographic hashing** of PDF certificates. Certificate integrity and status live on-chain, while PDF generation, QR embedding, and SHA-256 verification run directly in the browser—avoiding centralized database bottlenecks and without requiring students to own a crypto wallet.

## 2. Project Objectives

- Allow an authorized institution (Admin / Issuer) to issue single or batch (CSV) academic certificates on-chain.
- Store only compact verification proofs (`certId`, `documentHash` SHA-256, `issuer`, `issuedAt`, `isRevoked`, `revokeReasonCode`, `replacesCertId`) on-chain—never personal data (PII) or full PDF files.
- Support client-side PDF generation with embedded QR codes and SHA-256 hashing (`pdf-lib`, `qrcode`, Web Crypto API).
- Allow anyone (Verifier / Employer) to look up a certificate by ID/QR and verify both its **on-chain status** and **PDF file integrity** (two-layer verification) without needing a MetaMask wallet.
- Support certificate revocation with standardized reason codes and traceable on-chain reissuance (`replacesCertId`).
- Measure and compare real gas costs (single issuance vs. batch issuance) on Hardhat Local Network and Sepolia Testnet.

## 3. Actors

| Actor | Role | Capabilities |
| :--- | :--- | :--- |
| **Admin** | Institution super-admin (`DEFAULT_ADMIN_ROLE`) | Connects MetaMask, grants/revokes `ISSUER_ROLE`, revokes certificates if needed, monitors system stats. |
| **Issuer** | Authorized issuing staff (`ISSUER_ROLE`) | Creates PDF+QR certificates (single or CSV batch), computes SHA-256, signs `issueCertificate` / `batchIssueCertificates`, revokes or reissues certificates. |
| **Student** | Certificate recipient | **Does not need a crypto wallet.** Receives the generated PDF (with QR code) and `certId` to share with employers. |
| **Verifier** | Employer / Third party | **Does not need a crypto wallet.** Scans QR or enters `certId` to check on-chain status, and drops a PDF file to verify its SHA-256 hash. |

## 4. Functional Requirements

1. **Role-Based Access Control (Admin)**
   - Grant and revoke `ISSUER_ROLE` using OpenZeppelin `AccessControl`.
   - Unauthorized addresses cannot issue or revoke certificates.
2. **Single & Batch Certificate Issuance (Issuer)**
   - Issue a single certificate with unique `certId` and unique `documentHash` (SHA-256 `bytes32`).
   - Import a CSV roster to preview, generate PDFs+QR, and submit `batchIssueCertificates` in a single transaction.
   - Reject empty `certId`, zero `documentHash`, duplicate `certId`, or duplicate `documentHash`.
3. **Two-Layer Public Verification (Verifier)**
   - **Layer 1 (On-chain status)**: Query `certId` to check `NOT_FOUND`, `VALID` (active), or `REVOKED`.
   - **Layer 2 (PDF integrity)**: Compute SHA-256 of an uploaded PDF in the browser and compare against the on-chain `documentHash` to detect tampering (`HASH_MISMATCH`).
   - Export a technical verification report PDF.
4. **Revocation & Traceable Reissuance (Admin / Original Issuer)**
   - Revoke an active certificate with a standardized `reasonCode` (`1`: wrong info, `2`: fraud, `3`: unauthorized, `4`: other).
   - Reissue a corrected certificate under a new `certId` linked to the revoked record via `replacesCertId`—never overwriting old records.
5. **Event Logs & Dashboard**
   - Emit `CertificateIssued`, `CertificateRevoked`, and `AccessControl` role events.
   - Display on-chain counters (`totalIssued`, `totalRevoked`, active count) and paginated event history.

## 5. Non-Functional Requirements

- **Privacy**: No student names, grades, or PDFs stored on-chain; no student wallet address exposed on-chain.
- **Security**: Strict on-chain `AccessControl` checks; never expose private keys or `.env` files.
- **Usability**: Responsive Vietnamese/English-friendly Bootstrap 5 UI with clear 4-state badges (`VALID`, `REVOKED`, `HASH_MISMATCH`, `NOT_FOUND`) and `RPC_ERROR` handling.
- **Reproducibility & Measurability**: Runs on Hardhat Local Network (free test ETH) and Sepolia Testnet, with verifiable gas and timing benchmarks.

## 6. Scope and Limitations

### In Scope
- `EducationCertificate.sol` deployed to Hardhat Local Network and Sepolia Testnet.
- Zero-Backend React + TypeScript + Bootstrap 5 + Ethers.js v6 frontend.
- Client-side PDF generation, QR embedding, and Web Crypto SHA-256 hashing.
- Automated unit tests (Hardhat/Mocha/Chai) and gas benchmarks.

### Out of Scope
- Separate backend API server or SQLite/PostgreSQL database.
- ERC-721 / Soulbound Token (SBT) minting (avoided to eliminate student wallet requirement and reduce gas).
- Official institutional SSO or legal accreditation.
