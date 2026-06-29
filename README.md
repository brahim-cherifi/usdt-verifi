# USDT TRC20 Donation Splitter

A web-based donation system that accepts 1 USDT (TRC20) and distributes 0.1 USDT to each of 10 charities via a TRON smart contract.

## How It Works

1. **User visits the page** → sees a QR code
2. **Scans QR with Trust Wallet** → opens the DApp in Trust Wallet's browser, connecting their wallet
3. **Approves 1 USDT** → grants the smart contract permission to spend 1 USDT
4. **Donates** → the contract pulls 1 USDT and sends 0.1 USDT to each of 10 charity wallets

## Setup & Deployment

### 1. Deploy the Smart Contract

You need to deploy `contracts/DonationSplitter.sol` to the TRON mainnet (or Nile testnet for testing).

**Using TronIDE (recommended):**
- Go to https://www.tronide.io/
- Create a new file, paste the contract code
- Compile with Solidity 0.8.x
- Deploy to mainnet/testnet
- Copy the deployed contract address

**Update charity addresses** in the contract before deploying (lines 26-35).

### 2. Configure the Frontend

In `app.js`, update the `CONFIG` object:

```javascript
const CONFIG = {
    CONTRACT_ADDRESS: "Txxxxxxxxxx...",  // Your deployed contract address
    WALLETCONNECT_PROJECT_ID: "xxx...",  // Get from https://cloud.walletconnect.com
    // ...
};
```

### 3. Host the Frontend

Host `index.html` and `app.js` on any web server (Netlify, Vercel, GitHub Pages, etc.) with HTTPS.

**Important:** Trust Wallet DApp browser requires HTTPS.

### 4. Get a WalletConnect Project ID (Optional - for advanced pairing)

If you want full WalletConnect v2 support instead of the deep-link approach:
- Register at https://cloud.walletconnect.com
- Create a project and copy the Project ID

## File Structure

```
tron-verif/
├── index.html                      # Frontend UI
├── app.js                          # Frontend logic (wallet connect, approve, donate)
├── contracts/
│   └── DonationSplitter.sol        # TRON smart contract
└── README.md
```

## Smart Contract Details

- **Network:** TRON Mainnet
- **USDT Contract:** `TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t`
- **Donation Amount:** 1 USDT (1,000,000 sun)
- **Distribution:** 0.1 USDT × 10 charities

## Security Notes

- The contract uses `transferFrom` which requires explicit user approval
- Only the owner can update charity addresses
- Emergency withdrawal function exists for stuck tokens
- No private keys are ever exposed in the frontend

## Testing on Nile Testnet

1. Change USDT address to the Nile testnet USDT: `TXYZopYRdj2D9XRtbG411XZZ3kM5VkAeBf`
2. Get test TRX from https://nileex.io/join/getJoinPage
3. Deploy contract to Nile
4. Update `TRON_FULL_NODE` to `https://nile.trongrid.io`
