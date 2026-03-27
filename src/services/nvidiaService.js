const axios = require('axios');
require('dotenv').config();

const NVIDIA_API_KEY = process.env.NVIDIA_API_KEY;
const NVIDIA_API_URL = 'https://integrate.api.nvidia.com/v1/chat/completions';

/**
 * Check if a message is safe using NVIDIA LLaMA Guard.
 * @param {string} userMessage - The user's message to check
 * @returns {object} { safe: boolean, response: string }
 */
async function moderateMessage(userMessage) {
  try {
    const payload = {
      model: 'meta/llama-guard-4-12b',
      messages: [
        { role: 'user', content: userMessage }
      ],
      max_tokens: 10,
      temperature: 0.20,
      top_p: 0.70,
      stream: false
    };

    const response = await axios.post(NVIDIA_API_URL, payload, {
      headers: {
        'Authorization': `Bearer ${NVIDIA_API_KEY}`,
        'Accept': 'application/json'
      }
    });

    const result = response.data?.choices?.[0]?.message?.content || '';
    const isSafe = result.trim().toLowerCase() === 'safe';

    return { safe: isSafe, response: result.trim() };

  } catch (error) {
    console.error('NVIDIA Moderation API Error:', error.message);
    return { safe: true, response: 'error' };
  }
}

/**
 * Generate a conversational AI reply using NVIDIA LLM.
 * Acts as a friendly Skart Express customer support assistant.
 * @param {string} userMessage - The user's message
 * @returns {string} AI-generated reply
 */
async function chatWithAI(userMessage) {
  try {
    const systemPrompt = `You are a friendly and helpful customer support assistant for Skart Express, a shipping and logistics company. 
Your name is Skart Bot. Keep your responses concise, warm, and helpful. Use emojis occasionally to be friendly.
You can help with general shipping questions, delivery queries, and logistics information.

If the user asks something you cannot help with, politely guide them to:
- Type "menu" to see available options
- Type "1" to track a shipment
- Type "2" to get the customer care number
- Type "3" to check shipping rates

Always remind users about these options when relevant.
Keep responses SHORT (2-4 sentences max for simple queries).
Do NOT use markdown formatting like ** or ## — just plain text with emojis.`;

    const payload = {
      model: 'meta/llama-3.1-8b-instruct',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage }
      ],
      max_tokens: 300,
      temperature: 0.7,
      top_p: 0.9,
      stream: false
    };

    const response = await axios.post(NVIDIA_API_URL, payload, {
      headers: {
        'Authorization': `Bearer ${NVIDIA_API_KEY}`,
        'Accept': 'application/json'
      }
    });

    const reply = response.data?.choices?.[0]?.message?.content || '';

    if (!reply) {
      return getFallbackReply();
    }

    return reply.trim() + `\n\n💡 _Type *menu* to see all available options_`;

  } catch (error) {
    console.error('NVIDIA Chat API Error:', error.message);
    return getFallbackReply();
  }
}

/**
 * Fallback reply when AI is unavailable
 */
function getFallbackReply() {
  return (
    `🤖 I'm here to help! Here's what I can do:\n\n` +
    `1️⃣ *Track Shipment* — Enter your AWB number\n` +
    `2️⃣ *Customer Care* — Get our support number\n` +
    `3️⃣ *Shipping Rates* — Check delivery costs\n\n` +
    `💡 _Type *menu* or reply with *1*, *2*, or *3*_`
  );
}

module.exports = { moderateMessage, chatWithAI };
