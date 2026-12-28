import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { requireAdminAuth } from '@/lib/auth-server';

function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error('Missing Supabase env variables');
  }
  return createClient(url, key);
}

// គណនាចំណុចចាប់ផ្ដើម និងបញ្ចប់នៃថ្ងៃនេះតាមម៉ោងកម្ពុជា (UTC+7)
function getCambodiaTodayRange() {
  const now = new Date();
  const khOffsetMs = 7 * 60 * 60 * 1000;
  const khNow = new Date(now.getTime() + khOffsetMs);

  const year = khNow.getUTCFullYear();
  const month = khNow.getUTCMonth();
  const date = khNow.getUTCDate();

  const startUtc = new Date(Date.UTC(year, month, date, 0, 0, 0) - khOffsetMs);
  const endUtc = new Date(Date.UTC(year, month, date, 23, 59, 59, 999) - khOffsetMs);

  const dateLabel = `${String(date).padStart(2, '0')}/${String(month + 1).padStart(2, '0')}/${year}`;
  return { startIso: startUtc.toISOString(), endIso: endUtc.toISOString(), dateLabel };
}

export async function GET(req: Request) {
  try {
    const authHeader = req.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;
    const isCronCall = Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);

    if (!isCronCall) {
      const auth = await requireAdminAuth(req);
      if (!auth.ok) {
        return NextResponse.json(
          { error: auth.error },
          { status: auth.status }
        );
      }
    }

    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;
    const topicId =
      process.env.TELEGRAM_REPORT_TOPIC_ID ||
      process.env.TELEGRAM_SALES_TOPIC_ID ||
      undefined;

    if (!botToken || !chatId) {
      return NextResponse.json(
        { error: 'Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID' },
        { status: 500 }
      );
    }

    const supabase = getSupabase();
    const { startIso, endIso, dateLabel } = getCambodiaTodayRange();

    // 1. ទាញការលក់ថ្ងៃនេះ
    const { data: sales, error: salesError } = await supabase
      .from('sales')
      .select('id, invoice_no, total_amount, discount, payment_method, created_at')
      .gte('created_at', startIso)
      .lte('created_at', endIso);

    if (salesError) {
      return NextResponse.json({ error: salesError.message }, { status: 500 });
    }

    const todaySales = sales ?? [];
    const saleIds = todaySales.map((s) => s.id);

    let totalRevenue = 0;
    let totalDiscount = 0;
    let cashTotal = 0;
    let abaTotal = 0;
    let installmentTotal = 0;
    let otherTotal = 0;

    for (const s of todaySales) {
      const amt = Number(s.total_amount || 0);
      totalRevenue += amt;
      totalDiscount += Number(s.discount || 0);
      if (s.payment_method === 'cash') cashTotal += amt;
      else if (s.payment_method === 'aba') abaTotal += amt;
      else if (s.payment_method === 'installment') installmentTotal += amt;
      else otherTotal += amt;
    }

    // 2. ទាញចំនួនគ្រឿងដែលលក់បាន និងគណនាចំណេញប៉ាន់ស្មាន
    let unitsSold = 0;
    let totalCostSold = 0;

    if (saleIds.length > 0) {
      const { data: saleItems } = await supabase
        .from('sale_items')
        .select('qty, sell_price, phone_units(cost_price), accessories(cost_price)')
        .in('sale_id', saleIds);

      if (saleItems) {
        for (const item of saleItems) {
          const row = item as {
            qty?: number | null;
            phone_units?: { cost_price?: number } | null;
            accessories?: { cost_price?: number } | null;
          };
          const qty = Math.max(1, Number(row.qty || 1));
          unitsSold += qty;

          const phoneCost = Number(row.phone_units?.cost_price || 0);
          const accCost = Number(row.accessories?.cost_price || 0);
          totalCostSold += (phoneCost || accCost) * qty;
        }
      }
    }

    const estimatedProfit = totalRevenue - totalCostSold;
    const totalKHR = Math.round(totalRevenue * 4100);

    // 3. ទាញចំនួនស្តុកដែលនៅសល់
    const { count: remainingPhones } = await supabase
      .from('phone_units')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'in_stock');

    const { data: accRows } = await supabase
      .from('accessories')
      .select('quantity');

    const remainingAccessoriesQty = (accRows ?? []).reduce(
      (sum, r) => sum + Number((r as { quantity?: number }).quantity || 0),
      0
    );

    // 4. រៀបចំសាររបាយការណ៍
    const messageLines = [
      `📊 <b>របាយការណ៍បូកសរុបប្រចាំថ្ងៃ (Daily Report)</b>`,
      `🏪 ហាង ហ៊ា ម៉ៅ (HM Phone Shop)`,
      `📅 ថ្ងៃទី: <b>${dateLabel}</b>`,
      `━━━━━━━━━━━━━━`,
      `🧾 វិក្កយបត្រសរុប: <b>${todaySales.length}</b>`,
      `📱 ចំនួនគ្រឿងលក់បាន: <b>${unitsSold} គ្រឿង/ដុំ</b>`,
      `💰 ចំណូលសរុប: <b>$${totalRevenue.toLocaleString()}</b> (≈ ${totalKHR.toLocaleString()} ៛)`,
      totalDiscount > 0 ? `🔻 បញ្ចុះតម្លៃសរុប: $${totalDiscount.toLocaleString()}` : null,
      totalCostSold > 0
        ? `📈 ចំណេញប៉ាន់ស្មាន: <b>${estimatedProfit >= 0 ? '+' : ''}$${estimatedProfit.toLocaleString()}</b>`
        : null,
      `━━━━━━━━━━━━━━`,
      `💳 <b>តាមវិធីទូទាត់៖</b>`,
      `• សាច់ប្រាក់ (Cash): $${cashTotal.toLocaleString()}`,
      `• ABA / KHQR: $${abaTotal.toLocaleString()}`,
      installmentTotal > 0 ? `• បង់រំលស់: $${installmentTotal.toLocaleString()}` : null,
      otherTotal > 0 ? `• ផ្សេងៗ: $${otherTotal.toLocaleString()}` : null,
      `━━━━━━━━━━━━━━`,
      `📦 ស្តុកទូរស័ព្ទនៅសល់: <b>${remainingPhones ?? 0} គ្រឿង</b>`,
      `🎧 ស្តុកគ្រឿងបន្លាស់នៅសល់: <b>${remainingAccessoriesQty} ដុំ</b>`,
    ].filter(Boolean);

    const payload: Record<string, unknown> = {
      chat_id: chatId,
      text: messageLines.join('\n'),
      parse_mode: 'HTML',
    };

    const parsedTopicId = topicId ? Number(topicId) : NaN;
    if (Number.isFinite(parsedTopicId) && parsedTopicId > 0) {
      payload.message_thread_id = parsedTopicId;
    }

    const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const tgJson = await tgRes.json();
    if (!tgRes.ok || !tgJson.ok) {
      return NextResponse.json(
        { error: tgJson?.description || 'Failed to send Telegram report' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      date: dateLabel,
      summary: {
        invoices: todaySales.length,
        unitsSold,
        totalRevenue,
        estimatedProfit,
        remainingStock: remainingPhones ?? 0,
        remainingAccessoriesQty,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to generate daily report';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}