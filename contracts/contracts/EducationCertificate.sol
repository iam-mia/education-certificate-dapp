// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/**
 * @title EducationCertificate
 * @notice Skeleton smart contract for issuing and verifying academic certificates.
 * @dev Full business logic will be implemented by the team following docs/SMART_CONTRACT_DESIGN.md.
 */
contract EducationCertificate {
    struct Certificate {
        string certId;
        string studentName;
        string courseName;
        string ipfsHash;
        uint256 issueDate;
        bool isRevoked;
        bool exists;
    }

    address public admin;
    mapping(string => Certificate) private certificates;

    event CertificateIssued(
        string indexed certIdHash,
        string certId,
        string studentName,
        string courseName,
        uint256 issueDate,
        address indexed issuedBy
    );

    event CertificateRevoked(
        string indexed certIdHash,
        string certId,
        uint256 revokeDate,
        address indexed revokedBy
    );

    event AdminTransferred(
        address indexed previousAdmin,
        address indexed newAdmin
    );

    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin can perform this action");
        _;
    }

    constructor() {
        admin = msg.sender;
        emit AdminTransferred(address(0), msg.sender);
    }

    // TODO (Member 1 - Bách): Implement issueCertificate(...)
    // TODO (Member 2 - Minh Anh): Implement getCertificate(...) and verifyCertificate(...)
    // TODO (Member 3 - Đài): Implement revokeCertificate(...) and transferAdmin(...)
}

