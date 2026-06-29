// ============================================================
// CONFIGURATION - UPDATE THESE VALUES BEFORE DEPLOYING
// ============================================================

const CONFIG = {
    // Your deployed DonationSplitter contract address (Base58 format)
    CONTRACT_ADDRESS: "TXxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx", // TODO: Replace with your deployed contract address

    // USDT TRC20 contract address on TRON mainnet
    USDT_ADDRESS: "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t",

    // Amount in sun (1 USDT = 1,000,000 sun for 6 decimal token)
    DONATION_AMOUNT: 1000000,

    // WalletConnect Project ID - Get yours at https://cloud.walletconnect.com
    WALLETCONNECT_PROJECT_ID: "YOUR_WALLETCONNECT_PROJECT_ID", // TODO: Replace with your WalletConnect project ID

    // TronGrid API Key - Get free key at https://www.trongrid.io/dashboard
    TRONGRID_API_KEY: "YOUR_TRONGRID_API_KEY", // TODO: Replace with your TronGrid API key

    // TRON network
    TRON_FULL_NODE: "https://api.trongrid.io",
    TRON_CHAIN_ID: "0x2b6653dc",
};

// ============================================================
// ABI DEFINITIONS
// ============================================================

// USDT TRC20 approve function ABI
const USDT_APPROVE_ABI = {
    "inputs": [
        { "name": "spender", "type": "address" },
        { "name": "value", "type": "uint256" }
    ],
    "name": "approve",
    "outputs": [{ "name": "", "type": "bool" }],
    "type": "function"
};

// DonationSplitter donate function ABI
const DONATE_ABI = {
    "inputs": [],
    "name": "donate",
    "outputs": [],
    "type": "function"
};

// ============================================================
// STATE
// ============================================================

let tronWeb = null;
let userAddress = null;

// ============================================================
// DOM ELEMENTS
// ============================================================

const stepConnect = document.getElementById("step-connect");
const stepApprove = document.getElementById("step-approve");
const stepDonate = document.getElementById("step-donate");
const stepSuccess = document.getElementById("step-success");
const walletAddressEl = document.getElementById("wallet-address");
const errorBox = document.getElementById("error-box");
const errorMsg = document.getElementById("error-msg");
const txHashEl = document.getElementById("tx-hash");

const btnConnectMobile = document.getElementById("btn-connect-mobile");
const btnApprove = document.getElementById("btn-approve");
const btnDonate = document.getElementById("btn-donate");
const btnReset = document.getElementById("btn-reset");

const approveLoading = document.getElementById("approve-loading");
const donateLoading = document.getElementById("donate-loading");

const step1Indicator = document.getElementById("step1-indicator");
const step2Indicator = document.getElementById("step2-indicator");
const step3Indicator = document.getElementById("step3-indicator");

// ============================================================
// QR CODE GENERATION
// ============================================================

function generateQRCode() {
    // WalletConnect URI - This creates a deep link for Trust Wallet
    // In production, you'd use WalletConnect SDK to generate a real pairing URI
    const connectURI = buildWalletConnectURI();

    const qrcodeContainer = document.getElementById("qrcode");
    qrcodeContainer.innerHTML = "";

    new QRCode(qrcodeContainer, {
        text: connectURI,
        width: 220,
        height: 220,
        colorDark: "#000000",
        colorLight: "#ffffff",
        correctLevel: QRCode.CorrectLevel.M,
    });
}

function buildWalletConnectURI() {
    // Deep link for Trust Wallet to open DApp browser with this page
    // In production, integrate WalletConnect v2 SDK for proper pairing
    const dappUrl = encodeURIComponent(window.location.href);
    return `https://link.trustwallet.com/open_url?coin_id=195&url=${dappUrl}`;
}

// ============================================================
// WALLET CONNECTION
// ============================================================

async function checkWalletConnection() {
    // Check if TronWeb is injected (user opened page in Trust Wallet DApp browser)
    if (window.tronWeb && window.tronWeb.ready) {
        tronWeb = window.tronWeb;
        // Set TronGrid API key to avoid 401 errors
        tronWeb.setHeader({ "TRON-PRO-API-KEY": CONFIG.TRONGRID_API_KEY });
        userAddress = tronWeb.defaultAddress.base58;
        showStep("approve");
        return true;
    }

    // Check if TronLink or similar extension is available
    if (window.tronLink) {
        try {
            const res = await window.tronLink.request({ method: "tron_requestAccounts" });
            if (res.code === 200) {
                tronWeb = window.tronWeb;
                // Set TronGrid API key to avoid 401 errors
                tronWeb.setHeader({ "TRON-PRO-API-KEY": CONFIG.TRONGRID_API_KEY });
                userAddress = tronWeb.defaultAddress.base58;
                showStep("approve");
                return true;
            }
        } catch (e) {
            console.log("TronLink connection failed:", e);
        }
    }

    return false;
}

// Poll for wallet connection (when user scans QR and opens in DApp browser)
let connectionPoll = null;
function startConnectionPolling() {
    connectionPoll = setInterval(async () => {
        const connected = await checkWalletConnection();
        if (connected) {
            clearInterval(connectionPoll);
        }
    }, 1500);
}

// ============================================================
// APPROVE USDT
// ============================================================

async function approveUSDT() {
    hideError();

    // Validate contract address is configured
    if (!CONFIG.CONTRACT_ADDRESS || CONFIG.CONTRACT_ADDRESS.startsWith("TXxxxx")) {
        showError("Contract not deployed yet. Update CONFIG.CONTRACT_ADDRESS in app.js with your deployed contract address.");
        return;
    }

    btnApprove.disabled = true;
    approveLoading.classList.remove("hidden");

    try {
        const contract = await tronWeb.contract().at(CONFIG.USDT_ADDRESS);

        const tx = await contract.approve(
            CONFIG.CONTRACT_ADDRESS,
            CONFIG.DONATION_AMOUNT
        ).send({
            feeLimit: 100000000,
            callValue: 0,
            shouldPollResponse: true,
        });

        console.log("Approve TX:", tx);
        showStep("donate");
    } catch (err) {
        console.error("Approve error:", err);
        showError("Approval failed: " + (err.message || err));
    } finally {
        btnApprove.disabled = false;
        approveLoading.classList.add("hidden");
    }
}

// ============================================================
// DONATE
// ============================================================

async function executeDonation() {
    hideError();
    btnDonate.disabled = true;
    donateLoading.classList.remove("hidden");

    try {
        const contract = await tronWeb.contract().at(CONFIG.CONTRACT_ADDRESS);

        const tx = await contract.donate().send({
            feeLimit: 300000000,
            callValue: 0,
            shouldPollResponse: true,
        });

        console.log("Donate TX:", tx);

        // Show success
        const txId = typeof tx === "string" ? tx : tx.txid || tx;
        txHashEl.textContent = txId;
        txHashEl.href = `https://tronscan.org/#/transaction/${txId}`;

        showStep("success");
    } catch (err) {
        console.error("Donate error:", err);
        showError("Donation failed: " + (err.message || err));
    } finally {
        btnDonate.disabled = false;
        donateLoading.classList.add("hidden");
    }
}

// ============================================================
// UI HELPERS
// ============================================================

function showStep(step) {
    stepConnect.classList.add("hidden");
    stepApprove.classList.add("hidden");
    stepDonate.classList.add("hidden");
    stepSuccess.classList.add("hidden");
    hideError();

    // Reset indicators
    resetIndicators();

    switch (step) {
        case "connect":
            stepConnect.classList.remove("hidden");
            activateIndicator(step1Indicator);
            break;
        case "approve":
            stepApprove.classList.remove("hidden");
            walletAddressEl.textContent = shortenAddress(userAddress);
            completeIndicator(step1Indicator);
            activateIndicator(step2Indicator);
            break;
        case "donate":
            stepDonate.classList.remove("hidden");
            completeIndicator(step1Indicator);
            completeIndicator(step2Indicator);
            activateIndicator(step3Indicator);
            break;
        case "success":
            stepSuccess.classList.remove("hidden");
            completeIndicator(step1Indicator);
            completeIndicator(step2Indicator);
            completeIndicator(step3Indicator);
            break;
    }
}

function resetIndicators() {
    [step1Indicator, step2Indicator, step3Indicator].forEach(el => {
        const circle = el.querySelector("div");
        circle.className = "w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center text-gray-400 text-sm font-bold";
    });
}

function activateIndicator(el) {
    const circle = el.querySelector("div");
    circle.className = "w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white text-sm font-bold";
}

function completeIndicator(el) {
    const circle = el.querySelector("div");
    circle.className = "w-8 h-8 rounded-full bg-green-500 flex items-center justify-center text-white text-sm font-bold";
    circle.innerHTML = `<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7"></path></svg>`;
}

function shortenAddress(addr) {
    if (!addr) return "";
    return addr.substring(0, 6) + "..." + addr.substring(addr.length - 4);
}

function showError(msg) {
    errorBox.classList.remove("hidden");
    errorMsg.textContent = msg;
}

function hideError() {
    errorBox.classList.add("hidden");
    errorMsg.textContent = "";
}

// ============================================================
// EVENT LISTENERS
// ============================================================

btnConnectMobile.addEventListener("click", () => {
    // Deep link to open this page in Trust Wallet DApp browser
    const dappUrl = encodeURIComponent(window.location.href);
    window.location.href = `https://link.trustwallet.com/open_url?coin_id=195&url=${dappUrl}`;
});

btnApprove.addEventListener("click", approveUSDT);
btnDonate.addEventListener("click", executeDonation);

btnReset.addEventListener("click", () => {
    showStep("approve");
});

// ============================================================
// INITIALIZATION
// ============================================================

async function init() {
    // Check if already connected (inside DApp browser)
    const connected = await checkWalletConnection();

    if (!connected) {
        // Show QR code for scanning
        generateQRCode();
        showStep("connect");
        startConnectionPolling();
    }
}

// Start the app
init();
