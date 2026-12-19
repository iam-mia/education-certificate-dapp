import { network } from "hardhat";

const { ethers } = await network.getOrCreate();

function makeDocHash(seed: string): string {
  return ethers.sha256(ethers.toUtf8Bytes(seed));
}

async function main() {
  const Factory = await ethers.getContractFactory("EducationCertificate");

  // 1. Deployment & bytecode size
  const deployContract = await Factory.deploy();
  const deployTx = deployContract.deploymentTransaction();
  const deployReceipt = await deployTx!.wait();
  const deployGas = deployReceipt!.gasUsed;
  const deployedAddress = await deployContract.getAddress();
  const deployedCode = await ethers.provider.getCode(deployedAddress);
  const bytecodeBytes = (deployedCode.length - 2) / 2;
  const eip170Pct = ((bytecodeBytes / 24576) * 100).toFixed(2);

  // 2. Single issuance #1 (cold totalIssued 0 -> 1) and #2-#5 (warm totalIssued)
  const singleGasList: bigint[] = [];
  for (let i = 1; i <= 5; i++) {
    const tx = await deployContract.issueCertificate(
      `CERT-BENCH-S-${i}`,
      makeDocHash(`bench-single-${i}`),
      ""
    );
    const receipt = await tx.wait();
    singleGasList.push(receipt!.gasUsed);
  }
  const single1Gas = singleGasList[0];
  const singleWarmGas = singleGasList[1];
  const single5Total = singleGasList.reduce((acc, g) => acc + g, 0n);
  const single5Avg = single5Total / 5n;

  // 3. Batch issuance: 5, 10, 20 certificates (fresh contract per batch for fair cold->warm comparison)
  const runBatch = async (size: number) => {
    const c = await Factory.deploy();
    await c.waitForDeployment();
    const ids = Array.from({ length: size }, (_, idx) => `CERT-BENCH-B${size}-${idx + 1}`);
    const hashes = ids.map((id) => makeDocHash(id));
    const tx = await c.batchIssueCertificates(ids, hashes);
    const receipt = await tx.wait();
    const total = receipt!.gasUsed;
    const perCert = total / BigInt(size);
    const savingsPct =
      Number(((single5Avg - perCert) * 10000n) / single5Avg) / 100;
    return { total, perCert, savingsPct };
  };

  const batch5 = await runBatch(5);
  const batch10 = await runBatch(10);
  const batch20 = await runBatch(20);

  // 4. Revocation & Reissuance (with replacesCertId)
  const revokeReceipt = await (
    await deployContract.revokeCertificate("CERT-BENCH-S-1", 1)
  ).wait();
  const revokeGas = revokeReceipt!.gasUsed;

  const reissueReceipt = await (
    await deployContract.issueCertificate(
      "CERT-BENCH-S-1-R1",
      makeDocHash("bench-reissue-1"),
      "CERT-BENCH-S-1"
    )
  ).wait();
  const reissueGas = reissueReceipt!.gasUsed;

  console.log("\n=== EducationCertificate EVM Gas Benchmark ===");
  console.log(
    `Deployed Bytecode: ${bytecodeBytes} bytes (${eip170Pct}% of 24,576-byte EIP-170 limit)`
  );
  console.table([
    {
      Operation: "Deploy EducationCertificate",
      TotalGas: deployGas.toString(),
      GasPerCert: "—",
      SavingsVsSingleAvg: "—",
    },
    {
      Operation: "Single issue #1 (cold totalIssued)",
      TotalGas: single1Gas.toString(),
      GasPerCert: single1Gas.toString(),
      SavingsVsSingleAvg: "cold SSTORE",
    },
    {
      Operation: "Single issue #2-#5 (warm totalIssued)",
      TotalGas: singleWarmGas.toString(),
      GasPerCert: singleWarmGas.toString(),
      SavingsVsSingleAvg: "warm SSTORE",
    },
    {
      Operation: "Total 5 single issues (5 txs)",
      TotalGas: single5Total.toString(),
      GasPerCert: single5Avg.toString(),
      SavingsVsSingleAvg: "baseline (0.00%)",
    },
    {
      Operation: "Batch issue 5 (1 tx)",
      TotalGas: batch5.total.toString(),
      GasPerCert: batch5.perCert.toString(),
      SavingsVsSingleAvg: `${batch5.savingsPct.toFixed(2)}%`,
    },
    {
      Operation: "Batch issue 10 (1 tx)",
      TotalGas: batch10.total.toString(),
      GasPerCert: batch10.perCert.toString(),
      SavingsVsSingleAvg: `${batch10.savingsPct.toFixed(2)}%`,
    },
    {
      Operation: "Batch issue 20 (1 tx)",
      TotalGas: batch20.total.toString(),
      GasPerCert: batch20.perCert.toString(),
      SavingsVsSingleAvg: `${batch20.savingsPct.toFixed(2)}%`,
    },
    {
      Operation: "Revoke certificate (reasonCode=1)",
      TotalGas: revokeGas.toString(),
      GasPerCert: revokeGas.toString(),
      SavingsVsSingleAvg: "—",
    },
    {
      Operation: "Reissue certificate (with replacesCertId)",
      TotalGas: reissueGas.toString(),
      GasPerCert: reissueGas.toString(),
      SavingsVsSingleAvg: "—",
    },
  ]);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
