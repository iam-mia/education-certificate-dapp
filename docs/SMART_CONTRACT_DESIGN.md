# Smart Contract Design Specification: `EducationCertificate`

> **Note:** This document is the design specification for `contracts/contracts/EducationCertificate.sol`. It defines data structures, function signatures, events, access control, and edge cases to guide implementation.

---

## 1. Data Structure

### `Certificate` Struct
Each issued certificate is represented by the following fields:

| Field | Type | Description |
| :--- | :--- | :--- |
| `certId` | `string` | Unique identifier for the certificate (e.g., `"CERT-2026-001"`). |
| `studentName` | `string` | Full name of the student receiving the certificate. |
| `courseName` | `string` | Name of the completed course, degree, or program. |
| `ipfsHash` | `string` | Optional IPFS CID/hash pointing to off-chain certificate metadata or PDF. |
| `issueDate` | `uint256` | Unix timestamp (`block.timestamp`) when the certificate was issued. |
| `isRevoked` | `bool` | `true` if the certificate has been revoked; `false` otherwise. |
| `exists` | `bool` | `true` if a certificate with this `certId` has been issued. |

---

## 2. State Variables & Storage Mapping

| Variable | Visibility | Type | Purpose |
| :--- | :--- | :--- | :--- |
| `admin` | `public` | `address` | Address of the authorized institution administrator. Initialized in constructor to `msg.sender`. |
| `certificates` | `private` | `mapping(string => Certificate)` | Maps each unique `certId` to its `Certificate` struct. |

---

## 3. Events

1. **`CertificateIssued`**
   - Parameters: `string indexed certId` (or `string certId` + indexed hash), `string studentName`, `string courseName`, `uint256 issueDate`, `address indexed issuedBy`
   - Emitted when a new certificate is successfully issued.

2. **`CertificateRevoked`**
   - Parameters: `string certId`, `uint256 revokeDate`, `address indexed revokedBy`
   - Emitted when an existing certificate is revoked.

3. **`AdminTransferred`**
   - Parameters: `address indexed previousAdmin`, `address indexed newAdmin`
   - Emitted when admin privileges are transferred to a new address.

---

## 4. Access Control

- **Modifier `onlyAdmin`**:
  - Checks `msg.sender == admin`.
  - Reverts with an explicit unauthorized error if called by any other address.
- Protected functions:
  - `issueCertificate`
  - `revokeCertificate`
  - `transferAdmin`
- Public read functions (no `onlyAdmin` restriction):
  - `getCertificate`
  - `verifyCertificate`
  - `admin` (auto-generated getter)

---

## 5. Function Specifications

### 1. `constructor()`
- Sets `admin = msg.sender`.
- Optionally emits `AdminTransferred(address(0), msg.sender)`.

### 2. `issueCertificate(string memory certId, string memory studentName, string memory courseName, string memory ipfsHash)`
- **Access**: `onlyAdmin`
- **Validation**:
  - `certId` must not be empty (`bytes(certId).length > 0`).
  - `studentName` must not be empty.
  - `courseName` must not be empty.
  - `certificates[certId].exists` must be `false` (no duplicate IDs).
- **Behavior**:
  - Creates a `Certificate` record with `issueDate = block.timestamp`, `isRevoked = false`, `exists = true`.
  - Stores it in `certificates[certId]`.
  - Emits `CertificateIssued`.

### 3. `getCertificate(string memory certId)` -> `Certificate memory` (or tuple of fields)
- **Access**: `public view`
- **Validation**:
  - Must handle nonexistent certificates appropriately (either revert with `CertificateNotFound` or return `exists = false` consistently — the team should document and test the chosen behavior clearly; reverting on `getCertificate` when `!exists` while returning `false` in `verifyCertificate` is a common, clean pattern).

### 4. `verifyCertificate(string memory certId)` -> `bool`
- **Access**: `public view`
- **Behavior**:
  - Returns `true` **only if** `certificates[certId].exists == true` **and** `certificates[certId].isRevoked == false`.
  - Returns `false` if the certificate does not exist **or** if it has been revoked.
  - Must never confuse existence with validity (a revoked certificate still exists, so `verifyCertificate` must return `false`).

### 5. `revokeCertificate(string memory certId)`
- **Access**: `onlyAdmin`
- **Validation**:
  - `certId` must exist (`certificates[certId].exists == true`).
  - Certificate must not already be revoked (`certificates[certId].isRevoked == false`).
- **Behavior**:
  - Sets `certificates[certId].isRevoked = true`.
  - Emits `CertificateRevoked`.

### 6. `transferAdmin(address newAdmin)`
- **Access**: `onlyAdmin`
- **Validation**:
  - `newAdmin` must not be `address(0)`.
  - Optionally reject if `newAdmin == admin`.
- **Behavior**:
  - Stores `previousAdmin = admin`.
  - Updates `admin = newAdmin`.
  - Emits `AdminTransferred(previousAdmin, newAdmin)`.

---

## 6. Input Validation, Errors & Edge Cases

| Case | Expected Outcome |
| :--- | :--- |
| Non-admin calls `issueCertificate`, `revokeCertificate`, or `transferAdmin` | Transaction reverts with unauthorized error. |
| Empty `certId` passed to `issueCertificate` | Transaction reverts (empty ID not allowed). |
| Empty `studentName` or `courseName` passed to `issueCertificate` | Transaction reverts. |
| Duplicate `certId` passed to `issueCertificate` | Transaction reverts (certificate already exists). |
| `verifyCertificate` called for nonexistent `certId` | Returns `false` (does not revert). |
| `verifyCertificate` called for revoked `certId` | Returns `false` (`exists == true`, `isRevoked == true`). |
| `revokeCertificate` called for nonexistent `certId` | Transaction reverts. |
| `revokeCertificate` called twice on same `certId` | Second call reverts (already revoked). |
| `transferAdmin(address(0))` | Transaction reverts (zero address not allowed). |
| New admin issues/revokes after `transferAdmin`; old admin tries | New admin succeeds; old admin reverts. |

