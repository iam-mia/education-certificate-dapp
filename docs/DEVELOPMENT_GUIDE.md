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

