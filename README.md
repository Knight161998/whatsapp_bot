# 🚚 Skart Express — WhatsApp Chatbot

A Node.js-powered WhatsApp chatbot for **Skart Express**, a shipping and logistics company. Customers can track shipments, reach customer care, and get AI-powered support — all within WhatsApp.

---

## ✨ Features

| # | Feature | Description |
|---|---------|-------------|
| 1️⃣ | **Shipment Tracking** | Enter an AWB number to get real-time tracking details — status, route, package info, and full history |
| 2️⃣ | **Customer Care** | Instantly get the support phone number (9506665008) |
| 3️⃣ | **Rate Calculator** | Coming soon — placeholder for future shipping rate API |
| 🤖 | **AI Chat** | Any non-menu message gets an intelligent reply powered by NVIDIA LLaMA 3.1 |

---

## 🛠️ Tech Stack & Services

### 1. WhatsApp Integration — `whatsapp-web.js`

We use [whatsapp-web.js](https://github.com/pedroslopez/whatsapp-web.js), an unofficial library that interfaces with WhatsApp Web using Puppeteer (headless Chromium browser).

**Why this library?**
- ✅ No WhatsApp Business API account needed
- ✅ Free to use — no per-message costs
- ✅ Works with any regular WhatsApp number
- ✅ Supports local session persistence (scan QR once, stays connected)

**How it works:**
1. On first run, it opens a headless Chromium instance pointing to WhatsApp Web
2. A QR code is displayed in the terminal via `qrcode-terminal`
3. You scan the QR with your phone (Settings → Linked Devices → Link a Device)
4. The session is saved locally in `.wwebjs_auth/` — no re-scan needed on restart
5. The bot listens for incoming messages and responds based on the menu logic

### 2. Shipment Tracking — Skart Express API

The tracking feature calls the **Skart Express REST API** to fetch shipment details by AWB number.

- **Endpoint:** `GET https://apiv2.skart-express.com/api/v1/track_shipment/track-shipment/{awb_no}`
- **Auth:** No authentication required (public endpoint)
- **Response includes:** Booking info, shipper/consignee details, package dimensions, weight, tracking history with timestamps, and shipping label PDF link

**Why a dedicated tracking API?**
- Gives customers instant access to shipment status without visiting a website
- Shows the complete journey of a package with visual progress indicators

### 3. AI Chat — NVIDIA NIM (LLaMA 3.1 8B Instruct)

For free-form conversations (any message that isn't a menu option), the bot uses **NVIDIA's NIM API** with the `meta/llama-3.1-8b-instruct` model.

- **Endpoint:** `https://integrate.api.nvidia.com/v1/chat/completions`
- **Model:** `meta/llama-3.1-8b-instruct` — a fast, lightweight LLM ideal for conversational support
- **System prompt** configures it as a friendly Skart Express support assistant

**Why NVIDIA NIM?**
- ✅ Access to powerful open-source LLMs (LLaMA 3.1) via simple API
- ✅ Fast inference times — responses feel instant
- ✅ The bot personas as a logistics support agent, guiding users to relevant menu options

### 4. Content Moderation — NVIDIA LLaMA Guard 4

Every incoming message is first checked through **LLaMA Guard 4** for safety before processing.

- **Model:** `meta/llama-guard-4-12b`
- Flags unsafe/inappropriate messages and blocks them with a warning
- Defaults to "safe" if the API is unreachable (avoids false-blocking real users)

**Why content moderation?**
- Protects the bot from abuse and inappropriate content
- Ensures a safe interaction environment for all users

### 5. Environment Management — `dotenv`

API keys and configuration are stored in a `.env` file and loaded via the `dotenv` package. This keeps sensitive data out of source code.

---

## 📁 Project Structure

```
whatsapp bot/
├── index.js                        # Entry point — WhatsApp client setup
├── package.json                    # Dependencies and scripts
├── .env                            # API keys and config (not committed)
├── .gitignore                      # Ignores node_modules, .env, auth data
└── src/
    ├── menuHandler.js              # Menu routing & conversation state
    └── services/
        ├── trackingService.js      # Skart Express tracking API
        └── nvidiaService.js        # NVIDIA AI chat + content moderation
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** v18 or higher
- A **WhatsApp account** (regular, no business account needed)
- An **NVIDIA NIM API key** ([get one free here](https://build.nvidia.com/))

### Installation

```bash
# Clone or navigate to the project
cd "whatsapp bot"

# Install dependencies
npm install
```

### Configuration

Create a `.env` file in the project root:

```env
NVIDIA_API_KEY=your_nvidia_api_key_here
CUSTOMER_CARE_NUMBER=9506665008
TRACKING_API_BASE=https://apiv2.skart-express.com/api/v1/track_shipment/track-shipment
```

### Running the Bot

```bash
node index.js
```

1. A **QR code** will appear in the terminal
2. Open WhatsApp → **Settings** → **Linked Devices** → **Link a Device**
3. Scan the QR code
4. The bot will show `✅ WhatsApp Bot is ready!`
5. Send **"hi"** from any WhatsApp chat to start interacting

> 💡 The session is saved locally — you only need to scan the QR once. On subsequent runs, the bot reconnects automatically.

---

## 💬 How It Works — Message Flow

```
User sends a message
        │
        ▼
┌─────────────────────┐
│  Content Moderation  │ ← LLaMA Guard checks safety
│  (LLaMA Guard 4)     │
└────────┬────────────┘
         │ safe
         ▼
┌─────────────────────┐
│  Is user awaiting    │──yes──▶ Treat as AWB number → call Tracking API
│  AWB input?          │
└────────┬────────────┘
         │ no
         ▼
┌─────────────────────┐
│  Is it a greeting?   │──yes──▶ Show main menu (1, 2, 3)
│  (hi/hello/menu)     │
└────────┬────────────┘
         │ no
         ▼
┌─────────────────────┐
│  Menu option?        │
│  1 → Track Shipment  │──▶ Ask for AWB number
│  2 → Customer Care   │──▶ Show phone number
│  3 → Rate Calculator │──▶ Coming soon message
└────────┬────────────┘
         │ none matched
         ▼
┌─────────────────────┐
│  AI Chat Response    │ ← LLaMA 3.1 generates a helpful reply
│  (NVIDIA NIM)        │
└─────────────────────┘
```

---

## 📦 Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| `whatsapp-web.js` | ^1.26.0 | WhatsApp Web client via Puppeteer |
| `qrcode-terminal` | ^0.12.0 | Displays QR code in terminal for auth |
| `axios` | ^1.7.0 | HTTP client for API calls |
| `dotenv` | ^16.4.0 | Loads environment variables from `.env` |

---

## 📝 License

ISC


To start this bot you need to install the dependencies by running the command `npm install` and then run the bot by running the command `node index.js`