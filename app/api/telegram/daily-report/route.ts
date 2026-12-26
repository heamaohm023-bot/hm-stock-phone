import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

function getSupabaseServerClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key);
}

export async function POST(req: Request) {
  try {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;
    const salesTopicId = process.env.TELEGRAM_SALES_TOPIC_ID;
    const stockTopicId = process.env.TELEGRAM_STOCK_TOPIC_ID;

    if (!token || !chatId) {
      return NextResponse.json(
        { ok: false, error: "Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID" },
        { status: 500 }
      );
    }

    const supabase = getSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json(
        { ok: false, error: "Missing Supabase env vars" },
        { status: 500 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const targetTopic = body?.topic === "stock" ? stockTopicId : salesTopicId;

    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();

    const [{ data: todaySales }, { data: inStockPhones }, { data: accessories }] =
      await Promise.all([
        supabase
          .from("sales")
          .select("id, total_amount, discount, payment_method")
          .gte("created_at", startOfDay),
        supabase.from("phone_units").select("id, sell_price").eq("status", "in_stock"),
        supabase.from("accessories").select("id, quantity, sell_price"),
      ]);

    const salesList = todaySales || [];
    const invoiceCount = salesList.length;
    const revenueTotal = salesList.reduce(
      (sum, row) => sum + Number(row.total_amount || 0),
      0
    );
    const discountTotal = salesList.reduce(
      (sum, row) => sum + Number(row.discount || 0),
      0
    );

    const phoneStockCount = (inStockPhones || []).length;
    const accQtyTotal = (accessories || []).reduce(
      (sum, row) => sum + Number(row.quantity || 0),
      0
    );

    const dateLabel = now.toLocaleDateString("km-KH", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });

    const text = [
      "📊 <b>របាយការណ៍សរុបប្រចាំថ្ងៃ (Daily Summary)</b>",
      `📅 កាលបរិច្ឆេទ: <b>${dateLabel}</b>`,
      "━━━━━━━━━━━━━━",
      `🧾 ចំនួនវិក្កយបត្រលក់: <b>${invoiceCount}</b>`,
      `💰 ចំណូលសរុបថ្ងៃនេះ: <b>$${revenueTotal.toLocaleString()}</b>`,
      discountTotal > 0 ? `🔻 បញ្ចុះតម្លៃសរុប: $${discountTotal.toLocaleString()}` : null,
      "━━━━━━━━━━━━━━",
      `📱 ទូរស័ព្ទនៅសល់ក្នុងស្តុក: <b>${phoneStockCount} គ្រឿង</b>`,
      `🎧 គ្រឿងបន្លាស់នៅសល់: <b>${accQtyTotal} ដុំ</b>`,
    ]
      .filter(Boolean)
      .join("\n");

    const payload: Record<string, unknown> = {
      chat_id: chatId,
      text,
      parse_mode: "HTML",
    };

    if (targetTopic) {
      payload.message_thread_id = Number(targetTopic);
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