// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {EducationCertificate} from "../EducationCertificate.sol";

/**
 * @title EventsAndStatsHarness
 * @notice Test-only harness allowing Module 4 unit tests to verify getStats() and
 *         CertificateIssued / CertificateRevoked event emissions independently before
 *         other team modules (issuance/revocation) are merged.
 */
contract EventsAndStatsHarness is EducationCertificate {
    function simulateIssueForTest(
        string calldata certId,
        bytes32 documentHash,
        string calldata replacesCertId
    ) external returns (uint64 issuedAt) {
        issuedAt = uint64(block.timestamp);
        totalIssued += 1;
        emit CertificateIssued(
            certId,
            certId,
            documentHash,
            msg.sender,
            issuedAt,
            replacesCertId
        );
    }

    function simulateRevokeForTest(
        string calldata certId,
        uint8 reasonCode
    ) external returns (uint64 revokedAt) {
        revokedAt = uint64(block.timestamp);
        totalRevoked += 1;
        emit CertificateRevoked(
            certId,
            certId,
            reasonCode,
            msg.sender,
            revokedAt
        );
    }
}
