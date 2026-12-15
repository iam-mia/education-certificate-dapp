import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.getOrCreate();

describe("EducationCertificate (Setup Smoke Test)", function () {
  it("Should grant DEFAULT_ADMIN_ROLE and ISSUER_ROLE to the deployer", async function () {
    const [deployer] = await ethers.getSigners();
    const EducationCertificate = await ethers.getContractFactory("EducationCertificate");
    const contract = await EducationCertificate.deploy();
    await contract.waitForDeployment();

    const adminRole = await contract.DEFAULT_ADMIN_ROLE();
    const issuerRole = await contract.ISSUER_ROLE();

    expect(await contract.hasRole(adminRole, deployer.address)).to.equal(true);
    expect(await contract.hasRole(issuerRole, deployer.address)).to.equal(true);
  });
});
