const axios = require('axios');
require('dotenv').config();

const TRACKING_API_BASE = process.env.TRACKING_API_BASE;

/**
 * Map status codes to readable status labels with emojis
 */
const STATUS_MAP = {
  '90':  '📝 Shipment Booked',
  '101': '📦 Picked Up',
  '109': '🏢 Reached Hub',
  '163': '✈️ In Transit',
  '202': '🛫 Departed Origin',
  '263': '🛬 Arrived at Destination',
  '300': '🚚 Out for Delivery',
  '305': '📬 Delivery Attempted',
  '400': '✅ Delivered',
  '402': '✅ Delivered (Confirmed)',
  '407': '🔄 Return Initiated',
  '700': '❌ Cancelled',
  '004': '⚠️ On Hold',
  '005': '📋 Exception',
};

/**
 * Get a progress bar showing shipment journey
 */
function getProgressBar(statusCode) {
  const stages = ['90', '101', '109', '163', '202', '263', '300', '400'];
  const currentIdx = stages.indexOf(String(statusCode));
  if (currentIdx === -1) return '';

  let bar = '  ';
  for (let i = 0; i < stages.length; i++) {
    if (i < currentIdx) bar += '●───';
    else if (i === currentIdx) bar += '🔵───';
    else bar += '○───';
  }
  return bar.slice(0, -3) + '\n';
}

/**
 * Format a date string into a readable format
 */
function formatDate(dateStr) {
  if (!dateStr) return 'N/A';
  try {
    const d = new Date(dateStr);
    return d.toLocaleString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit', hour12: true
    });
  } catch {
    return dateStr;
  }
}

/**
 * Track a shipment by AWB number using the Skart Express API.
 * @param {string} awbNo - The Air Waybill number
 * @returns {string} Formatted tracking info message
 */
async function trackShipment(awbNo) {
  try {
    const url = `${TRACKING_API_BASE}/${awbNo}`;
    const response = await axios.get(url);
    const res = response.data;

    // Check for valid response
    if (!res || res.status !== 200 || !res.pickup_data) {
      return (
        `❌ *Shipment Not Found*\n\n` +
        `No shipment found for AWB: *${awbNo}*\n` +
        `Please check the AWB number and try again.\n\n` +
        `💡 _Type *menu* to go back to the main menu_`
      );
    }

    const pickup = res.pickup_data;
    const shipper = res.shipper_data?.[0] || {};
    const consignee = res.consignee_data?.[0] || {};
    const trackingEvents = res.data || [];
    const items = res.pickup_item || [];
    const latestStatus = trackingEvents[trackingEvents.length - 1];
    const statusCode = latestStatus?.status_code || pickup?.status_code;

    // ── Header ──
    let msg = `📦 *SHIPMENT TRACKING*\n`;
    msg += `━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n`;

    // ── AWB & Status ──
    msg += `🔖 *AWB:* ${pickup.airwaybilno}\n`;
    if (pickup.skyway_airwaybilno) {
      msg += `🔗 *Partner AWB:* ${pickup.skyway_airwaybilno}\n`;
    }
    msg += `📌 *Current Status:* ${latestStatus?.status || 'N/A'}\n`;
    msg += `🚛 *Courier:* ${res.airwaybills?.split('(')?.[1]?.replace(')', '') || 'N/A'}\n`;
    msg += `📅 *Booking Date:* ${formatDate(pickup.booking_date)}\n\n`;

    // ── Progress Bar ──
    if (statusCode) {
      const bar = getProgressBar(statusCode);
      if (bar) msg += bar + '\n';
    }

    // ── Shipper & Consignee ──
    msg += `📤 *FROM:*\n`;
    msg += `   👤 ${shipper.shipper_name || 'N/A'}\n`;
    msg += `   🏙️ ${shipper.city_name || ''}, ${shipper.state || ''} - ${shipper.pincode || ''}\n\n`;

    msg += `📥 *TO:*\n`;
    msg += `   👤 ${consignee.first_name || 'N/A'}\n`;
    msg += `   🏙️ ${consignee.city || ''}, ${consignee.state || ''} - ${consignee.international_zipcode || ''}\n\n`;

    // ── Package Details ──
    if (items.length > 0) {
      const item = items[0];
      msg += `📋 *PACKAGE DETAILS:*\n`;
      msg += `━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
      msg += `   📝 Description: ${item.product_description || 'N/A'}\n`;
      msg += `   ⚖️ Weight: ${pickup.chargeable_weight || item.weight} ${pickup.weight_unit || 'kgs'}\n`;
      msg += `   📐 Dimensions: ${item.length} × ${item.breadth} × ${item.height} cm\n`;
      msg += `   📦 Qty: ${item.quantity || 1}\n`;
      msg += `   💰 Value: ₹${item.value || pickup.product_value || 'N/A'}\n\n`;
    }

    // ── Tracking History (ALL events) ──
    if (trackingEvents.length > 0) {
      msg += `📋 *TRACKING HISTORY:*\n`;
      msg += `━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;

      for (const event of trackingEvents) {
        const statusEmoji = STATUS_MAP[String(event.status_code)] || '📍';
        const displayStatus = typeof statusEmoji === 'string' ? statusEmoji.split(' ').slice(1).join(' ') : '';

        msg += `\n⏱️ ${formatDate(event.date)}\n`;
        msg += `   ${statusEmoji}\n`;
        if (event.remarks && event.remarks !== event.status) {
          msg += `   💬 ${event.remarks}\n`;
        }
        if (event.courier_code) {
          msg += `   🚛 Via: ${event.courier_code}\n`;
        }
      }
    }

    // ── Shipping Label Link ──
    if (pickup.shipper_inv && pickup.shipper_inv !== 'N/A') {
      msg += `\n📄 *Shipping Label:*\n${pickup.shipper_inv}\n`;
    }

    msg += `\n━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
    msg += `💡 _Type *menu* to go back to the main menu_`;

    return msg;

  } catch (error) {
    if (error.response && error.response.status === 404) {
      return (
        `❌ *Shipment Not Found*\n\n` +
        `No shipment found for AWB: *${awbNo}*\n` +
        `Please check the AWB number and try again.\n\n` +
        `💡 _Type *menu* to go back to the main menu_`
      );
    }

    console.error('Tracking API Error:', error.message);
    return (
      `⚠️ *Error Tracking Shipment*\n\n` +
      `Sorry, we couldn't fetch tracking details right now.\n` +
      `Please try again later.\n\n` +
      `💡 _Type *menu* to go back to the main menu_`
    );
  }
}

module.exports = { trackShipment };
