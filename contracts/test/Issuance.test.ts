import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.getOrCreate();

function makeDocHash(seed: string): string {
  return ethers.sha256(ethers.toUtf8Bytes(seed));
}

describe("EducationCertificate — Single & Batch Issuance (Module 1)", function () {
  async function deployFixture() {
    const [deployer, issuer, stranger] = await ethers.getSigners();
    const Factory = await ethers.getContractFactory("EducationCertificate");
    const contract = await Factory.deploy();
    await contract.waitForDeployment();

    const issuerRole = await contract.ISSUER_ROLE();
    await contract.grantRole(issuerRole, issuer.address);

    return { contract, deployer, issuer, stranger, issuerRole };
  }

  describe("issueCertificate()", function () {
    it("Should allow an authorized issuer to issue a valid certificate and emit CertificateIssued", async function () {
      const { contract, issuer } = await deployFixture();
      const certId = "CERT-2026-001";
      const docHash = makeDocHash("student-001-pdf");

      const issuerContract = contract.connect(issuer) as typeof contract;
      const tx = await issuerContract.issueCertificate(certId, docHash, "");
      const receipt = await tx.wait();
      expect(receipt).to.not.equal(null);

      const block = await ethers.provider.getBlock(receipt!.blockNumber);
      const expectedTimestamp = BigInt(block!.timestamp);

      await expect(tx)
        .to.emit(contract, "CertificateIssued")
        .withArgs(certId, certId, docHash, issuer.address, expectedTimestamp, "");

      const record = await contract.getCertificate(certId);
      expect(record.exists).to.equal(true);
      expect(record.certId).to.equal(certId);
      expect(record.documentHash).to.equal(docHash);
      expect(record.issuer).to.equal(issuer.address);
      expect(record.issuedAt).to.equal(expectedTimestamp);
      expect(record.isRevoked).to.equal(false);
      expect(record.revokeReasonCode).to.equal(0n);
      expect(record.replacesCertId).to.equal("");

      expect(await contract.totalIssued()).to.equal(1n);
      const [issued, revoked, active] = await contract.getStats();
      expect(issued).to.equal(1n);
      expect(revoked).to.equal(0n);
      expect(active).to.equal(1n);

      expect(await contract.verifyCertificate(certId, docHash)).to.equal(1n);
    });

    it("Should revert when called by an account without ISSUER_ROLE", async function () {
      const { contract, stranger, issuerRole } = await deployFixture();
      const docHash = makeDocHash("unauth-pdf");

      await expect(
        (contract.connect(stranger) as typeof contract).issueCertificate(
          "CERT-UNAUTH",
          docHash,
          ""
        )
      )
        .to.be.revertedWithCustomError(contract, "AccessControlUnauthorizedAccount")
        .withArgs(stranger.address, issuerRole);
    });

    it("Should revert when certId is empty", async function () {
      const { contract } = await deployFixture();
      const docHash = makeDocHash("empty-id-pdf");

      await expect(
        contract.issueCertificate("", docHash, "")
      ).to.be.revertedWith("Certificate ID cannot be empty");
    });

    it("Should revert when documentHash is bytes32(0)", async function () {
      const { contract } = await deployFixture();

      await expect(
        contract.issueCertificate("CERT-ZERO-HASH", ethers.ZeroHash, "")
      ).to.be.revertedWith("Document hash cannot be empty");
    });

    it("Should revert when issuing a duplicate certId", async function () {
      const { contract } = await deployFixture();
      const hash1 = makeDocHash("dup-id-1");
      const hash2 = makeDocHash("dup-id-2");

      await contract.issueCertificate("CERT-DUP", hash1, "");

      await expect(
        contract.issueCertificate("CERT-DUP", hash2, "")
      ).to.be.revertedWith("Certificate already exists");
      expect(await contract.totalIssued()).to.equal(1n);
    });

    it("Should revert when reusing an existing documentHash", async function () {
      const { contract } = await deployFixture();
      const sharedHash = makeDocHash("shared-pdf-bytes");

      await contract.issueCertificate("CERT-HASH-1", sharedHash, "");

      await expect(
        contract.issueCertificate("CERT-HASH-2", sharedHash, "")
      ).to.be.revertedWith("Document hash already used");
      expect(await contract.totalIssued()).to.equal(1n);
    });

    it("Should validate replacesCertId and allow reissuance only for revoked certificates", async function () {
      const { contract, deployer } = await deployFixture();
      const originalHash = makeDocHash("original-pdf");
      const reissuedHash = makeDocHash("reissued-pdf");

      await expect(
        contract.issueCertificate("CERT-R1", reissuedHash, "CERT-MISSING")
      ).to.be.revertedWith("Replaced certificate not found");

      await contract.issueCertificate("CERT-ORIG", originalHash, "");

      await expect(
        contract.issueCertificate("CERT-R1", reissuedHash, "CERT-ORIG")
      ).to.be.revertedWith("Replaced certificate not revoked");

      await contract.revokeCertificate("CERT-ORIG", 1);

      const tx = await contract.issueCertificate("CERT-R1", reissuedHash, "CERT-ORIG");
      const receipt = await tx.wait();
      const block = await ethers.provider.getBlock(receipt!.blockNumber);

      await expect(tx)
        .to.emit(contract, "CertificateIssued")
        .withArgs(
          "CERT-R1",
          "CERT-R1",
          reissuedHash,
          deployer.address,
          BigInt(block!.timestamp),
          "CERT-ORIG"
        );

      const record = await contract.getCertificate("CERT-R1");
      expect(record.exists).to.equal(true);
      expect(record.replacesCertId).to.equal("CERT-ORIG");
      expect(await contract.totalIssued()).to.equal(2n);
    });
  });

  describe("batchIssueCertificates()", function () {
    it("Should batch-issue multiple certificates from CSV in a single transaction", async function () {
      const { contract, issuer } = await deployFixture();
      const certIds = [
        "CERT-CSV-001",
        "CERT-CSV-002",
        "CERT-CSV-003",
        "CERT-CSV-004",
        "CERT-CSV-005",
      ];
      const docHashes = certIds.map((id) => makeDocHash(`csv-${id}`));

      const tx = await (contract.connect(issuer) as typeof contract).batchIssueCertificates(
        certIds,
        docHashes
      );
      const receipt = await tx.wait();
      expect(receipt).to.not.equal(null);

      const block = await ethers.provider.getBlock(receipt!.blockNumber);
      const expectedTimestamp = BigInt(block!.timestamp);

      for (let i = 0; i < certIds.length; i++) {
        await expect(tx)
          .to.emit(contract, "CertificateIssued")
          .withArgs(
            certIds[i],
            certIds[i],
            docHashes[i],
            issuer.address,
            expectedTimestamp,
            ""
          );

        const record = await contract.getCertificate(certIds[i]);
        expect(record.exists).to.equal(true);
        expect(record.documentHash).to.equal(docHashes[i]);
        expect(record.issuer).to.equal(issuer.address);
        expect(record.issuedAt).to.equal(expectedTimestamp);
      }

      expect(await contract.totalIssued()).to.equal(5n);
      const [issued, revoked, active] = await contract.getStats();
      expect(issued).to.equal(5n);
      expect(revoked).to.equal(0n);
      expect(active).to.equal(5n);
    });

    it("Should revert batch issuance when called by unauthorized account", async function () {
      const { contract, stranger, issuerRole } = await deployFixture();

      await expect(
        (contract.connect(stranger) as typeof contract).batchIssueCertificates(
          ["CERT-B1"],
          [makeDocHash("b1")]
        )
      )
        .to.be.revertedWithCustomError(contract, "AccessControlUnauthorizedAccount")
        .withArgs(stranger.address, issuerRole);
    });

    it("Should revert on empty batch or array length mismatch", async function () {
      const { contract } = await deployFixture();

      await expect(
        contract.batchIssueCertificates([], [])
      ).to.be.revertedWith("Batch cannot be empty");

      await expect(
        contract.batchIssueCertificates(["CERT-1", "CERT-2"], [makeDocHash("1")])
      ).to.be.revertedWith("Array length mismatch");
    });

    it("Should revert when batch exceeds MAX_BATCH_SIZE (100)", async function () {
      const { contract } = await deployFixture();
      const certIds = Array.from({ length: 101 }, (_, i) => `CERT-OVER-${i + 1}`);
      const docHashes = certIds.map((id) => makeDocHash(id));

      await expect(
        contract.batchIssueCertificates(certIds, docHashes)
      ).to.be.revertedWith("Batch exceeds maximum size");
      expect(await contract.totalIssued()).to.equal(0n);
    });

    it("Should revert atomically on duplicate certId or duplicate documentHash inside batch", async function () {
      const { contract } = await deployFixture();

      // Duplicate certId within the same batch
      await expect(
        contract.batchIssueCertificates(
          ["CERT-A", "CERT-A"],
          [makeDocHash("a1"), makeDocHash("a2")]
        )
      ).to.be.revertedWith("Certificate already exists");
      expect(await contract.totalIssued()).to.equal(0n);

      // Duplicate documentHash within the same batch
      const sharedHash = makeDocHash("shared-in-batch");
      await expect(
        contract.batchIssueCertificates(
          ["CERT-B1", "CERT-B2"],
          [sharedHash, sharedHash]
        )
      ).to.be.revertedWith("Document hash already used");
      expect(await contract.totalIssued()).to.equal(0n);

      // Duplicate against an already issued certificate
      await contract.issueCertificate("CERT-EXIST", makeDocHash("exist"), "");
      await expect(
        contract.batchIssueCertificates(
          ["CERT-NEW", "CERT-EXIST"],
          [makeDocHash("new-1"), makeDocHash("new-2")]
        )
      ).to.be.revertedWith("Certificate already exists");
      expect(await contract.totalIssued()).to.equal(1n);
      expect((await contract.getCertificate("CERT-NEW")).exists).to.equal(false);
    });

    it("Should revert atomically when any item in batch has empty certId or zero hash", async function () {
      const { contract } = await deployFixture();

      await expect(
        contract.batchIssueCertificates(
          ["CERT-OK", ""],
          [makeDocHash("ok-1"), makeDocHash("empty-id")]
        )
      ).to.be.revertedWith("Certificate ID cannot be empty");

      await expect(
        contract.batchIssueCertificates(
          ["CERT-OK", "CERT-ZERO"],
          [makeDocHash("ok-2"), ethers.ZeroHash]
        )
      ).to.be.revertedWith("Document hash cannot be empty");

      expect(await contract.totalIssued()).to.equal(0n);
    });
  });

  describe("Gas Benchmark: Single vs Batch Issuance", function () {
    it("Should compare gasUsed for 1 single issuance vs batch of 5 and 10 certificates", async function () {
      const Factory = await ethers.getContractFactory("EducationCertificate");

      // 1) Single issuance (1 cert)
      const cSingle1 = await Factory.deploy();
      await cSingle1.waitForDeployment();
      const r1 = await (
        await cSingle1.issueCertificate("CERT-GAS-S1", makeDocHash("gas-s1"), "")
      ).wait();
      const single1Gas = r1!.gasUsed;

      // 2) 5 separate single issuances vs batch of 5
      const cSingle5 = await Factory.deploy();
      await cSingle5.waitForDeployment();
      let single5TotalGas = 0n;
      for (let i = 0; i < 5; i++) {
        const receipt = await (
          await cSingle5.issueCertificate(
            `CERT-GAS-5S-${i}`,
            makeDocHash(`gas-5s-${i}`),
            ""
          )
        ).wait();
        single5TotalGas += receipt!.gasUsed;
      }

      const cBatch5 = await Factory.deploy();
      await cBatch5.waitForDeployment();
      const batch5Ids = Array.from({ length: 5 }, (_, i) => `CERT-GAS-5B-${i}`);
      const batch5Hashes = batch5Ids.map((id) => makeDocHash(id));
      const rBatch5 = await (
        await cBatch5.batchIssueCertificates(batch5Ids, batch5Hashes)
      ).wait();
      const batch5Gas = rBatch5!.gasUsed;

      // 3) 10 separate single issuances vs batch of 10
      const cSingle10 = await Factory.deploy();
      await cSingle10.waitForDeployment();
      let single10TotalGas = 0n;
      for (let i = 0; i < 10; i++) {
        const receipt = await (
          await cSingle10.issueCertificate(
            `CERT-GAS-10S-${i}`,
            makeDocHash(`gas-10s-${i}`),
            ""
          )
        ).wait();
        single10TotalGas += receipt!.gasUsed;
      }

      const cBatch10 = await Factory.deploy();
      await cBatch10.waitForDeployment();
      const batch10Ids = Array.from({ length: 10 }, (_, i) => `CERT-GAS-10B-${i}`);
      const batch10Hashes = batch10Ids.map((id) => makeDocHash(id));
      const rBatch10 = await (
        await cBatch10.batchIssueCertificates(batch10Ids, batch10Hashes)
      ).wait();
      const batch10Gas = rBatch10!.gasUsed;

      const saved5Pct = Number(((single5TotalGas - batch5Gas) * 10000n) / single5TotalGas) / 100;
      const saved10Pct =
        Number(((single10TotalGas - batch10Gas) * 10000n) / single10TotalGas) / 100;

      console.log("\n=== Issuance Gas Benchmark ===");
      console.table([
        {
          Scenario: "Single issue (1 cert)",
          TotalGas: single1Gas.toString(),
          GasPerCert: single1Gas.toString(),
          SavingsVsSingle: "baseline",
        },
        {
          Scenario: "5x Single issue (5 txs)",
          TotalGas: single5TotalGas.toString(),
          GasPerCert: (single5TotalGas / 5n).toString(),
          SavingsVsSingle: "0.00%",
        },
        {
          Scenario: "Batch issue (5 certs, 1 tx)",
          TotalGas: batch5Gas.toString(),
          GasPerCert: (batch5Gas / 5n).toString(),
          SavingsVsSingle: `${saved5Pct.toFixed(2)}%`,
        },
        {
          Scenario: "10x Single issue (10 txs)",
          TotalGas: single10TotalGas.toString(),
          GasPerCert: (single10TotalGas / 10n).toString(),
          SavingsVsSingle: "0.00%",
        },
        {
          Scenario: "Batch issue (10 certs, 1 tx)",
          TotalGas: batch10Gas.toString(),
          GasPerCert: (batch10Gas / 10n).toString(),
          SavingsVsSingle: `${saved10Pct.toFixed(2)}%`,
        },
      ]);

      expect(batch5Gas).to.be.lessThan(single5TotalGas);
      expect(batch10Gas).to.be.lessThan(single10TotalGas);
    });
  });
});
