# Development Guide

## 1. Required Software

Verified environment used for this project setup:
- **Node.js**: `v24.15.0` (Node.js LTS)
- **npm**: `11.12.1`
- **Git**: `2.46.2`
- **MetaMask**: Browser extension (for Web3 wallet interaction)

---

## 2. Installation

Clone the repository and install dependencies for both workspaces:

```bash
# 1. Install smart contract dependencies
cd contracts
npm install

# 2. Install frontend dependencies
cd ../frontend
npm install
```

> **Note on Hardhat 3**: This project uses Hardhat `3.24.0` with `"type": "module"` in `contracts/package.json` and `@nomicfoundation/hardhat-toolbox-mocha-ethers`.

---

## 3. Smart Contract Development (`contracts/`)

All contract commands run inside the `contracts/` directory:

### Compile Contracts
```bash
npx hardhat compile
```

### Run Tests
```bash
npx hardhat test
```

### Start Local Blockchain Node
Starts a local JSON-RPC node at `http://127.0.0.1:8545` (Chain ID `31337`) with pre-funded test accounts (no real funds needed):
```bash
npx hardhat node
```

### Deploy to Local Blockchain
With `npx hardhat node` running in another terminal:
```bash
npx hardhat ignition deploy ignition/modules/EducationCertificate.ts --network localhost
```

---

## 4. Frontend Development (`frontend/`)

All frontend commands run inside the `frontend/` directory:

### Start Development Server
```bash
npm run dev
```
Open the local URL printed by Vite (typically `http://localhost:5173`).

### Type-Check and Production Build
```bash
npm run build
```

### Lint
```bash
npm run lint
```

---

## 5. Configuring MetaMask (Later Integration Phase)

When the team is ready to connect the frontend to the local Hardhat network:

1. Start `npx hardhat node` inside `contracts/`.
2. In MetaMask, add a custom network:
   - **Network Name**: `Hardhat Localhost`
   - **RPC URL**: `http://127.0.0.1:8545`
   - **Chain ID**: `31337`
   - **Currency Symbol**: `ETH`
3. Import one of the test accounts printed by `npx hardhat node` (for local testing only — **never** use Hardhat test keys on mainnet or public testnets).
4. Copy `.env.example` values into `frontend/.env` and set `VITE_CONTRACT_ADDRESS` to the deployed address from Ignition.

---

## 6. Team Parallel Workflow (No Waiting, No Shared Keys)

- **During development**: All 4 members work **in parallel** on their own branches using **Hardhat Local (`npx hardhat node`, Chain ID `31337`)**. Nobody needs Sepolia ETH or external API keys to code or test.
- **At integration / Sepolia stage**: Only **1 member (Đăng)** deploys the merged `main` contract to **Sepolia Testnet** once.
- **What to share vs. NEVER share**:
  - **NEVER share or commit**: `contracts/.env`, `DEPLOYER_PRIVATE_KEY`, `SEPOLIA_RPC_URL` with personal API keys, or MetaMask seed phrases.
  - **Safe to share with the team**: The deployed **Contract Address** (`0x...`) and **Chain ID** (`11155111`).
  - If other members (e.g., Bách or Đài) want to test issuing/revoking on Sepolia, they send their **public** MetaMask wallet address (`0x...`) to Đăng (the deployer/admin), who calls `grantRole(ISSUER_ROLE, memberAddress)` on Sepolia.

---

## 7. Deploying to Sepolia Testnet (External Setup Guide)

Only needed when deploying the final tested contract to Sepolia:

1. **Create a dedicated test wallet in MetaMask**
   - Use a fresh MetaMask account strictly for testnet development (never use a wallet holding real funds).
   - Switch MetaMask to the **Sepolia** test network (enable *Show test networks* in MetaMask settings if hidden).

2. **Get free Sepolia test ETH (Faucet)**
   - Request free Sepolia ETH for your test wallet address from a public faucet (e.g., Google Cloud Web3 Faucet, Alchemy Sepolia Faucet, or Chainlink Faucet).

3. **Get a Sepolia RPC URL**
   - Create a free account on **Alchemy** or **Infura** (or use a public Sepolia RPC endpoint), create an Ethereum Sepolia app, and copy its HTTPS RPC URL.

4. **Create `contracts/.env` locally (never committed)**
   - Copy the contract variables from `.env.example` into `contracts/.env`:
     ```env
     SEPOLIA_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/YOUR_API_KEY
     DEPLOYER_PRIVATE_KEY=0xYOUR_TESTNET_ONLY_PRIVATE_KEY
     ```
   - Export your testnet account private key from MetaMask (*Account details -> Show private key*).

5. **Deploy via Hardhat Ignition**
   ```bash
   cd contracts
   npx hardhat ignition deploy ignition/modules/EducationCertificate.ts --network sepolia
   ```
   - Save the deployed contract address printed in the terminal (and verify it on [Sepolia Etherscan](https://sepolia.etherscan.io/)).

6. **Update `frontend/.env` locally**
   ```env
   VITE_CONTRACT_ADDRESS=0xYOUR_DEPLOYED_SEPOLIA_CONTRACT_ADDRESS
   VITE_CHAIN_ID=11155111
   ```
   - Restart `npm run dev` in `frontend/` and switch MetaMask to **Sepolia**.


