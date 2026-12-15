/**
 * Computes the SHA-256 digest of a File or ArrayBuffer directly in the browser
 * using the Web Crypto API, returning a 0x-prefixed 32-byte hex string (Solidity bytes32).
 */
export async function computeFileSha256(file: File | ArrayBuffer): Promise<string> {
  if (typeof crypto === "undefined" || !crypto.subtle) {
    throw new Error(
      "Web Crypto API is unavailable. Please use HTTPS or localhost to hash PDF files."
    );
  }

  const buffer = file instanceof File ? await file.arrayBuffer() : file;
  const hashBuffer = await crypto.subtle.digest("SHA-256", buffer);
  const hashBytes = new Uint8Array(hashBuffer);
  const hex = Array.from(hashBytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  return `0x${hex}`;
}
