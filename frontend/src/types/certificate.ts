export interface Certificate {
  certId: string;
  studentName: string;
  courseName: string;
  ipfsHash: string;
  issueDate: number;
  isRevoked: boolean;
  exists: boolean;
}

export type VerificationStatus = "valid" | "revoked" | "not_found";

export interface CertificateEventLog {
  certId: string;
  eventName: "CertificateIssued" | "CertificateRevoked";
  transactionHash: string;
  blockNumber: number;
  timestamp?: number;
}

