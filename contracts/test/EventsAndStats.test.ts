import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.getOrCreate();

describe("EducationCertificate — Events & Stats (Module 4)", function () {
  const HASH_1 = ethers.keccak256(ethers.toUtf8Bytes("certificate-pdf-001"));
  const HASH_2 = ethers.keccak256(ethers.toUtf8Bytes("certificate-pdf-002"));
  const HASH_3 = ethers.keccak256(ethers.toUtf8Bytes("certificate-pdf-003"));

  async function deployHarnessFixture() {
    const [deployer, issuer] = await ethers.getSigners();
    const HarnessFactory = await ethers.getContractFactory("EventsAndStatsHarness");
    const contract = await HarnessFactory.deploy();
    await contract.waitForDeployment();
    return { contract, deployer, issuer };
  }

  describe("getStats()", function () {
    it("Should return (0, 0, 0) immediately after deploying EducationCertificate", async function () {
      const Factory = await ethers.getContractFactory("EducationCertificate");
      const contract = await Factory.deploy();
      await contract.waitForDeployment();

      const [issued, revoked, active] = await contract.getStats();
      expect(issued).to.equal(0n);
      expect(revoked).to.equal(0n);
      expect(active).to.equal(0n);
    });

    it("Should accurately track issued, revoked, and active counts", async function () {
      const { contract } = await deployHarnessFixture();

      await contract.simulateIssueForTest("CERT-2026-001", HASH_1, "");
      await contract.simulateIssueForTest("CERT-2026-002", HASH_2, "");
      await contract.simulateIssueForTest("CERT-2026-003", HASH_3, "");

      let stats = await contract.getStats();
      expect(stats.issued).to.equal(3n);
      expect(stats.revoked).to.equal(0n);
      expect(stats.active).to.equal(3n);

      await contract.simulateRevokeForTest("CERT-2026-002", 1);

      stats = await contract.getStats();
      expect(stats.issued).to.equal(3n);
      expect(stats.revoked).to.equal(1n);
      expect(stats.active).to.equal(2n);

      await contract.simulateRevokeForTest("CERT-2026-001", 2);
      await contract.simulateRevokeForTest("CERT-2026-003", 4);

      stats = await contract.getStats();
      expect(stats.issued).to.equal(3n);
      expect(stats.revoked).to.equal(3n);
      expect(stats.active).to.equal(0n);
    });
  });

  describe("CertificateIssued & CertificateRevoked events", function () {
    it("Should emit CertificateIssued with exact parameters", async function () {
      const { contract, issuer } = await deployHarnessFixture();
      const issuerContract = contract.connect(issuer) as typeof contract;

      const tx = await issuerContract.simulateIssueForTest("CERT-2026-001", HASH_1, "");
      const receipt = await tx.wait();
      expect(receipt).to.not.equal(null);

      const block = await ethers.provider.getBlock(receipt!.blockNumber);
      const expectedTimestamp = BigInt(block!.timestamp);

      await expect(tx)
        .to.emit(contract, "CertificateIssued")
        .withArgs(
          "CERT-2026-001",
          "CERT-2026-001",
          HASH_1,
          issuer.address,
          expectedTimestamp,
          ""
        );

      const logs = await contract.queryFilter(contract.filters.CertificateIssued());
      expect(logs).to.have.lengthOf(1);
      const issuedLog = logs[0];
      expect("args" in issuedLog).to.equal(true);
      if ("args" in issuedLog) {
        expect(issuedLog.args.certIdHash.hash).to.equal(
          ethers.keccak256(ethers.toUtf8Bytes("CERT-2026-001"))
        );
        expect(issuedLog.args.certId).to.equal("CERT-2026-001");
        expect(issuedLog.args.documentHash).to.equal(HASH_1);
        expect(issuedLog.args.issuer).to.equal(issuer.address);
        expect(issuedLog.args.issuedAt).to.equal(expectedTimestamp);
        expect(issuedLog.args.replacesCertId).to.equal("");
      }
    });

    it("Should emit CertificateIssued with replacesCertId on reissuance", async function () {
      const { contract, deployer } = await deployHarnessFixture();

      const tx = await contract.simulateIssueForTest(
        "CERT-2026-001-R1",
        HASH_2,
        "CERT-2026-001"
      );
      const receipt = await tx.wait();
      const block = await ethers.provider.getBlock(receipt!.blockNumber);
      const expectedTimestamp = BigInt(block!.timestamp);

      await expect(tx)
        .to.emit(contract, "CertificateIssued")
        .withArgs(
          "CERT-2026-001-R1",
          "CERT-2026-001-R1",
          HASH_2,
          deployer.address,
          expectedTimestamp,
          "CERT-2026-001"
        );
    });

    it("Should emit CertificateRevoked with exact parameters", async function () {
      const { contract, deployer } = await deployHarnessFixture();

      const tx = await contract.simulateRevokeForTest("CERT-2026-001", 2);
      const receipt = await tx.wait();
      expect(receipt).to.not.equal(null);

      const block = await ethers.provider.getBlock(receipt!.blockNumber);
      const expectedTimestamp = BigInt(block!.timestamp);

      await expect(tx)
        .to.emit(contract, "CertificateRevoked")
        .withArgs(
          "CERT-2026-001",
          "CERT-2026-001",
          2n,
          deployer.address,
          expectedTimestamp
        );

      const logs = await contract.queryFilter(contract.filters.CertificateRevoked());
      expect(logs).to.have.lengthOf(1);
      const revokedLog = logs[0];
      expect("args" in revokedLog).to.equal(true);
      if ("args" in revokedLog) {
        expect(revokedLog.args.certIdHash.hash).to.equal(
          ethers.keccak256(ethers.toUtf8Bytes("CERT-2026-001"))
        );
        expect(revokedLog.args.certId).to.equal("CERT-2026-001");
        expect(revokedLog.args.reasonCode).to.equal(2n);
        expect(revokedLog.args.revokedBy).to.equal(deployer.address);
        expect(revokedLog.args.revokedAt).to.equal(expectedTimestamp);
      }
    });
  });
});
