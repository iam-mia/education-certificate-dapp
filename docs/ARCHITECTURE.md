# System Architecture: Education Certificate Verification DApp

## 1. Overall Architecture

The Education Certificate Verification DApp follows a **serverless Web3 architecture**. There is no separate backend server or centralized database. The React frontend communicates directly with the Ethereum-compatible blockchain (Hardhat Local Network during development, Sepolia testnet in later stages) using **Ethers.js** and **MetaMask**.

```mermaid
flowchart LR
    User["User (Admin / Student / Verifier)"]
    UI["React + Vite + Bootstrap 5 UI"]
    Service["Frontend Web3 Service Layer (Ethers.js)"]
    Wallet["MetaMask Browser Extension"]
    RPC["Blockchain JSON-RPC Node (Hardhat Local / Sepolia)"]
    Contract["EducationCertificate.sol Smart Contract"]

    User -->|Interacts with pages| UI
    UI -->|Calls service functions| Service
    Service -->|Read-only queries / Event logs| RPC
    Service -->|Requests tx signature| Wallet
    Wallet -->|Signed transaction| RPC
    RPC -->|Executes / Reads state| Contract
    Contract -->|Emits Events & Returns Data| RPC
```

## 2. Component Roles

### Smart Contract (`contracts/contracts/EducationCertificate.sol`)
- Acts as the single source of truth for certificate records and administrator permissions.
- Stores certificate structs in an on-chain mapping keyed by `certId`.
- Enforces business rules: uniqueness of `certId`, admin-only issuance/revocation, and non-zero admin transfer.
- Emits Solidity events (`CertificateIssued`, `CertificateRevoked`, `AdminTransferred`) for off-chain indexing and history display.

### Frontend (`frontend/`)
- Built with **React**, **TypeScript**, **Vite**, and **Bootstrap 5**.
- Provides user-facing pages:
  - **Home / Overview**: Introduction and quick navigation.
  - **Verify Page**: Public lookup and verification of certificates by ID.
  - **Admin Page**: Wallet-gated dashboard for issuing and revoking certificates.
  - **Certificate Detail Page**: Detailed view of a single certificate and its status/events.
- Contains no private keys or business-critical validation that bypasses the smart contract.

### MetaMask
- Browser wallet extension used by the user (especially the Admin).
- Manages private keys securely outside the application.
- Prompts the user to approve or reject state-changing transactions (`issueCertificate`, `revokeCertificate`, `transferAdmin`) and signs them.
- Provides the current account address and active network chain ID to the frontend.

### Ethers.js (`frontend/src/services/`)
- Bridges the React application and the blockchain.
- Wraps `BrowserProvider` (MetaMask) for signed transactions and read operations, and/or `JsonRpcProvider` for public read-only lookups.
- Translates contract ABI calls into typed TypeScript functions for React hooks and components.
- Queries historical event logs (`CertificateIssued`, `CertificateRevoked`).

## 3. Interaction Flows

### Read / Verification Flow (Verifier — No Gas Required)
1. Verifier opens the **Verify** page and enters a `certId`.
2. Frontend calls the Web3 service layer (`getCertificate` / `verifyCertificate`).
3. Ethers.js sends an `eth_call` (read-only) to the JSON-RPC node.
4. Smart contract returns the certificate struct and validity boolean.
5. Frontend displays **Valid**, **Revoked**, or **Not Found**.

### Write / Issuance Flow (Admin — Gas Required)
1. Admin connects MetaMask on the **Admin** page.
2. Frontend checks whether the connected address matches `contract.admin()`.
3. Admin submits the issue certificate form (`certId`, `studentName`, `courseName`, `ipfsHash`).
4. Ethers.js builds the transaction and asks MetaMask to sign and send it.
5. Admin confirms the transaction in MetaMask.
6. Once mined, the contract stores the certificate and emits `CertificateIssued`.
7. Frontend waits for the transaction receipt and updates the UI.

