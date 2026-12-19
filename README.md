# Education Certificate Verification DApp (EduCert DApp)

A Zero-Backend Web3 decentralized application (DApp) for issuing, batch-issuing, revoking, reissuing, and performing 2-layer verification of academic certificates on an Ethereum-compatible blockchain.

## Project Structure

```text
education-certificate-dapp/
├── contracts/          # Solidity smart contracts, Hardhat 3 config, Ignition, scripts & tests
├── frontend/           # React + Vite + TypeScript + Bootstrap 5 + Ethers.js v6 UI
├── docs/               # Requirements, architecture, contract design, team tasks & dev guide
├── .env.example        # Environment variable template (never commit .env)
├── .gitignore
└── README.md
```

## Tech Stack

- **Smart Contracts**: Solidity `0.8.28` (optimizer 200 runs), Hardhat `3.24.0`, Hardhat Ignition, OpenZeppelin Contracts `5.6.1`
- **Frontend**: React `19`, Vite `8`, TypeScript, Bootstrap `5`, Ethers.js `6`, React Router, `pdf-lib`, `qrcode`, Web Crypto API (SHA-256)
- **Wallet & Network**: MetaMask (EIP-1193), Hardhat Local Network (`31337`), Sepolia Testnet (`11155111`)

## Quick Start (Local End-to-End Run)

### 1. Install dependencies
```bash
cd contracts && npm install
cd ../frontend && npm install
```

### 2. Run Hardhat tests & Gas benchmark
```bash
cd contracts
npx hardhat compile
npx hardhat test
npm run benchmark:gas
```

### 3. Run Local Blockchain + Seed Demo Data
Open **Terminal 1** (keep running):
```bash
cd contracts
npx hardhat node
```

Open **Terminal 2** to deploy `EducationCertificate` and seed 8 demo certificates (7 active, 1 revoked, 1 reissued + valid/tampered sample PDFs in `contracts/demo-pdfs/`):
```bash
cd contracts
npm run seed:local
```
*(Or deploy an empty contract via Ignition: `npm run deploy:local`)*

### 4. Configure `frontend/.env` & Start Web App
Create `frontend/.env` using the contract address printed in Terminal 2 (default first local address is `0x5FbDB2315678afecb367f032d93F642f64180aa3`):
```env
VITE_CONTRACT_ADDRESS=0x5FbDB2315678afecb367f032d93F642f64180aa3
VITE_CHAIN_ID=31337
VITE_RPC_URL=http://127.0.0.1:8545
VITE_START_BLOCK=0
```

Open **Terminal 3**:
```bash
cd frontend
npm run dev
```
Open `http://localhost:5173`. Public verification (`/verify`) and on-chain dashboard (`/`) work with **0 gas and no MetaMask**. For `/admin`, connect MetaMask to **Hardhat Localhost** (`http://127.0.0.1:8545`, Chain ID `31337`) using a test account from Terminal 1.

## Sepolia Testnet Deployment

See [docs/DEVELOPMENT_GUIDE.md](docs/DEVELOPMENT_GUIDE.md) (Section 7) for creating `contracts/.env` and running:
```bash
cd contracts
npm run deploy:sepolia
```

## Documentation

- [Requirements](docs/REQUIREMENTS.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Smart Contract Design](docs/SMART_CONTRACT_DESIGN.md)
- [Team Tasks](docs/TEAM_TASKS.md)
- [Development Guide](docs/DEVELOPMENT_GUIDE.md)
