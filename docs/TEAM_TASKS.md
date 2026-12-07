# Team Tasks & Module Division (4 Members)

Each team member owns one vertical module spanning Smart Contract logic, tests, and Frontend integration. Every member must be able to explain, test, and defend their own code during the project presentation.

---

## Member 1 — Bách: Certificate Management (Issuance)

- **Responsibilities**:
  - Implement `Certificate` struct, `certificates` mapping, and `issueCertificate` in Solidity.
  - Build the Admin **Issue Certificate** form and validation in the frontend.
- **Files / Modules**:
  - `contracts/contracts/EducationCertificate.sol` (`Certificate` struct, `issueCertificate`)
  - `contracts/test/` (issuance unit tests)
  - `frontend/src/pages/AdminPage.tsx` (issue form)
  - `frontend/src/components/IssueCertificateForm.tsx` (if extracted)
  - `frontend/src/services/contractService.ts` (`issueCertificate` tx helper)
- **Expected Implementation**:
  - Validate non-empty `certId`, `studentName`, `courseName` and unique `certId`.
  - Record `block.timestamp` as `issueDate`.
  - Frontend form with loading state, transaction confirmation, and error handling.
- **Test Cases**:
  - Admin can issue a valid certificate and read back exact fields.
  - Non-admin cannot issue a certificate (reverts).
  - Duplicate `certId` reverts.
  - Empty `certId` / `studentName` / `courseName` reverts.
- **Presentation Knowledge**:
  - How Solidity `struct` and `mapping` storage work.
  - Why `block.timestamp` is used for `issueDate`.
  - How Ethers.js sends a state-changing transaction through MetaMask and waits for `tx.wait()`.

---

## Member 2 — Minh Anh: Certificate Verification (Lookup & Detail)

- **Responsibilities**:
  - Implement `getCertificate` and `verifyCertificate` in Solidity.
  - Build the public **Verify** page and **Certificate Detail** view in the frontend.
- **Files / Modules**:
  - `contracts/contracts/EducationCertificate.sol` (`getCertificate`, `verifyCertificate`)
  - `contracts/test/` (lookup and verification tests)
  - `frontend/src/pages/VerifyPage.tsx`
  - `frontend/src/pages/CertificateDetailPage.tsx`
  - `frontend/src/services/contractService.ts` (`getCertificate`, `verifyCertificate`)
- **Expected Implementation**:
  - Clearly distinguish **Valid**, **Revoked**, and **Not Found** states.
  - Format `issueDate` (Unix seconds) into a readable date in `frontend/src/utils/`.
  - Allow sharing or navigating directly to `/certificate/:certId`.
- **Test Cases**:
  - `verifyCertificate` returns `true` for a valid certificate.
  - `verifyCertificate` returns `false` for a nonexistent certificate.
  - `verifyCertificate` returns `false` for a revoked certificate.
  - `getCertificate` returns accurate fields for existing certificates and handles nonexistent IDs cleanly.
- **Presentation Knowledge**:
  - Difference between `view` (read-only, no gas) calls and state-changing transactions.
  - Why existence (`exists`) and validity (`exists && !isRevoked`) are separate concepts.

---

## Member 3 — Đài: Access Control and Revocation

- **Responsibilities**:
  - Implement `admin`, `onlyAdmin` modifier, `revokeCertificate`, and `transferAdmin` in Solidity.
  - Build wallet admin-check UI, **Revoke Certificate** action, and **Transfer Admin** control on the Admin page.
- **Files / Modules**:
  - `contracts/contracts/EducationCertificate.sol` (`admin`, `onlyAdmin`, `revokeCertificate`, `transferAdmin`)
  - `contracts/test/` (access control and revocation tests)
  - `frontend/src/hooks/useWallet.ts`
  - `frontend/src/pages/AdminPage.tsx` (admin guard, revoke & transfer controls)
  - `frontend/src/services/contractService.ts` (`revokeCertificate`, `transferAdmin`, `getAdmin`)
- **Expected Implementation**:
  - Constructor sets `admin = msg.sender`.
  - `revokeCertificate` checks existence and `!isRevoked`.
  - `transferAdmin` rejects `address(0)`.
  - Frontend detects connected wallet and warns if connected wallet is not `admin`.
- **Test Cases**:
  - Deployer is initial `admin`.
  - Admin can revoke an active certificate.
  - Revoking a nonexistent or already-revoked certificate reverts.
  - Non-admin cannot revoke or transfer admin.
  - `transferAdmin(address(0))` reverts; valid transfer updates `admin` and revokes old admin's privileges.
- **Presentation Knowledge**:
  - How `msg.sender` and Solidity modifiers (`onlyAdmin`) enforce on-chain authorization.
  - Why frontend checks are for UX only, while real security lives in the smart contract.

---

## Member 4 — Đăng: Events, History, and DApp Integration

- **Responsibilities**:
  - Define and emit `CertificateIssued`, `CertificateRevoked`, and `AdminTransferred` events.
  - Build wallet/network connection service, Hardhat Ignition deployment script, and event log history in the frontend.
- **Files / Modules**:
  - `contracts/contracts/EducationCertificate.sol` (events)
  - `contracts/ignition/modules/` (deployment module)
  - `contracts/test/` (event emission tests)
  - `frontend/src/services/walletService.ts`
  - `frontend/src/services/contractService.ts` (event log queries)
  - `frontend/src/components/Navbar.tsx` & certificate history table
- **Expected Implementation**:
  - Query `CertificateIssued` and `CertificateRevoked` logs using Ethers.js `queryFilter`.
  - Display transaction hash and block/timestamp info where available.
  - Handle MetaMask account/network changes (`accountsChanged`, `chainChanged`).
- **Test Cases**:
  - `CertificateIssued` event is emitted with expected arguments on issuance.
  - `CertificateRevoked` event is emitted on revocation.
  - `AdminTransferred` event is emitted on admin transfer.
  - Deployment module deploys cleanly to Hardhat local network.
- **Presentation Knowledge**:
  - How Solidity events and logs work on the EVM (why logs are cheaper than storage).
  - How `BrowserProvider`, `Contract`, and `queryFilter` work in Ethers.js v6.

