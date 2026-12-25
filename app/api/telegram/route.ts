import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;

    if (!token || !chatId) {
      return NextResponse.json({ ok: false, message: 'Telegram env not set' });
    }

    const body = await req.json();
    const paymentLabel =
      body.paymentMethod === 'khqr'
        ? 'KHQR'
        : body.paymentMethod === 'cash'
        ? 'សាច់ប្រាក់'
        : 'បង់រំលស់';

    const text =
      `🔔 *មានការលក់ចេញថ្មី - ហាង ខេ អេច*\n` +
      `• វិក្កយបត្រ: \`${body.invoiceNo}\`\n` +
      `• ម៉ូដែល: *${body.model}* (${body.storage}${body.color ? ` - ${body.color}` : ''})\n` +
      `• IMEI: \`${body.imei}\`\n` +
      `• តម្លៃលក់: *$${Number(body.price).toLocaleString()}* (${paymentLabel})\n` +
      `• ភ្ញៀវ: ${body.customerName} (${body.customerPhone})`;

    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: 'Markdown',
      }),
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ ok: false, error: String(error) }, { status: 500 });
  }
}