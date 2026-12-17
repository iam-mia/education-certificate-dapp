// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {EducationCertificate} from "../EducationCertificate.sol";

/**
 * @title EducationCertificateHarness
 * @notice Test-only harness allowing unit tests to seed certificate states independently
 *         before other team modules (issuance/revocation) are merged.
 */
contract EducationCertificateHarness is EducationCertificate {
    function seedCertificateForTest(
        string calldata certId,
        bytes32 documentHash,
        address issuer,
        uint64 issuedAt,
        bool isRevoked,
        uint8 revokeReasonCode,
        string calldata replacesCertId
    ) external {
        certificates[certId] = Certificate({
            certId: certId,
            documentHash: documentHash,
            issuer: issuer,
            issuedAt: issuedAt,
            isRevoked: isRevoked,
            revokeReasonCode: revokeReasonCode,
            replacesCertId: replacesCertId,
            exists: true
        });
    }

    function validateReplacesCertIdForTest(string calldata replacesCertId) external view {
        _validateReplacesCertId(replacesCertId);
    }
}
