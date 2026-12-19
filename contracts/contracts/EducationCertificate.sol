// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";

/**
 * @title EducationCertificate
 * @notice Skeleton smart contract for issuing, batch-issuing, revoking, and verifying academic certificates.
 * @dev Full business logic will be implemented by the team following docs/SMART_CONTRACT_DESIGN.md.
 */
contract EducationCertificate is AccessControl {
    bytes32 public constant ISSUER_ROLE = keccak256("ISSUER_ROLE");
    uint256 public constant MAX_BATCH_SIZE = 100;

    struct Certificate {
        string certId;
        bytes32 documentHash;
        address issuer;
        uint64 issuedAt;
        bool isRevoked;
        uint8 revokeReasonCode;
        string replacesCertId;
        bool exists;
    }

    mapping(string => Certificate) internal certificates;
    mapping(bytes32 => bool) private usedHashes;

    uint256 public totalIssued;
    uint256 public totalRevoked;

    event CertificateIssued(
        string indexed certIdHash,
        string certId,
        bytes32 indexed documentHash,
        address indexed issuer,
        uint64 issuedAt,
        string replacesCertId
    );

    event CertificateRevoked(
        string indexed certIdHash,
        string certId,
        uint8 reasonCode,
        address indexed revokedBy,
        uint64 revokedAt
    );

    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(ISSUER_ROLE, msg.sender);
    }

    /**
     * @notice Issues a single academic certificate record on-chain.
     * @param certId Unique certificate identifier (e.g., "CERT-2026-001").
     * @param documentHash SHA-256 hash of the final PDF certificate (with embedded QR).
     * @param replacesCertId Previous revoked certId if reissuing; empty string otherwise.
     */
    function issueCertificate(
        string calldata certId,
        bytes32 documentHash,
        string calldata replacesCertId
    ) external onlyRole(ISSUER_ROLE) {
        _validateReplacesCertId(replacesCertId);
        _storeCertificate(certId, documentHash, replacesCertId, uint64(block.timestamp));
        totalIssued += 1;
    }

    /**
     * @notice Issues multiple certificates in a single transaction (e.g., CSV batch issuance).
     * @param certIds Array of unique certificate identifiers.
     * @param documentHashes Array of SHA-256 PDF hashes corresponding to certIds.
     */
    function batchIssueCertificates(
        string[] calldata certIds,
        bytes32[] calldata documentHashes
    ) external onlyRole(ISSUER_ROLE) {
        uint256 length = certIds.length;
        require(length > 0, "Batch cannot be empty");
        require(length == documentHashes.length, "Array length mismatch");
        require(length <= MAX_BATCH_SIZE, "Batch exceeds maximum size");

        uint64 issuedAt = uint64(block.timestamp);
        for (uint256 i = 0; i < length; ) {
            _storeCertificate(certIds[i], documentHashes[i], "", issuedAt);
            unchecked {
                ++i;
            }
        }
        totalIssued += length;
    }

    function _storeCertificate(
        string calldata certId,
        bytes32 documentHash,
        string memory replacesCertId,
        uint64 issuedAt
    ) internal {
        require(bytes(certId).length > 0, "Certificate ID cannot be empty");
        require(documentHash != bytes32(0), "Document hash cannot be empty");
        require(!certificates[certId].exists, "Certificate already exists");
        require(!usedHashes[documentHash], "Document hash already used");

        certificates[certId] = Certificate({
            certId: certId,
            documentHash: documentHash,
            issuer: msg.sender,
            issuedAt: issuedAt,
            isRevoked: false,
            revokeReasonCode: 0,
            replacesCertId: replacesCertId,
            exists: true
        });
        usedHashes[documentHash] = true;

        emit CertificateIssued(
            certId,
            certId,
            documentHash,
            msg.sender,
            issuedAt,
            replacesCertId
        );
    }

    /**
     * @notice Returns the stored certificate record for a given certId.
     * @dev Returns a struct with exists == false if the certificate has not been issued.
     */
    function getCertificate(string calldata certId) external view returns (Certificate memory) {
        return certificates[certId];
    }

    /**
     * @notice Verifies certificate existence, revocation status, and optional PDF SHA-256 hash.
     * @return status 0 = NOT_FOUND, 1 = VALID, 2 = REVOKED, 3 = HASH_MISMATCH
     */
    function verifyCertificate(
        string calldata certId,
        bytes32 candidateHash
    ) external view returns (uint8) {
        Certificate storage cert = certificates[certId];
        if (!cert.exists) {
            return 0; // NOT_FOUND
        }
        if (cert.isRevoked) {
            return 2; // REVOKED
        }
        if (candidateHash != bytes32(0) && cert.documentHash != candidateHash) {
            return 3; // HASH_MISMATCH
        }
        return 1; // VALID
    }

    function revokeCertificate(string calldata certId, uint8 reasonCode) external {
        Certificate storage cert = certificates[certId];

        require(cert.exists, "Certificate not found");
        require(!cert.isRevoked, "Certificate already revoked");
        require(reasonCode >= 1 && reasonCode <= 4, "Invalid reason code");
        require(
            hasRole(DEFAULT_ADMIN_ROLE, msg.sender)
                || (cert.issuer == msg.sender && hasRole(ISSUER_ROLE, msg.sender)),
            "Not authorized to revoke"
        );

        cert.isRevoked = true;
        cert.revokeReasonCode = reasonCode;
        totalRevoked += 1;

        emit CertificateRevoked(
            certId,
            certId,
            reasonCode,
            msg.sender,
            uint64(block.timestamp)
        );
    }

    function _validateReplacesCertId(string calldata replacesCertId) internal view {
        if (bytes(replacesCertId).length == 0) {
            return;
        }

        require(certificates[replacesCertId].exists, "Replaced certificate not found");
        require(certificates[replacesCertId].isRevoked, "Replaced certificate not revoked");
    }

    /**
     * @notice Returns aggregated certificate statistics on-chain.
     * @return issued Total number of certificates ever issued.
     * @return revoked Total number of certificates revoked.
     * @return active Currently active certificates (issued - revoked).
     */
    function getStats() external view returns (uint256 issued, uint256 revoked, uint256 active) {
        return (totalIssued, totalRevoked, totalIssued - totalRevoked);
    }
}
