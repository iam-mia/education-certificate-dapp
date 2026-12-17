import { expect } from "chai";
import { network } from "hardhat";
import { anyValue } from "@nomicfoundation/hardhat-ethers-chai-matchers/withArgs";
import type { Contract, ContractTransactionResponse, Signer } from "ethers";

const { ethers } = await network.getOrCreate();

type HarnessContract = Contract & {
  DEFAULT_ADMIN_ROLE(): Promise<string>;
  ISSUER_ROLE(): Promise<string>;
  hasRole(role: string, account: string): Promise<boolean>;
  grantRole(role: string, account: string): Promise<ContractTransactionResponse>;
  revokeRole(role: string, account: string): Promise<ContractTransactionResponse>;
  seedCertificateForTest(
    certId: string,
    documentHash: string,
    issuer: string,
    issuedAt: number,
    isRevoked: boolean,
    revokeReasonCode: number,
    replacesCertId: string
  ): Promise<ContractTransactionResponse>;
  validateReplacesCertIdForTest(replacesCertId: string): Promise<ContractTransactionResponse>;
  revokeCertificate(certId: string, reasonCode: number): Promise<ContractTransactionResponse>;
  getCertificate(certId: string): Promise<{
    exists: boolean;
    certId: string;
    documentHash: string;
    issuer: string;
    issuedAt: bigint;
    isRevoked: boolean;
    revokeReasonCode: number;
    replacesCertId: string;
  }>;
  totalRevoked(): Promise<bigint>;
  connect(signerOrProvider: Signer): HarnessContract;
};

describe("EducationCertificate — Access Control and Revocation (Module 3)", function () {
  const DOCUMENT_HASH = ethers.keccak256(ethers.toUtf8Bytes("member-3-certificate"));

  async function deployFixture() {
    const [deployer, issuerA, issuerB, stranger] = await ethers.getSigners();
    const HarnessFactory = await ethers.getContractFactory("EducationCertificateHarness");
    const contract = (await HarnessFactory.deploy()) as HarnessContract;
    await contract.waitForDeployment();

    const defaultAdminRole = await contract.DEFAULT_ADMIN_ROLE();
    const issuerRole = await contract.ISSUER_ROLE();

    return {
      contract,
      deployer,
      issuerA,
      issuerB,
      stranger,
      defaultAdminRole,
      issuerRole,
    };
  }

  async function seedActiveCertificate(
    contract: Awaited<ReturnType<typeof deployFixture>>["contract"],
    certId: string,
    issuer: string
  ) {
    await contract.seedCertificateForTest(
      certId,
      DOCUMENT_HASH,
      issuer,
      1765780000,
      false,
      0,
      ""
    );
  }

  it("Should grant deployer DEFAULT_ADMIN_ROLE and ISSUER_ROLE", async function () {
    const { contract, deployer, defaultAdminRole, issuerRole } = await deployFixture();

    expect(await contract.hasRole(defaultAdminRole, deployer.address)).to.equal(true);
    expect(await contract.hasRole(issuerRole, deployer.address)).to.equal(true);
  });

  it("Should allow admin to grant and revoke ISSUER_ROLE", async function () {
    const { contract, issuerA, issuerRole } = await deployFixture();

    await contract.grantRole(issuerRole, issuerA.address);
    expect(await contract.hasRole(issuerRole, issuerA.address)).to.equal(true);

    await contract.revokeRole(issuerRole, issuerA.address);
    expect(await contract.hasRole(issuerRole, issuerA.address)).to.equal(false);
  });

  it("Should reject revocation by a stranger", async function () {
    const { contract, issuerA, stranger } = await deployFixture();
    await seedActiveCertificate(contract, "CERT-STRANGER", issuerA.address);

    await expect(
      (contract.connect(stranger) as HarnessContract).revokeCertificate("CERT-STRANGER", 1)
    ).to.be.revertedWith("Not authorized to revoke");
  });

  it("Should let issuer A revoke its certificate and emit the correct event", async function () {
    const { contract, issuerA, issuerRole } = await deployFixture();
    await contract.grantRole(issuerRole, issuerA.address);
    await seedActiveCertificate(contract, "CERT-A", issuerA.address);

    await expect((contract.connect(issuerA) as HarnessContract).revokeCertificate("CERT-A", 2))
      .to.emit(contract, "CertificateRevoked")
      .withArgs("CERT-A", "CERT-A", 2, issuerA.address, anyValue);

    const record = await contract.getCertificate("CERT-A");
    expect(record.exists).to.equal(true);
    expect(record.isRevoked).to.equal(true);
    expect(record.revokeReasonCode).to.equal(2);
    expect(await contract.totalRevoked()).to.equal(1n);
  });

  it("Should let admin revoke a certificate issued by issuer A", async function () {
    const { contract, issuerA } = await deployFixture();
    await seedActiveCertificate(contract, "CERT-ADMIN", issuerA.address);

    await contract.revokeCertificate("CERT-ADMIN", 3);

    const record = await contract.getCertificate("CERT-ADMIN");
    expect(record.isRevoked).to.equal(true);
    expect(record.revokeReasonCode).to.equal(3);
  });

  it("Should reject issuer B revoking issuer A's certificate", async function () {
    const { contract, issuerA, issuerB, issuerRole } = await deployFixture();
    await contract.grantRole(issuerRole, issuerB.address);
    await seedActiveCertificate(contract, "CERT-B-NOTALLOWED", issuerA.address);

    await expect(
      (contract.connect(issuerB) as HarnessContract).revokeCertificate("CERT-B-NOTALLOWED", 1)
    ).to.be.revertedWith("Not authorized to revoke");
  });

  it("Should prevent an issuer stripped of role from revoking its own certificate", async function () {
    const { contract, issuerA, issuerRole } = await deployFixture();
    await contract.grantRole(issuerRole, issuerA.address);
    await seedActiveCertificate(contract, "CERT-STRIPPED", issuerA.address);
    await contract.revokeRole(issuerRole, issuerA.address);

    await expect(
      (contract.connect(issuerA) as HarnessContract).revokeCertificate("CERT-STRIPPED", 4)
    ).to.be.revertedWith("Not authorized to revoke");

    const record = await contract.getCertificate("CERT-STRIPPED");
    expect(record.isRevoked).to.equal(false);
  });

  it("Should reject a second revocation and keep totalRevoked unchanged", async function () {
    const { contract, issuerA } = await deployFixture();
    await seedActiveCertificate(contract, "CERT-TWICE", issuerA.address);

    await contract.revokeCertificate("CERT-TWICE", 1);
    await expect(
      contract.revokeCertificate("CERT-TWICE", 2)
    ).to.be.revertedWith("Certificate already revoked");
    expect(await contract.totalRevoked()).to.equal(1n);
  });

  it("Should reject reasonCode 0 and 5", async function () {
    const { contract, issuerA } = await deployFixture();
    await seedActiveCertificate(contract, "CERT-R0", issuerA.address);
    await seedActiveCertificate(contract, "CERT-R5", issuerA.address);

    await expect(
      contract.revokeCertificate("CERT-R0", 0)
    ).to.be.revertedWith("Invalid reason code");
    await expect(
      contract.revokeCertificate("CERT-R5", 5)
    ).to.be.revertedWith("Invalid reason code");
  });

  it("Should reject revocation of a nonexistent certificate", async function () {
    const { contract } = await deployFixture();

    await expect(
      contract.revokeCertificate("CERT-UNKNOWN", 1)
    ).to.be.revertedWith("Certificate not found");
  });

  it("Should validate replacesCertId for empty, missing, active, and revoked certificates", async function () {
    const { contract, issuerA } = await deployFixture();

    await contract.validateReplacesCertIdForTest("");

    await expect(
      contract.validateReplacesCertIdForTest("CERT-MISSING")
    ).to.be.revertedWith("Replaced certificate not found");

    await seedActiveCertificate(contract, "CERT-OLD-ACTIVE", issuerA.address);
    await expect(
      contract.validateReplacesCertIdForTest("CERT-OLD-ACTIVE")
    ).to.be.revertedWith("Replaced certificate not revoked");

    await contract.seedCertificateForTest(
      "CERT-OLD-REVOKED",
      DOCUMENT_HASH,
      issuerA.address,
      1765780000,
      true,
      1,
      ""
    );
    await contract.validateReplacesCertIdForTest("CERT-OLD-REVOKED");
  });
});
