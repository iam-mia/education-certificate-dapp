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

export interface CertificateStats {
  issued: number;
  revoked: number;
  active: number;
}

export interface CertificateEventLog {
  certId: string;
  eventName: "CertificateIssued" | "CertificateRevoked";
  transactionHash: string;
  blockNumber: number;
  logIndex?: number;
  timestamp?: number;
  actor?: string;
  documentHash?: string;
  reasonCode?: number;
  replacesCertId?: string;
}

export interface PaginatedCertificateHistory {
  items: CertificateEventLog[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export interface CertificateSummary {
  certId: string;
  status: "active" | "revoked";
  issuer: string;
  issuedAt?: number;
  revokedAt?: number;
  revokedBy?: string;
  reasonCode?: number;
  replacesCertId?: string;
  latestBlockNumber: number;
  latestLogIndex: number;
  latestTransactionHash: string;
}
