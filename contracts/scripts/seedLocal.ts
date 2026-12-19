import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { network } from "hardhat";

const { ethers } = await network.getOrCreate();

function buildMinimalDemoPdf(lines: string[]): Buffer {
  const escapedLines = lines.map((line) =>
    line.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)")
  );
  const textCommands = [
    "BT",
    "/F1 18 Tf",
    "72 740 Td",
    `(${escapedLines[0] ?? "Education Certificate"}) Tj`,
    "/F1 12 Tf",
    ...escapedLines.slice(1).flatMap((line) => ["0 -24 Td", `(${line}) Tj`]),
    "ET",
  ].join("\n");

  const objects = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n",
    `4 0 obj\n<< /Length ${Buffer.byteLength(textCommands, "utf8")} >>\nstream\n${textCommands}\nendstream\nendobj\n`,
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj;
  }
  const xrefOffset = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf, "utf8");
}

function sha256Bytes32(buffer: Buffer): string {
  const digest = crypto.createHash("sha256").update(buffer).digest("hex");
  return `0x${digest}`;
}

async function main() {
  const [deployer, issuerAccount] = await ethers.getSigners();
  const net = await ethers.provider.getNetwork();

  console.log(`Seeding EducationCertificate on chainId=${net.chainId.toString()}...`);
  console.log(`Deployer (Admin + Issuer): ${deployer.address}`);
  console.log(`Secondary Issuer Account : ${issuerAccount.address}`);

  const Factory = await ethers.getContractFactory("EducationCertificate");
  const contract = await Factory.deploy();
  await contract.waitForDeployment();
  const contractAddress = await contract.getAddress();

  const issuerRole = await contract.ISSUER_ROLE();
  await (await contract.grantRole(issuerRole, issuerAccount.address)).wait();

  // Generate sample PDFs for live 2-layer verification testing
  const demoDir = path.resolve(process.cwd(), "demo-pdfs");
  fs.mkdirSync(demoDir, { recursive: true });

  const validPdfPath = path.join(demoDir, "CERT-2026-001.pdf");
  const tamperedPdfPath = path.join(demoDir, "CERT-2026-001-tampered.pdf");

  const validPdf = buildMinimalDemoPdf([
    "EDUCATION CERTIFICATE VERIFICATION DAPP",
    "Certificate ID: CERT-2026-001",
    "Student Name: Nguyen Van An",
    "Course: Blockchain Engineering",
    "Grade: Excellent (GPA 3.85)",
    "Status: Anchored On-Chain via SHA-256",
  ]);
  const tamperedPdf = Buffer.from(
    validPdf.toString("utf8").replace("GPA 3.85", "GPA 3.95"),
    "utf8"
  );

  fs.writeFileSync(validPdfPath, validPdf);
  fs.writeFileSync(tamperedPdfPath, tamperedPdf);

  const validPdfHash = sha256Bytes32(validPdf);

  // 1. Issue CERT-2026-001 (active, matches CERT-2026-001.pdf)
  await (await contract.issueCertificate("CERT-2026-001", validPdfHash, "")).wait();

  // 2. Issue CERT-2026-002 then revoke (reasonCode = 1: Incorrect certificate information)
  const cert2Hash = sha256Bytes32(Buffer.from("CERT-2026-002-original-pdf"));
  await (await contract.issueCertificate("CERT-2026-002", cert2Hash, "")).wait();
  await (await contract.revokeCertificate("CERT-2026-002", 1)).wait();

  // 3. Reissue CERT-2026-002-R1 replacing revoked CERT-2026-002
  const cert2ReissueHash = sha256Bytes32(Buffer.from("CERT-2026-002-R1-corrected-pdf"));
  await (
    await contract.issueCertificate("CERT-2026-002-R1", cert2ReissueHash, "CERT-2026-002")
  ).wait();

  // 4. Batch issue 5 more certificates (total 8 issued, 1 revoked, 7 active, 9 events)
  const batchIds = [
    "CERT-2026-003",
    "CERT-2026-004",
    "CERT-2026-005",
    "CERT-2026-006",
    "CERT-2026-007",
  ];
  const batchHashes = batchIds.map((id) => sha256Bytes32(Buffer.from(`${id}-pdf`)));
  await (await contract.batchIssueCertificates(batchIds, batchHashes)).wait();

  const [issued, revoked, active] = await contract.getStats();

  console.log("\n=== Local Seed Completed ===");
  console.log(`Contract Address : ${contractAddress}`);
  console.log(`On-chain Stats   : issued=${issued}, revoked=${revoked}, active=${active}`);
  console.log(`Valid Demo PDF   : ${validPdfPath}`);
  console.log(`Tampered Demo PDF: ${tamperedPdfPath}`);
  console.log("\nCopy into frontend/.env:");
  console.log(`VITE_CONTRACT_ADDRESS=${contractAddress}`);
  console.log(`VITE_CHAIN_ID=${net.chainId.toString()}`);
  console.log("VITE_RPC_URL=http://127.0.0.1:8545");
  console.log("VITE_START_BLOCK=0");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
