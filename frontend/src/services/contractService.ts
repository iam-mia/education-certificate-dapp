import {
  Contract,
  JsonRpcProvider,
  ZeroHash,
  type InterfaceAbi,
  type Provider,
  type Signer,
} from "ethers";
import type {
  Certificate,
  CertificateEventLog,
  CertificateStats,
  CertificateSummary,
  PaginatedCertificateHistory,
  VerificationStatus,
} from "../types/certificate";
import { EXPECTED_CHAIN_ID } from "./walletService";

export { EXPECTED_CHAIN_ID };

/**
 * Contract address & RPC URL configured via Vite environment variables.
 * Set VITE_CONTRACT_ADDRESS and VITE_RPC_URL in frontend/.env (see .env.example).
 */
export const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS ?? "";
export const DEFAULT_RPC_URL =
  import.meta.env.VITE_RPC_URL ?? "http://127.0.0.1:8545";

export const MAX_BATCH_SIZE = 100;

/**
 * Human-readable ABI for EducationCertificate (synced with compiled Hardhat artifact).
 */
export const CONTRACT_ABI: InterfaceAbi = [
  "function ISSUER_ROLE() view returns (bytes32)",
  "function DEFAULT_ADMIN_ROLE() view returns (bytes32)",
  "function MAX_BATCH_SIZE() view returns (uint256)",
  "function hasRole(bytes32 role, address account) view returns (bool)",
  "function grantRole(bytes32 role, address account)",
  "function revokeRole(bytes32 role, address account)",
  "function totalIssued() view returns (uint256)",
  "function totalRevoked() view returns (uint256)",
  "function getStats() view returns (uint256 issued, uint256 revoked, uint256 active)",
  "function issueCertificate(string certId, bytes32 documentHash, string replacesCertId)",
  "function batchIssueCertificates(string[] certIds, bytes32[] documentHashes)",
  "function getCertificate(string certId) view returns (tuple(string certId, bytes32 documentHash, address issuer, uint64 issuedAt, bool isRevoked, uint8 revokeReasonCode, string replacesCertId, bool exists))",
  "function verifyCertificate(string certId, bytes32 candidateHash) view returns (uint8)",
  "function revokeCertificate(string certId, uint8 reasonCode)",
  "error AccessControlUnauthorizedAccount(address account, bytes32 neededRole)",
  "event CertificateIssued(string indexed certIdHash, string certId, bytes32 indexed documentHash, address indexed issuer, uint64 issuedAt, string replacesCertId)",
  "event CertificateRevoked(string indexed certIdHash, string certId, uint8 reasonCode, address indexed revokedBy, uint64 revokedAt)",
];

export const REVOKE_REASON_LABELS: Record<number, string> = {
  0: "None",
  1: "Incorrect certificate information",
  2: "Academic fraud / misconduct",
  3: "Issued without authorization",
  4: "Other administrative reason",
};

/**
 * Public read-only JSON-RPC provider so verifiers do not need MetaMask.
 */
export function getReadProvider(): JsonRpcProvider {
  return new JsonRpcProvider(DEFAULT_RPC_URL);
}

/**
 * Initializes an Ethers.js Contract instance.
 */
export function getCertificateContract(signerOrProvider: Signer | Provider): Contract {
  if (!CONTRACT_ADDRESS) {
    throw new Error("Contract address is not configured (VITE_CONTRACT_ADDRESS).");
  }
  return new Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signerOrProvider);
}

function mapStatusCode(code: number): VerificationStatus {
  switch (code) {
    case 1:
      return "valid";
    case 2:
      return "revoked";
    case 3:
      return "hash_mismatch";
    default:
      return "not_found";
  }
}

/**
 * Reads certificate details by ID from the smart contract.
 */
export async function getCertificate(
  provider: Provider,
  certId: string
): Promise<Certificate> {
  const contract = getCertificateContract(provider);
  const raw = await contract.getCertificate(certId);

  return {
    certId: raw.certId,
    documentHash: raw.documentHash,
    issuer: raw.issuer,
    issuedAt: Number(raw.issuedAt),
    isRevoked: Boolean(raw.isRevoked),
    revokeReasonCode: Number(raw.revokeReasonCode),
    replacesCertId: raw.replacesCertId,
    exists: Boolean(raw.exists),
  };
}

/**
 * Verifies certificate status and optional SHA-256 PDF hash on-chain.
 */
export async function verifyCertificate(
  provider: Provider,
  certId: string,
  candidateHash: string = ZeroHash
): Promise<VerificationStatus> {
  const contract = getCertificateContract(provider);
  const code = Number(await contract.verifyCertificate(certId, candidateHash));
  return mapStatusCode(code);
}

export interface TwoLayerVerificationResult {
  status: VerificationStatus;
  certificate: Certificate | null;
  checkedPdfHash: boolean;
  errorMessage?: string;
}

/**
 * Performs public 2-layer verification (on-chain state + optional PDF SHA-256).
 * Separates RPC/network failures ("rpc_error") from nonexistent certificates ("not_found").
 */
export async function verifyCertificateTwoLayer(
  certId: string,
  candidateHash?: string
): Promise<TwoLayerVerificationResult> {
  const trimmedId = certId.trim();
  if (!trimmedId) {
    return {
      status: "not_found",
      certificate: null,
      checkedPdfHash: false,
      errorMessage: "Please enter a Certificate ID.",
    };
  }

  try {
    const provider = getReadProvider();
    const hashArg = candidateHash && candidateHash.length > 0 ? candidateHash : ZeroHash;
    const [status, certificate] = await Promise.all([
      verifyCertificate(provider, trimmedId, hashArg),
      getCertificate(provider, trimmedId),
    ]);

    return {
      status,
      certificate: certificate.exists ? certificate : null,
      checkedPdfHash: Boolean(candidateHash),
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unable to reach blockchain RPC node.";
    return {
      status: "rpc_error",
      certificate: null,
      checkedPdfHash: Boolean(candidateHash),
      errorMessage: message,
    };
  }
}

export interface WalletRoles {
  isAdmin: boolean;
  isIssuer: boolean;
}

export async function getWalletRoles(
  provider: Provider,
  address: string
): Promise<WalletRoles> {
  const contract = getCertificateContract(provider);
  const [adminRole, issuerRole] = await Promise.all([
    contract.DEFAULT_ADMIN_ROLE() as Promise<string>,
    contract.ISSUER_ROLE() as Promise<string>,
  ]);
  const [isAdmin, isIssuer] = await Promise.all([
    contract.hasRole(adminRole, address) as Promise<boolean>,
    contract.hasRole(issuerRole, address) as Promise<boolean>,
  ]);

  return { isAdmin, isIssuer };
}

const BYTES32_HEX_PATTERN = /^0x[0-9a-fA-F]{64}$/;

/**
 * Issues a single certificate on-chain (requires ISSUER_ROLE signer).
 */
export async function issueCertificate(
  signer: Signer,
  certId: string,
  documentHash: string,
  replacesCertId = ""
): Promise<string> {
  const trimmedId = certId.trim();
  const trimmedReplaces = replacesCertId.trim();

  if (!trimmedId) {
    throw new Error("Certificate ID cannot be empty.");
  }
  if (!BYTES32_HEX_PATTERN.test(documentHash) || documentHash === ZeroHash) {
    throw new Error("Document hash must be a valid non-zero 32-byte SHA-256 hex string.");
  }

  const contract = getCertificateContract(signer);
  const transaction = await contract.issueCertificate(
    trimmedId,
    documentHash,
    trimmedReplaces
  );
  await transaction.wait();
  return transaction.hash;
}

/**
 * Issues multiple certificates in a single on-chain transaction (requires ISSUER_ROLE signer).
 */
export async function batchIssueCertificates(
  signer: Signer,
  certIds: string[],
  documentHashes: string[]
): Promise<string> {
  if (certIds.length === 0) {
    throw new Error("Batch cannot be empty.");
  }
  if (certIds.length !== documentHashes.length) {
    throw new Error("Certificate IDs and document hashes arrays must have equal length.");
  }
  if (certIds.length > MAX_BATCH_SIZE) {
    throw new Error(`Batch exceeds maximum allowed size (${MAX_BATCH_SIZE}).`);
  }

  const normalizedIds = certIds.map((id) => id.trim());
  for (let i = 0; i < normalizedIds.length; i++) {
    if (!normalizedIds[i]) {
      throw new Error(`Certificate ID at index ${i} cannot be empty.`);
    }
    if (!BYTES32_HEX_PATTERN.test(documentHashes[i]) || documentHashes[i] === ZeroHash) {
      throw new Error(`Document hash at index ${i} must be a valid non-zero bytes32 hex.`);
    }
  }

  const contract = getCertificateContract(signer);
  const transaction = await contract.batchIssueCertificates(normalizedIds, documentHashes);
  await transaction.wait();
  return transaction.hash;
}

export async function revokeCertificate(
  signer: Signer,
  certId: string,
  reasonCode: number
): Promise<string> {
  const contract = getCertificateContract(signer);
  const transaction = await contract.revokeCertificate(certId, reasonCode);
  await transaction.wait();
  return transaction.hash;
}

export async function grantIssuerRole(signer: Signer, account: string): Promise<string> {
  const contract = getCertificateContract(signer);
  const issuerRole = await contract.ISSUER_ROLE();
  const transaction = await contract.grantRole(issuerRole, account);
  await transaction.wait();
  return transaction.hash;
}

export async function revokeIssuerRole(signer: Signer, account: string): Promise<string> {
  const contract = getCertificateContract(signer);
  const issuerRole = await contract.ISSUER_ROLE();
  const transaction = await contract.revokeRole(issuerRole, account);
  await transaction.wait();
  return transaction.hash;
}

/**
 * Reads aggregated certificate counters (issued, revoked, active) from the smart contract.
 */
export async function getStats(provider?: Provider): Promise<CertificateStats> {
  const activeProvider = provider ?? getReadProvider();
  const contract = getCertificateContract(activeProvider);
  const [issued, revoked, active] = await contract.getStats();

  return {
    issued: Number(issued),
    revoked: Number(revoked),
    active: Number(active),
  };
}

export interface CertificateHistoryQueryOptions {
  page?: number;
  pageSize?: number;
  fromBlock?: number;
  toBlock?: number | "latest";
}

const DEFAULT_START_BLOCK = (() => {
  const parsed = Number(import.meta.env.VITE_START_BLOCK ?? 0);
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : 0;
})();

/**
 * Queries all CertificateIssued and CertificateRevoked event logs and sorts them newest-first.
 */
export async function queryAllCertificateEvents(
  provider?: Provider,
  options: Pick<CertificateHistoryQueryOptions, "fromBlock" | "toBlock"> = {}
): Promise<CertificateEventLog[]> {
  const activeProvider = provider ?? getReadProvider();
  const contract = getCertificateContract(activeProvider);

  const fromBlock = options.fromBlock ?? DEFAULT_START_BLOCK;
  const toBlock = options.toBlock ?? "latest";

  const [issuedLogs, revokedLogs] = await Promise.all([
    contract.queryFilter(contract.filters.CertificateIssued(), fromBlock, toBlock),
    contract.queryFilter(contract.filters.CertificateRevoked(), fromBlock, toBlock),
  ]);

  const events: CertificateEventLog[] = [];

  for (const log of issuedLogs) {
    if (!("args" in log)) continue;
    events.push({
      certId: String(log.args.certId),
      eventName: "CertificateIssued",
      transactionHash: log.transactionHash,
      blockNumber: log.blockNumber,
      logIndex: log.index,
      timestamp: Number(log.args.issuedAt),
      actor: String(log.args.issuer),
      documentHash: String(log.args.documentHash),
      replacesCertId: String(log.args.replacesCertId ?? ""),
    });
  }

  for (const log of revokedLogs) {
    if (!("args" in log)) continue;
    events.push({
      certId: String(log.args.certId),
      eventName: "CertificateRevoked",
      transactionHash: log.transactionHash,
      blockNumber: log.blockNumber,
      logIndex: log.index,
      timestamp: Number(log.args.revokedAt),
      actor: String(log.args.revokedBy),
      reasonCode: Number(log.args.reasonCode),
    });
  }

  events.sort((a, b) => {
    if (b.blockNumber !== a.blockNumber) {
      return b.blockNumber - a.blockNumber;
    }
    return (b.logIndex ?? 0) - (a.logIndex ?? 0);
  });

  return events;
}

/**
 * Aggregates raw certificate events into 1 current-status summary row per certId.
 */
export function buildCertificateSummaries(
  events: CertificateEventLog[]
): CertificateSummary[] {
  const byCertId = new Map<string, CertificateSummary>();

  // Process oldest-first so revocation cleanly overrides issued state
  const chronological = [...events].reverse();
  for (const event of chronological) {
    const existing = byCertId.get(event.certId);
    const logIndex = event.logIndex ?? 0;

    if (event.eventName === "CertificateIssued") {
      byCertId.set(event.certId, {
        certId: event.certId,
        status: existing?.status ?? "active",
        issuer: event.actor ?? existing?.issuer ?? "",
        issuedAt: event.timestamp ?? existing?.issuedAt,
        revokedAt: existing?.revokedAt,
        revokedBy: existing?.revokedBy,
        reasonCode: existing?.reasonCode,
        replacesCertId: event.replacesCertId || existing?.replacesCertId,
        latestBlockNumber: event.blockNumber,
        latestLogIndex: logIndex,
        latestTransactionHash: event.transactionHash,
      });
    } else {
      byCertId.set(event.certId, {
        certId: event.certId,
        status: "revoked",
        issuer: existing?.issuer ?? event.actor ?? "",
        issuedAt: existing?.issuedAt,
        revokedAt: event.timestamp,
        revokedBy: event.actor,
        reasonCode: event.reasonCode,
        replacesCertId: existing?.replacesCertId,
        latestBlockNumber: event.blockNumber,
        latestLogIndex: logIndex,
        latestTransactionHash: event.transactionHash,
      });
    }
  }

  return Array.from(byCertId.values()).sort((a, b) => {
    if (b.latestBlockNumber !== a.latestBlockNumber) {
      return b.latestBlockNumber - a.latestBlockNumber;
    }
    return b.latestLogIndex - a.latestLogIndex;
  });
}

/**
 * Queries CertificateIssued and CertificateRevoked event logs via Ethers.js queryFilter,
 * sorts them newest-first, and returns a paginated result.
 */
export async function getCertificateHistory(
  provider?: Provider,
  options: CertificateHistoryQueryOptions = {}
): Promise<PaginatedCertificateHistory> {
  const pageSize = Math.max(1, options.pageSize ?? 10);
  const events = await queryAllCertificateEvents(provider, {
    fromBlock: options.fromBlock,
    toBlock: options.toBlock,
  });

  const totalItems = events.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const page = Math.min(Math.max(1, options.page ?? 1), totalPages);
  const startIndex = (page - 1) * pageSize;

  return {
    items: events.slice(startIndex, startIndex + pageSize),
    page,
    pageSize,
    totalItems,
    totalPages,
  };
}
