import { Contract, type InterfaceAbi, type Provider, type Signer } from "ethers";
import type { Certificate, CertificateEventLog } from "../types/certificate";

/**
 * Contract address configured via Vite environment variable.
 * Set VITE_CONTRACT_ADDRESS in frontend/.env (see .env.example).
 */
export const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS ?? "";

/**
 * Placeholder ABI.
 * TODO (Team): Replace with the compiled EducationCertificate ABI from contracts/artifacts.
 */
export const CONTRACT_ABI: InterfaceAbi = [];

/**
 * Placeholder for initializing an Ethers.js Contract instance.
 */
export function getCertificateContract(signerOrProvider: Signer | Provider): Contract {
  if (!CONTRACT_ADDRESS) {
    throw new Error("Contract address is not configured (VITE_CONTRACT_ADDRESS).");
  }
  return new Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signerOrProvider);
}

/**
 * TODO (Member 3): Read contract admin address.
 */
export async function getAdminAddress(_provider: Provider): Promise<string> {
  throw new Error("Not implemented yet. See docs/TEAM_TASKS.md (Member 3).");
}

/**
 * TODO (Member 2): Read certificate details by ID.
 */
export async function getCertificate(
  _provider: Provider,
  _certId: string
): Promise<Certificate> {
  throw new Error("Not implemented yet. See docs/TEAM_TASKS.md (Member 2).");
}

/**
 * TODO (Member 2): Verify whether a certificate exists and is not revoked.
 */
export async function verifyCertificate(
  _provider: Provider,
  _certId: string
): Promise<boolean> {
  throw new Error("Not implemented yet. See docs/TEAM_TASKS.md (Member 2).");
}

/**
 * TODO (Member 1): Issue a new certificate (requires admin signer).
 */
export async function issueCertificate(
  _signer: Signer,
  _certId: string,
  _studentName: string,
  _courseName: string,
  _ipfsHash: string
): Promise<string> {
  throw new Error("Not implemented yet. See docs/TEAM_TASKS.md (Member 1).");
}

/**
 * TODO (Member 3): Revoke an existing certificate (requires admin signer).
 */
export async function revokeCertificate(
  _signer: Signer,
  _certId: string
): Promise<string> {
  throw new Error("Not implemented yet. See docs/TEAM_TASKS.md (Member 3).");
}

/**
 * TODO (Member 4): Query CertificateIssued and CertificateRevoked event logs.
 */
export async function getCertificateHistory(
  _provider: Provider
): Promise<CertificateEventLog[]> {
  throw new Error("Not implemented yet. See docs/TEAM_TASKS.md (Member 4).");
}
