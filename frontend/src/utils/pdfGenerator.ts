import { PDFDocument, StandardFonts, rgb, type PDFFont } from "pdf-lib";
import QRCode from "qrcode";

export interface CertificatePdfInput {
  certId: string;
  studentName: string;
  courseName: string;
  issueDate?: string;
  replacesCertId?: string;
  origin?: string;
}

export interface GeneratedCertificatePdf {
  certId: string;
  studentName: string;
  courseName: string;
  issueDate: string;
  verifyUrl: string;
  pdfBytes: Uint8Array<ArrayBuffer>;
  pdfBlob: Blob;
  fileName: string;
  documentHash: string;
}

/**
 * Converts text to WinAnsi-safe ASCII for PDF standard fonts so Vietnamese
 * diacritics and non-Latin characters never throw pdf-lib encoding errors.
 */
function toWinAnsiSafe(text: string): string {
  return text
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function dataUrlToBytes(dataUrl: string): Uint8Array<ArrayBuffer> {
  const base64 = dataUrl.split(",")[1];
  if (!base64) {
    throw new Error("Failed to decode QR code PNG data URL.");
  }
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function fitFontSize(
  text: string,
  font: PDFFont,
  maxWidth: number,
  initialSize: number,
  minSize: number
): number {
  let size = initialSize;
  while (size > minSize && font.widthOfTextAtSize(text, size) > maxWidth) {
    size -= 1;
  }
  return size;
}

function sanitizeFileName(certId: string): string {
  const cleaned = certId.replace(/[^a-zA-Z0-9._-]/g, "_");
  return `${cleaned || "certificate"}.pdf`;
}

/**
 * Computes SHA-256 over raw PDF bytes via Web Crypto API and returns a 0x-prefixed bytes32 hex string.
 */
export async function computeBytesSha256(bytes: Uint8Array<ArrayBuffer>): Promise<string> {
  if (typeof crypto === "undefined" || !crypto.subtle) {
    throw new Error(
      "Web Crypto API is unavailable. Please use HTTPS or localhost to hash PDF bytes."
    );
  }

  const hashBuffer = await crypto.subtle.digest("SHA-256", bytes.buffer);
  const hashArray = new Uint8Array(hashBuffer);
  const hex = Array.from(hashArray)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `0x${hex}`;
}

/**
 * Generates an A4 landscape PDF certificate with an embedded QR code pointing to
 * `${origin}/verify/${certId}` and computes the SHA-256 bytes32 hash of the final PDF bytes.
 */
export async function generateCertificatePdf(
  input: CertificatePdfInput
): Promise<GeneratedCertificatePdf> {
  const certId = input.certId.trim();
  const studentName = input.studentName.trim();
  const courseName = input.courseName.trim();
  const replacesCertId = input.replacesCertId?.trim() ?? "";

  if (!certId) {
    throw new Error("Certificate ID is required to generate PDF.");
  }
  if (!studentName) {
    throw new Error("Student name is required to generate PDF.");
  }
  if (!courseName) {
    throw new Error("Course name is required to generate PDF.");
  }

  const issueDate =
    input.issueDate?.trim() || new Date().toISOString().slice(0, 10);
  const origin =
    input.origin ??
    (typeof window !== "undefined" ? window.location.origin : "http://localhost:5173");
  const verifyUrl = `${origin}/verify/${encodeURIComponent(certId)}`;

  const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
    width: 240,
    margin: 1,
    errorCorrectionLevel: "M",
  });
  const qrPngBytes = dataUrlToBytes(qrDataUrl);

  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(`Certificate ${certId}`);
  pdfDoc.setSubject(`Academic Certificate for ${toWinAnsiSafe(studentName)}`);
  pdfDoc.setProducer("Education Certificate Verification DApp");

  // Landscape A4 dimensions in PDF points
  const width = 841.89;
  const height = 595.28;
  const page = pdfDoc.addPage([width, height]);

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontSerifBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
  const fontSerifItalic = await pdfDoc.embedFont(StandardFonts.TimesRomanItalic);

  const navy = rgb(0.08, 0.2, 0.42);
  const gold = rgb(0.75, 0.58, 0.2);
  const darkText = rgb(0.12, 0.14, 0.18);
  const mutedText = rgb(0.38, 0.42, 0.48);

  // Clean certificate background and double frame
  page.drawRectangle({
    x: 0,
    y: 0,
    width,
    height,
    color: rgb(0.995, 0.995, 0.99),
  });
  page.drawRectangle({
    x: 28,
    y: 28,
    width: width - 56,
    height: height - 56,
    borderColor: navy,
    borderWidth: 4,
  });
  page.drawRectangle({
    x: 38,
    y: 38,
    width: width - 76,
    height: height - 76,
    borderColor: gold,
    borderWidth: 1.5,
  });

  const drawCentered = (
    text: string,
    y: number,
    font: PDFFont,
    size: number,
    color = darkText
  ) => {
    const safe = toWinAnsiSafe(text);
    const textWidth = font.widthOfTextAtSize(safe, size);
    page.drawText(safe, {
      x: (width - textWidth) / 2,
      y,
      size,
      font,
      color,
    });
  };

  drawCentered(
    "EDUCATION CERTIFICATE VERIFICATION DAPP",
    height - 92,
    fontBold,
    12,
    gold
  );
  drawCentered(
    "CERTIFICATE OF ACHIEVEMENT",
    height - 134,
    fontSerifBold,
    32,
    navy
  );

  // Decorative divider line
  page.drawLine({
    start: { x: 220, y: height - 154 },
    end: { x: width - 220, y: height - 154 },
    thickness: 1.5,
    color: gold,
  });

  drawCentered("This is to certify that", height - 196, fontSerifItalic, 16, mutedText);

  const safeStudent = toWinAnsiSafe(studentName);
  const studentSize = fitFontSize(safeStudent, fontSerifBold, width - 160, 34, 18);
  drawCentered(safeStudent, height - 246, fontSerifBold, studentSize, darkText);

  drawCentered(
    "has successfully completed the academic program",
    height - 290,
    fontSerifItalic,
    16,
    mutedText
  );

  const safeCourse = toWinAnsiSafe(courseName);
  const courseSize = fitFontSize(safeCourse, fontBold, width - 160, 22, 13);
  drawCentered(safeCourse, height - 330, fontBold, courseSize, navy);

  // Metadata block (bottom-left)
  const metaX = 72;
  const metaBaseY = 165;
  const safeCertId = toWinAnsiSafe(certId);
  const safeIssueDate = toWinAnsiSafe(issueDate);
  const safeVerifyUrl = toWinAnsiSafe(verifyUrl);

  page.drawText(`Certificate ID: ${safeCertId}`, {
    x: metaX,
    y: metaBaseY,
    size: 12,
    font: fontBold,
    color: darkText,
  });
  page.drawText(`Issue Date: ${safeIssueDate}`, {
    x: metaX,
    y: metaBaseY - 22,
    size: 11,
    font: fontRegular,
    color: darkText,
  });

  let nextMetaY = metaBaseY - 44;
  if (replacesCertId) {
    page.drawText(`Replaces Certificate: ${toWinAnsiSafe(replacesCertId)}`, {
      x: metaX,
      y: nextMetaY,
      size: 10,
      font: fontRegular,
      color: mutedText,
    });
    nextMetaY -= 20;
  }

  page.drawText("Verification URL:", {
    x: metaX,
    y: nextMetaY,
    size: 10,
    font: fontBold,
    color: mutedText,
  });
  const urlSize = fitFontSize(safeVerifyUrl, fontRegular, 470, 9.5, 7);
  page.drawText(safeVerifyUrl, {
    x: metaX,
    y: nextMetaY - 14,
    size: urlSize,
    font: fontRegular,
    color: navy,
  });
  page.drawText("Integrity: SHA-256 of this PDF is anchored on-chain.", {
    x: metaX,
    y: nextMetaY - 34,
    size: 9,
    font: fontRegular,
    color: mutedText,
  });

  // Embedded QR Code (bottom-right)
  const qrImage = await pdfDoc.embedPng(qrPngBytes);
  const qrSize = 112;
  const qrX = width - 72 - qrSize;
  const qrY = 74;

  page.drawRectangle({
    x: qrX - 6,
    y: qrY - 6,
    width: qrSize + 12,
    height: qrSize + 12,
    borderColor: navy,
    borderWidth: 1,
    color: rgb(1, 1, 1),
  });
  page.drawImage(qrImage, {
    x: qrX,
    y: qrY,
    width: qrSize,
    height: qrSize,
  });

  const qrCaption = "Scan QR to Verify";
  const captionWidth = fontBold.widthOfTextAtSize(qrCaption, 9);
  page.drawText(qrCaption, {
    x: qrX + (qrSize - captionWidth) / 2,
    y: qrY - 18,
    size: 9,
    font: fontBold,
    color: navy,
  });

  const rawPdfBytes = await pdfDoc.save();
  const pdfBytes = new Uint8Array(rawPdfBytes);
  const documentHash = await computeBytesSha256(pdfBytes);
  const pdfBlob = new Blob([pdfBytes], { type: "application/pdf" });

  return {
    certId,
    studentName,
    courseName,
    issueDate,
    verifyUrl,
    pdfBytes,
    pdfBlob,
    fileName: sanitizeFileName(certId),
    documentHash,
  };
}

/**
 * Triggers a client-side file download for a generated PDF certificate.
 */
export function downloadCertificatePdf(generated: GeneratedCertificatePdf): void {
  const url = URL.createObjectURL(generated.pdfBlob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = generated.fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
