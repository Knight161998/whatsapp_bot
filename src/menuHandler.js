const { trackShipment } = require('./services/trackingService');
const { moderateMessage, chatWithAI } = require('./services/nvidiaService');
require('dotenv').config();

const CUSTOMER_CARE_NUMBER = process.env.CUSTOMER_CARE_NUMBER || '9506665008';

// Store conversation state per user (chatId -> state)
const userStates = new Map();

/**
 * Get the welcome/main menu message
 */
function getMenuMessage() {
  return (
    `🚚 *Welcome to Skart Express Bot!*\n` +
    `━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n` +
    `How can we help you today? Please choose an option:\n\n` +
    `1️⃣  *Track Shipment*\n` +
    `    _Track your package with AWB number_\n\n` +
    `2️⃣  *Customer Care*\n` +
    `    _Connect with our support team_\n\n` +
    `3️⃣  *Check Shipping Rate*\n` +
    `    _Calculate shipping costs_\n\n` +
    `━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
    `💡 _Reply with *1*, *2*, or *3* to select an option_\n` +
    `_Or just type your question and I'll help! 🤖_`
  );
}

/**
 * Get the customer care message
 */
function getCustomerCareMessage() {
  return (
    `📞 *Customer Care*\n` +
    `━━━━━━━━━━━━━━━━━━━━\n\n` +
    `You can reach our support team at:\n\n` +
    `📱 *Phone:* ${CUSTOMER_CARE_NUMBER}\n` +
    `🕐 *Available:* Mon-Sat, 9 AM - 6 PM\n\n` +
    `Our team is ready to assist you with any queries!\n\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `💡 _Type *menu* to go back to the main menu_`
  );
}

/**
 * Get the rate calculator message (placeholder)
 */
function getRateCalcMessage() {
  return (
    `📊 *Shipping Rate Calculator*\n` +
    `━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n` +
    `🚧 This feature is *coming soon!*\n\n` +
    `We're working on bringing you an easy way to calculate shipping rates.\n` +
    `Stay tuned for updates! 🎉\n\n` +
    `In the meantime, you can contact our customer care for rate inquiries:\n` +
    `📱 *Phone:* ${CUSTOMER_CARE_NUMBER}\n\n` +
    `━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
    `💡 _Type *menu* to go back to the main menu_`
  );
}

/**
 * Get the AWB prompt message
 */
function getAwbPromptMessage() {
  return (
    `📦 *Track Your Shipment*\n` +
    `━━━━━━━━━━━━━━━━━━━━\n\n` +
    `Please enter your *AWB (tracking) number*:\n\n` +
    `_Example: SKRTC87132059298_\n\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `💡 _Type *menu* to go back to the main menu_`
  );
}

/**
 * Handle incoming messages and route to the appropriate handler.
 * @param {object} message - The WhatsApp message object
 * @param {object} client - The WhatsApp client instance
 */
async function handleMessage(message, client) {
  const chatId = message.from;
  const body = message.body.trim();
  const lowerBody = body.toLowerCase();

  // Skip group messages — only handle private chats
  if (chatId.includes('@g.us')) return;

  // Skip empty messages
  if (!body) return;

  // Content moderation using NVIDIA LLaMA Guard
  const moderation = await moderateMessage(body);
  if (!moderation.safe) {
    await message.reply(
      `⚠️ *Message Blocked*\n\n` +
      `Your message was flagged by our safety system.\n` +
      `Please keep your messages appropriate.\n\n` +
      `💡 _Type *menu* to see available options_`
    );
    return;
  }

  // Check if user is in a specific state (e.g., waiting for AWB number)
  const userState = userStates.get(chatId);

  // Handle AWB input if user is in "awaiting_awb" state
  if (userState === 'awaiting_awb') {
    // Check if user wants to go back to menu instead
    if (lowerBody === 'menu' || lowerBody === 'back' || lowerBody === '0') {
      userStates.delete(chatId);
      await message.reply(getMenuMessage());
      return;
    }

    // Treat the message as an AWB number
    userStates.delete(chatId); // Reset state
    await message.reply(`🔍 _Tracking shipment *${body}*... Please wait..._`);
    const trackingResult = await trackShipment(body);
    await message.reply(trackingResult);
    return;
  }

  // Handle greetings → show menu
  const greetings = ['hi', 'hii', 'hiii', 'hello', 'hey', 'hola', 'menu', 'start', 'help', 'namaste', 'good morning', 'good afternoon', 'good evening', 'good night'];
  if (greetings.includes(lowerBody)) {
    userStates.delete(chatId); // Reset any state
    await message.reply(getMenuMessage());
    return;
  }

  // Handle menu option selection
  switch (lowerBody) {
    case '1':
      userStates.set(chatId, 'awaiting_awb');
      await message.reply(getAwbPromptMessage());
      break;

    case '2':
      userStates.delete(chatId);
      await message.reply(getCustomerCareMessage());
      break;

    case '3':
      userStates.delete(chatId);
      await message.reply(getRateCalcMessage());
      break;

    default:
      // Use AI to respond to any other message
      await message.reply(`🤖 _Thinking..._`);
      const aiReply = await chatWithAI(body);
      await message.reply(aiReply);
      break;
  }
}

module.exports = { handleMessage };
