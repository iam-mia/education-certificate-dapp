import type { Translations } from "../i18n/translations";

export type FriendlyRpcErrorKind =
  | "rpc_unreachable"
  | "contract_not_deployed"
  | "web_crypto_unavailable"
  | "unknown";

export function classifyRpcError(error: unknown): FriendlyRpcErrorKind {
  const raw =
    typeof error === "string"
      ? error
      : error instanceof Error
        ? error.message
        : String(error ?? "");
  const lower = raw.toLowerCase();

  if (
    lower.includes("web crypto api is unavailable") ||
    lower.includes("crypto.subtle")
  ) {
    return "web_crypto_unavailable";
  }

  if (
    lower.includes("bad_data") ||
    lower.includes("could not decode result data") ||
    lower.includes('value="0x"') ||
    lower.includes("no contract bytecode")
  ) {
    return "contract_not_deployed";
  }

  if (
    lower.includes("failed to fetch") ||
    lower.includes("network error") ||
    lower.includes("econnrefused") ||
    lower.includes("could not detect network") ||
    lower.includes("err_connection_refused") ||
    lower.includes("unable to reach blockchain rpc") ||
    lower.includes("timeout")
  ) {
    return "rpc_unreachable";
  }

  return "unknown";
}

export function formatFriendlyRpcError(
  error: unknown,
  t: Translations,
  fallback: string
): string {
  const kind = classifyRpcError(error);
  if (kind === "rpc_unreachable") {
    return t.hints.errRpcUnreachable;
  }
  if (kind === "contract_not_deployed") {
    return t.hints.errContractNotDeployed;
  }
  if (kind === "web_crypto_unavailable") {
    return t.hints.errWebCryptoUnavailable;
  }
  if (typeof error === "string" && error.trim()) {
    return error;
  }
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }
  return fallback;
}
