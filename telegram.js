// So'rov kelganda Telegram'ga xabar yuborish. Token/chat id config.js da.
const config = require("./config");

async function notify(text) {
  const { BOT_TOKEN, CHAT_ID } = config.TELEGRAM;
  if (!BOT_TOKEN || !CHAT_ID) return; // sozlanmagan bo'lsa jim o'tadi
  try {
    await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: CHAT_ID, text, parse_mode: "HTML" }),
    });
  } catch (e) {
    console.error("[telegram] xabar yuborilmadi:", e.message);
  }
}

module.exports = { notify };
