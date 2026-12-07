# Education Certificate Verification DApp

A decentralized application (DApp) for issuing, looking up, and verifying academic certificates on an Ethereum-compatible blockchain.

## Project Structure

```text
education-certificate-dapp/
├── contracts/          # Solidity smart contracts, Hardhat 3 config, Ignition & tests
├── frontend/           # React + Vite + TypeScript + Bootstrap 5 + Ethers.js UI
├── docs/               # Requirements, architecture, contract design, team tasks & dev guide
├── .env.example        # Environment variable template (never commit .env)
├── .gitignore
└── README.md
```

## Tech Stack

- **Smart Contracts**: Solidity `0.8.28`, Hardhat `3.24.0`, OpenZeppelin Contracts `5.6.1`
- **Frontend**: React `19`, Vite `8`, TypeScript, Bootstrap `5`, Ethers.js `6`, React Router
- **Wallet & Network**: MetaMask, Hardhat Local Network (and Sepolia testnet later)

## Quick Start

### 1. Smart Contracts (`contracts/`)
```bash
cd contracts
npm install
npx hardhat compile
npx hardhat test
```

### 2. Frontend (`frontend/`)
```bash
cd frontend
npm install
npm run dev
```

## Documentation

- [Requirements](docs/REQUIREMENTS.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Smart Contract Design](docs/SMART_CONTRACT_DESIGN.md)
- [Team Tasks](docs/TEAM_TASKS.md)
- [Development Guide](docs/DEVELOPMENT_GUIDE.md)

