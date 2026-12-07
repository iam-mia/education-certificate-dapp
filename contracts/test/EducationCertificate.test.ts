import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.getOrCreate();

describe("EducationCertificate (Setup Smoke Test)", function () {
  it("Should set the deployer as the initial admin", async function () {
    const [deployer] = await ethers.getSigners();
    const EducationCertificate = await ethers.getContractFactory("EducationCertificate");
    const contract = await EducationCertificate.deploy();
    await contract.waitForDeployment();

    expect(await contract.admin()).to.equal(deployer.address);
  });
});
