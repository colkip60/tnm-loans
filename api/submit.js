module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }

  const botToken = process.env.BOT_TOKEN;
  const adminChatId = process.env.ADMIN_CHAT_ID;
  if (!botToken || !adminChatId) {
    console.error("Missing BOT_TOKEN or ADMIN_CHAT_ID environment variable.");
    return res.status(500).json({ error: "The notification service is not configured yet." });
  }

  const body = req.body || {};
  const clean = (value, max = 100) =>
    String(value ?? "").replace(/[<>]/g, "").trim().slice(0, max);

  const firstName = clean(body.firstName, 40);
  const lastName = clean(body.lastName, 40);
  const phone = clean(body.phone, 20);
  const loanType = clean(body.loanType, 40);
  const duration = clean(body.duration, 20);
  const purpose = clean(body.purpose, 300);
  const employment = clean(body.employment, 30);
  const amount = Number(body.amount);

  // Demo-only validation. Never send PINs, OTPs, passwords or payment credentials.
  if (!firstName || !lastName || !phone || !purpose ||
      !Number.isInteger(amount) || amount < 25000 || amount > 2500000) {
    return res.status(400).json({ error: "Please check the required sample form fields." });
  }

  const escapeHtml = (value) =>
    String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  const message = [
    "<b>🔔 New fictional loan demo application</b>",
    "",
    `<b>👤 Name:</b> ${escapeHtml(firstName)} ${escapeHtml(lastName)}`,
    `<b>📞 Phone:</b> ${escapeHtml(phone)}`,
    `<b>💵 Sample amount:</b> MWK ${amount.toLocaleString("en-US")}`,
    `<b>📋 Loan type:</b> ${escapeHtml(loanType)}`,
    `<b>📅 Duration:</b> ${escapeHtml(duration)}`,
    `<b>📝 Purpose:</b> ${escapeHtml(purpose)}`,
    `<b>💼 Employment:</b> ${escapeHtml(employment)}`,
    "",
    "<i>Educational demo only. Not a real loan application, offer or approval.</i>"
  ].join("\n");

  try {
    const telegramResponse = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: adminChatId,
        text: message,
        parse_mode: "HTML"
      })
    });

    const telegramResult = await telegramResponse.json();
    if (!telegramResponse.ok || !telegramResult.ok) {
      console.error("Telegram sendMessage failed:", telegramResult.description || telegramResponse.status);
      return res.status(502).json({ error: "Telegram could not receive the sample application. Please try again later." });
    }

    return res.status(200).json({ success: true, message: "Sample application sent." });
  } catch (error) {
    console.error("Telegram request error:", error);
    return res.status(502).json({ error: "Unable to contact Telegram. Please try again later." });
  }
}
