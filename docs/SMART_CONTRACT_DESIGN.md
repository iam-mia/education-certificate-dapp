# Smart Contract Design Specification: `EducationCertificate`

> **Note:** This document is the design specification for `contracts/contracts/EducationCertificate.sol`. Each team member implements their assigned functions and unit tests following this spec.

---

## 1. Inheritance & Roles

Inherits OpenZeppelin `AccessControl`:
- `DEFAULT_ADMIN_ROLE`: Assigned to deployer in `constructor()`. Can grant/revoke `ISSUER_ROLE` and revoke certificates.
- `ISSUER_ROLE = keccak256("ISSUER_ROLE")`: Assigned to authorized issuing staff (and optionally deployer in constructor). Can issue, batch-issue, and revoke their own certificates.

---

## 2. Data Structure

### `Certificate` Struct
| Field | Type | Description |
| :--- | :--- | :--- |
| `certId` | `string` | Unique certificate identifier (e.g., `"CERT-2026-001"`). |
| `documentHash` | `bytes32` | SHA-256 hash of the final PDF certificate (with embedded QR). |
| `issuer` | `address` | Address of the `ISSUER_ROLE` account that issued it (`msg.sender`). |
| `issuedAt` | `uint64` | Unix timestamp (`block.timestamp`) when issued. |
| `isRevoked` | `bool` | `true` if revoked; `false` otherwise. |
| `revokeReasonCode` | `uint8` | `0` if active; `1`=wrong info, `2`=fraud, `3`=unauthorized, `4`=other. |
| `replacesCertId` | `string` | Previous `certId` if this is a reissue; empty string `""` otherwise. |
| `exists` | `bool` | Distinguishes nonexistent records from revoked records. |

---

## 3. State Variables & Mappings

| Variable | Visibility | Type | Purpose |
| :--- | :--- | :--- | :--- |
| `ISSUER_ROLE` | `public constant` | `bytes32` | `keccak256("ISSUER_ROLE")` |
| `certificates` | `private` | `mapping(string => Certificate)` | Stores certificate record by `certId`. |
| `usedHashes` | `private` | `mapping(bytes32 => bool)` | Prevents registering the same PDF SHA-256 twice. |
| `totalIssued` | `public` | `uint256` | Total certificates ever issued. |
| `totalRevoked` | `public` | `uint256` | Total certificates revoked (`active = totalIssued - totalRevoked`). |

---

## 4. Events

1. `CertificateIssued(string indexed certIdHash, string certId, bytes32 indexed documentHash, address indexed issuer, uint64 issuedAt, string replacesCertId)`
2. `CertificateRevoked(string indexed certIdHash, string certId, uint8 reasonCode, address indexed revokedBy, uint64 revokedAt)`
3. Built-in OpenZeppelin `AccessControl` events: `RoleGranted`, `RoleRevoked`.

---

## 5. Function Specifications

### 1. `issueCertificate(string calldata certId, bytes32 documentHash, string calldata replacesCertId)`
- **Access**: `onlyRole(ISSUER_ROLE)`
- **Validation**:
  - `bytes(certId).length > 0`
  - `documentHash != bytes32(0)`
  - `!certificates[certId].exists` (no duplicate ID)
  - `!usedHashes[documentHash]` (no duplicate PDF hash)
  - If `bytes(replacesCertId).length > 0`, `certificates[replacesCertId].exists` and `certificates[replacesCertId].isRevoked` must be `true`.
- **Behavior**: Store `Certificate`, mark `usedHashes[documentHash] = true`, increment `totalIssued`, emit `CertificateIssued`.

### 2. `batchIssueCertificates(string[] calldata certIds, bytes32[] calldata documentHashes)`
- **Access**: `onlyRole(ISSUER_ROLE)`
- **Validation**:
  - `certIds.length > 0` and `certIds.length == documentHashes.length`
  - Reasonable batch cap (e.g., `<= 100`) to avoid block gas limit issues.
  - Apply same per-item non-empty and uniqueness checks.
- **Behavior**: Loop and store each certificate, increment `totalIssued`, emit `CertificateIssued` per item. Used for CSV batch issuance and gas benchmarking.

### 3. `getCertificate(string calldata certId)` -> `Certificate memory`
- **Access**: `external view`
- **Behavior**: Returns the `Certificate` struct (`exists == false` if not found).

### 4. `verifyCertificate(string calldata certId, bytes32 candidateHash)` -> `uint8`
- **Access**: `external view`
- **Return codes**:
  - `0` (`NOT_FOUND`): `!certificates[certId].exists`
  - `2` (`REVOKED`): `certificates[certId].isRevoked`
  - `3` (`HASH_MISMATCH`): `candidateHash != bytes32(0) && certificates[certId].documentHash != candidateHash`
  - `1` (`VALID`): exists, not revoked, and hash matches (or `candidateHash == bytes32(0)` for ID-only lookup—UI must distinguish ID-only vs full PDF check).

### 5. `revokeCertificate(string calldata certId, uint8 reasonCode)`
- **Access**: `DEFAULT_ADMIN_ROLE` or original `issuer` who still holds `ISSUER_ROLE`.
- **Validation**:
  - `certificates[certId].exists == true`
  - `certificates[certId].isRevoked == false`
  - `reasonCode >= 1 && reasonCode <= 4`
- **Behavior**: Set `isRevoked = true`, `revokeReasonCode = reasonCode`, increment `totalRevoked`, emit `CertificateRevoked`. Never deletes the record.

### 6. `getStats()` -> `(uint256 issued, uint256 revoked, uint256 active)`
- **Access**: `external view`
- **Behavior**: Returns `(totalIssued, totalRevoked, totalIssued - totalRevoked)`.
