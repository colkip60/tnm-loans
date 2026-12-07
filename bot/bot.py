import logging
import os
import html

from telegram import InlineKeyboardButton, InlineKeyboardMarkup, KeyboardButton, ReplyKeyboardMarkup, WebAppInfo, Update
from telegram.ext import Application, CallbackQueryHandler, CommandHandler, ContextTypes, MessageHandler, filters

logging.basicConfig(
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
    level=logging.INFO,
)
logger = logging.getLogger(__name__)

BOT_TOKEN = os.environ.get("BOT_TOKEN", "").strip()
ADMIN_CHAT_ID_RAW = os.environ.get("ADMIN_CHAT_ID", "").strip()
WEB_APP_URL = os.environ.get("WEB_APP_URL", "").strip()

if not BOT_TOKEN or not ADMIN_CHAT_ID_RAW or not WEB_APP_URL:
    raise RuntimeError("Set BOT_TOKEN, ADMIN_CHAT_ID and WEB_APP_URL before starting the bot.")
if not WEB_APP_URL.startswith("https://"):
    raise RuntimeError("WEB_APP_URL must be a public HTTPS URL (required for Telegram Mini Apps).")
try:
    ADMIN_CHAT_ID = int(ADMIN_CHAT_ID_RAW)
except ValueError as exc:
    raise RuntimeError("ADMIN_CHAT_ID must be a numeric Telegram user/chat ID.") from exc


def app_keyboard():
    return ReplyKeyboardMarkup(
        [[KeyboardButton("Open loan demo", web_app=WebAppInfo(url=WEB_APP_URL))]],
        resize_keyboard=True,
        one_time_keyboard=False,
    )


async def start(update: Update, context: ContextTypes.DEFAULT_TYPE):
    await update.message.reply_text(
        "Welcome to the educational loan-interface demo.\n\n"
        "Tap the button below to open the original demo website. Use fictional sample details only. "
        "This bot is not TNM/Mpamba and does not offer or process real loans. "
        "Never enter a PIN, OTP, password or payment details.",
        reply_markup=app_keyboard(),
    )


async def receive_demo_application(update: Update, context: ContextTypes.DEFAULT_TYPE):
    raw = update.effective_message.web_app_data.data
    import json
    try:
        data = json.loads(raw)
    except (TypeError, json.JSONDecodeError):
        await update.effective_message.reply_text("I couldn't read that demo submission. Please reopen the demo and try again.")
        return

    if not isinstance(data, dict) or data.get("kind") != "tnm_loan_ui_demo":
        await update.effective_message.reply_text("This bot only accepts submissions from its loan-interface demo.")
        return

    # Allow-list fields and constrain their size/type. Do not accept credentials or extra fields.
    first = str(data.get("firstName", ""))[:40]
    last = str(data.get("lastName", ""))[:40]
    loan_type = str(data.get("loanType", ""))[:40]
    purpose = str(data.get("purpose", ""))[:300]
    duration = str(data.get("duration", ""))[:20]
    employment = str(data.get("employment", ""))[:30]
    try:
        amount = int(data.get("amount", 0))
    except (TypeError, ValueError):
        amount = 0
    if not (25000 <= amount <= 2500000):
        await update.effective_message.reply_text("The sample amount is outside the demo range. Please return to the form and correct it.")
        return

    safe = lambda value: html.escape(str(value))
    applicant = (first + " " + last).strip() or "Sample applicant"
    message = (
        "<b>New fictional loan-interface demo submission</b>\n\n"
        f"<b>Applicant:</b> {safe(applicant)}\n"
        f"<b>Loan type:</b> {safe(loan_type)}\n"
        f"<b>Sample amount:</b> MWK {amount:,}\n"
        f"<b>Duration:</b> {safe(duration)}\n"
        f"<b>Purpose:</b> {safe(purpose)}\n"
        f"<b>Employment:</b> {safe(employment)}\n\n"
        "<i>Educational demo only. Not a real loan application or approval.</i>"
    )
    keyboard = InlineKeyboardMarkup([
        [
            InlineKeyboardButton("Approve (demo)", callback_data="demo:approved"),
            InlineKeyboardButton("Decline (demo)", callback_data="demo:declined"),
        ]
    ])
    await context.bot.send_message(chat_id=ADMIN_CHAT_ID, text=message, parse_mode="HTML", reply_markup=keyboard)
    await update.effective_message.reply_text(
        "Your fictional demo submission was forwarded to the configured administrator. "
        "This is not a real loan application and no loan decision or payment will occur.",
        reply_markup=app_keyboard(),
    )


async def decide_demo(update: Update, context: ContextTypes.DEFAULT_TYPE):
    query = update.callback_query
    if query.from_user.id != ADMIN_CHAT_ID:
        await query.answer("Only the configured demo administrator can use these buttons.", show_alert=True)
        return
    decision = query.data.split(":", 1)[1]
    label = "APPROVED (DEMO)" if decision == "approved" else "DECLINED (DEMO)"
    original = query.message.text or "Demo submission"
    await query.answer("Demo decision recorded in this message.")
    await query.edit_message_text(
        original + f"\n\n<b>ADMIN DEMO STATUS:</b> {label}",
        parse_mode="HTML",
    )


async def help_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    await update.message.reply_text("Use /start and tap Open loan demo. This is an educational interface only.", reply_markup=app_keyboard())


def main():
    application = Application.builder().token(BOT_TOKEN).build()
    application.add_handler(CommandHandler("start", start))
    application.add_handler(CommandHandler("help", help_command))
    application.add_handler(MessageHandler(filters.StatusUpdate.WEB_APP_DATA, receive_demo_application))
    application.add_handler(CallbackQueryHandler(decide_demo, pattern=r"^demo:(approved|declined)$"))
    logger.info("Demo Telegram bot is running.")
    application.run_polling(allowed_updates=Update.ALL_TYPES)


if __name__ == "__main__":
    main()
