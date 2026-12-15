export interface Certificate {
  certId: string;
  documentHash: string;
  issuer: string;
  issuedAt: number;
  isRevoked: boolean;
  revokeReasonCode: number;
  replacesCertId: string;
  exists: boolean;
}

export type VerificationStatus =
  | "valid"
  | "revoked"
  | "hash_mismatch"
  | "not_found"
  | "rpc_error";

export interface CertificateEventLog {
  certId: string;
  eventName: "CertificateIssued" | "CertificateRevoked";
  transactionHash: string;
  blockNumber: number;
  timestamp?: number;
}
