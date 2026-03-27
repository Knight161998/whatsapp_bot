const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const { handleMessage } = require('./src/menuHandler');
require('dotenv').config();

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//  WhatsApp Chatbot - Skart Express
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

// Initialize WhatsApp client with local authentication (persists session)
const client = new Client({
  authStrategy: new LocalAuth(),
  puppeteer: {
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-accelerated-2d-canvas',
      '--no-first-run',
      '--disable-gpu'
    ]
  }
});

// ─── QR Code Authentication ────────────────────────────
client.on('qr', (qr) => {
  console.log('\n📱 Scan the QR code below to connect your WhatsApp:\n');
  qrcode.generate(qr, { small: true });
  console.log('\n💡 Open WhatsApp → Settings → Linked Devices → Link a Device\n');
});

// ─── Client Ready ──────────────────────────────────────
client.on('ready', () => {
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('✅ WhatsApp Bot is ready!');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('📦 Shipment Tracking  — Active');
  console.log('📞 Customer Care      — Active');
  console.log('📊 Rate Calculator    — Coming Soon');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
});

// ─── Message Handler ───────────────────────────────────
client.on('message', async (message) => {
  try {
    await handleMessage(message, client);
  } catch (error) {
    console.error('❌ Error handling message:', error.message);
    try {
      await message.reply(
        '⚠️ *Oops!* Something went wrong.\n\n' +
        'Please try again or type *menu* to start over.'
      );
    } catch (replyError) {
      console.error('❌ Error sending error reply:', replyError.message);
    }
  }
});

// ─── Authentication Events ─────────────────────────────
client.on('authenticated', () => {
  console.log('🔐 Authentication successful!');
});

client.on('auth_failure', (msg) => {
  console.error('❌ Authentication failed:', msg);
  console.log('💡 Try deleting the .wwebjs_auth folder and restarting the bot.');
});

// ─── Disconnection Handler ─────────────────────────────
client.on('disconnected', (reason) => {
  console.log('🔌 Client disconnected:', reason);
  console.log('🔄 Attempting to reconnect...');
  client.initialize();
});

// ─── Start the Bot ─────────────────────────────────────
console.log('\n🚀 Starting Skart Express WhatsApp Bot...\n');
client.initialize();
