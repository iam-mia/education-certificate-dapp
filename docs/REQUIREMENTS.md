# Project Requirements: Education Certificate Verification DApp

## 1. Problem Statement

Paper-based and centralized digital academic certificates are vulnerable to forgery, unauthorized alteration, and slow manual verification. Employers, universities, and third-party verifiers often need to contact the issuing institution directly to confirm whether a certificate is authentic and has not been revoked.

This project addresses these issues by storing verifiable certificate records on an Ethereum-compatible blockchain. Once issued by an authorized institution, certificate records are tamper-evident, publicly verifiable, and independent of any single centralized database.

## 2. Project Objectives

- Provide a decentralized, transparent system for issuing and verifying academic certificates.
- Ensure only an authorized administrator (educational institution) can issue or revoke certificates.
- Allow anyone to look up a certificate by its unique ID and verify its current validity.
- Record all critical state changes (issuance, revocation, admin transfer) via Solidity events for auditability.
- Deliver a clean, beginner-friendly Web3 frontend using React, TypeScript, Bootstrap 5, and Ethers.js connected to MetaMask.

## 3. Actors

| Actor | Role | Capabilities |
| :--- | :--- | :--- |
| **Admin (Educational Institution)** | Authorized issuer | Connects admin MetaMask wallet, issues new certificates, revokes existing certificates, and can transfer admin rights. |
| **Student** | Certificate recipient | Receives a unique Certificate ID and can share it (or a verification link) with employers or institutions. |
| **Verifier** | Employer / Third party | Looks up a Certificate ID on the verification page and checks whether the certificate is valid, revoked, or not found, without needing admin privileges. |

## 4. Functional Requirements

1. **Certificate Issuance (Admin only)**
   - An authorized administrator can issue a certificate with a unique `certId`, `studentName`, `courseName`, and `ipfsHash` (optional/off-chain document reference).
   - The contract automatically records the block timestamp as `issueDate`.
   - Duplicate or empty `certId` values must be rejected.
2. **Certificate Lookup (Public)**
   - Anyone can query a certificate by `certId` and view its details (`certId`, `studentName`, `courseName`, `ipfsHash`, `issueDate`, `isRevoked`).
3. **Certificate Verification (Public)**
   - Anyone can verify whether a certificate is currently valid (exists **and** is not revoked).
   - The system must clearly distinguish between:
     - **Valid** (exists and `isRevoked == false`)
     - **Revoked** (exists and `isRevoked == true`)
     - **Not Found** (does not exist)
4. **Certificate Revocation (Admin only)**
   - An authorized administrator can revoke an existing, non-revoked certificate.
   - Revoking a nonexistent or already-revoked certificate must be rejected.
5. **Administration Transfer (Admin only)**
   - The current administrator can transfer admin privileges to a new non-zero address.
6. **Event Logging**
   - Emit `CertificateIssued`, `CertificateRevoked`, and `AdminTransferred` events on state changes.
7. **Web3 Frontend**
   - Connect and display the user's MetaMask wallet address and network status.
   - Provide an Admin page, a Verification page, and a Certificate Detail view.

## 5. Non-Functional Requirements

- **Security**: Enforce strict `onlyAdmin` access control on write operations; never expose private keys in source code or client bundles.
- **Usability**: Clean, responsive Bootstrap 5 UI with clear status badges (Valid / Revoked / Not Found) and helpful error messages.
- **Maintainability**: Modular monorepo separating Solidity contracts (`contracts/`) from frontend UI and Web3 service layer (`frontend/`).
- **Reproducibility**: Runs locally on Hardhat Network with test accounts and zero real funds required.
- **Auditability**: All certificate lifecycle actions are permanently logged on-chain via events.

## 6. Scope and Limitations

### In Scope
- Smart contract (`EducationCertificate.sol`) deployed to Local Hardhat Network (and later Sepolia testnet).
- Direct frontend-to-contract communication via Ethers.js and MetaMask.
- Unit and integration tests using Hardhat, Mocha, Chai, and Ethers.

### Out of Scope (Current Phase)
- Separate backend API server or traditional database (PostgreSQL, MongoDB).
- Uploading files directly to IPFS from the server (only the `ipfsHash` string is stored on-chain).
- Multi-institution or role-hierarchy governance (single `admin` address model).
- Production mainnet deployment.

