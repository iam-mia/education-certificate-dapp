import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.getOrCreate();

describe("EducationCertificate — Verification (Module 2)", function () {
  const VALID_HASH = ethers.keccak256(ethers.toUtf8Bytes("valid-certificate-pdf-bytes"));
  const TAMPERED_HASH = ethers.keccak256(ethers.toUtf8Bytes("tampered-certificate-pdf-bytes"));

  async function deployHarnessFixture() {
    const [deployer] = await ethers.getSigners();
    const HarnessFactory = await ethers.getContractFactory("EducationCertificateHarness");
    const contract = await HarnessFactory.deploy();
    await contract.waitForDeployment();

    await contract.seedCertificateForTest(
      "CERT-2026-001",
      VALID_HASH,
      deployer.address,
      1765780000,
      false,
      0,
      ""
    );

    await contract.seedCertificateForTest(
      "CERT-2026-REV",
      VALID_HASH,
      deployer.address,
      1765780000,
      true,
      1,
      ""
    );

    return { contract, deployer };
  }

  it("Should return 0 (NOT_FOUND) and exists=false for nonexistent certificate", async function () {
    const { contract } = await deployHarnessFixture();

    expect(await contract.verifyCertificate("CERT-UNKNOWN", VALID_HASH)).to.equal(0n);

    const record = await contract.getCertificate("CERT-UNKNOWN");
    expect(record.exists).to.equal(false);
  });

  it("Should return 1 (VALID) when certificate exists, is active, and hash matches", async function () {
    const { contract, deployer } = await deployHarnessFixture();

    expect(await contract.verifyCertificate("CERT-2026-001", VALID_HASH)).to.equal(1n);

    const record = await contract.getCertificate("CERT-2026-001");
    expect(record.exists).to.equal(true);
    expect(record.certId).to.equal("CERT-2026-001");
    expect(record.documentHash).to.equal(VALID_HASH);
    expect(record.issuer).to.equal(deployer.address);
    expect(record.isRevoked).to.equal(false);
  });

  it("Should return 1 (VALID) for ID-only lookup when candidateHash is ZeroHash", async function () {
    const { contract } = await deployHarnessFixture();

    expect(await contract.verifyCertificate("CERT-2026-001", ethers.ZeroHash)).to.equal(1n);
  });

  it("Should return 3 (HASH_MISMATCH) when active certificate hash does not match PDF", async function () {
    const { contract } = await deployHarnessFixture();

    expect(await contract.verifyCertificate("CERT-2026-001", TAMPERED_HASH)).to.equal(3n);
  });

  it("Should return 2 (REVOKED) even when candidateHash matches original PDF", async function () {
    const { contract } = await deployHarnessFixture();

    expect(await contract.verifyCertificate("CERT-2026-REV", VALID_HASH)).to.equal(2n);
  });

  it("Should prioritize 2 (REVOKED) over 3 (HASH_MISMATCH) for revoked certificates", async function () {
    const { contract } = await deployHarnessFixture();

    expect(await contract.verifyCertificate("CERT-2026-REV", TAMPERED_HASH)).to.equal(2n);
  });
});
