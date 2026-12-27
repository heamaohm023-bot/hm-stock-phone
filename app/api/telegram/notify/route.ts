import { NextResponse } from "next/server";
import { requireStaffAuth } from "@/lib/auth-server";

export async function POST(req: Request) {
  try {
    const auth = await requireStaffAuth(req);
    if (!auth.ok) {
      return NextResponse.json(
        { ok: false, error: auth.error },
        { status: auth.status }
      );
    }

    const body = await req.json();
    const {
      event = "sale",
      title = "HM Phone Shop",
      imei,
      storage,
      color,
      quantity,
      sellPrice,
      notes,
    } = body;

    const token = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;
    const stockTopicId = process.env.TELEGRAM_STOCK_TOPIC_ID;
    const salesTopicId = process.env.TELEGRAM_SALES_TOPIC_ID;

    if (!token || !chatId) {
      return NextResponse.json(
        { ok: false, error: "Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID" },
        { status: 500 }
      );
    }

    const isStock = event === "stock_in" || event === "stock";
    const topicId = isStock ? stockTopicId : salesTopicId;

    const lines = [
      isStock ? "📦 <b>ស្តុកចូលថ្មី (Stock In)</b>" : "🛒 <b>លក់ចេញ (Sales)</b>",
      "━━━━━━━━━━━━━━",
      `📱 ផលិតផល: <b>${title}</b>`,
      imei ? `🔢 IMEI: <code>${imei}</code>` : null,
      storage ? `💾 ទំហំ: ${storage}` : null,
      color ? `🎨 ពណ៌: ${color}` : null,
      quantity ? `🔢 ចំនួន: ${quantity}` : null,
      sellPrice !== undefined ? `🏷️ តម្លៃ: <b>$${Number(sellPrice).toLocaleString()}</b>` : null,
      notes ? notes : null,
    ].filter(Boolean);

    const payload: Record<string, unknown> = {
      chat_id: chatId,
      text: lines.join("\n"),
      parse_mode: "HTML",
    };

    if (topicId) {
      payload.message_thread_id = Number(topicId);
    }

    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    return NextResponse.json(data, { status: res.ok ? 200 : res.status });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}