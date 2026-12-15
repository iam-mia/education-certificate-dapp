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

    mapping(string => Certificate) private certificates;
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

    // TODO (Member 1 - Bách): Implement issueCertificate(...) and batchIssueCertificates(...)
    // TODO (Member 2 - Minh Anh): Implement getCertificate(...) and verifyCertificate(...)
    // TODO (Member 3 - Đài): Implement revokeCertificate(...) and reissuance validation
    // TODO (Member 4 - Đăng): Implement getStats() and verify event emissions / Sepolia deployment
}
