import "dotenv/config";
import { defineConfig } from "hardhat/config";
import hardhatToolboxMochaEthersPlugin from "@nomicfoundation/hardhat-toolbox-mocha-ethers";

const sepoliaRpcUrl = process.env.SEPOLIA_RPC_URL?.trim();
const rawDeployerPrivateKey = process.env.DEPLOYER_PRIVATE_KEY?.trim();
const normalizedPrivateKey = rawDeployerPrivateKey
  ? rawDeployerPrivateKey.startsWith("0x")
    ? rawDeployerPrivateKey
    : `0x${rawDeployerPrivateKey}`
  : undefined;

export default defineConfig({
  plugins: [hardhatToolboxMochaEthersPlugin],
  solidity: {
    version: "0.8.28",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,
      },
    },
  },
  networks: {
    hardhatMainnet: {
      type: "edr-simulated",
      chainType: "l1",
    },
    localhost: {
      type: "http",
      url: "http://127.0.0.1:8545",
    },
    ...(sepoliaRpcUrl && normalizedPrivateKey
      ? {
          sepolia: {
            type: "http" as const,
            chainType: "l1" as const,
            url: sepoliaRpcUrl,
            accounts: [normalizedPrivateKey],
          },
        }
      : {}),
  },
});

