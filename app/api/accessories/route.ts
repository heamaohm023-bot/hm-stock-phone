import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { requireStaffAuth } from '@/lib/auth-server';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

async function notifyStockTopic(text: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return;

  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        message_thread_id: 2, // Topic 2: Stock
        text,
        parse_mode: 'HTML',
      }),
    });
  } catch {
    // មិនរារាំងការរក្សាទុកក្នុង DB ទេ បើ Telegram មានបញ្ហា
  }
}

export async function GET(req: Request) {
  try {
    const auth = await requireStaffAuth(req);
    if (!auth.ok) {
      return NextResponse.json(
        { success: false, error: auth.error },
        { status: auth.status }
      );
    }

    const { searchParams } = new URL(req.url);
    const q = (searchParams.get('q') || '').trim();
    const category = (searchParams.get('category') || '').trim();

    let query = supabase
      .from('accessories')
      .select('*')
      .order('created_at', { ascending: false });

    if (category && category !== 'all') {
      query = query.eq('category', category);
    }
    if (q) {
      query = query.or(`name.ilike.%${q}%,brand_compat.ilike.%${q}%,category.ilike.%${q}%`);
    }

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    const items = data || [];
    const totalSku = items.length;
    const totalUnits = items.reduce((s, i) => s + Number(i.stock_qty || 0), 0);
    const totalCostValue = items.reduce(
      (s, i) => s + Number(i.stock_qty || 0) * Number(i.cost_price || 0),
      0
    );
    const lowStockCount = items.filter(
      (i) => Number(i.stock_qty || 0) <= Number(i.min_stock ?? 3)
    ).length;

    return NextResponse.json({
      success: true,
      data: items,
      summary: { totalSku, totalUnits, totalCostValue, lowStockCount },
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const auth = await requireStaffAuth(req);
    if (!auth.ok) {
      return NextResponse.json(
        { success: false, error: auth.error },
        { status: auth.status }
      );
    }

    const body = await req.json();
    const mode = body.mode === 'stock_in' ? 'stock_in' : 'create';

    // ទិញចូលបន្ថែមលើមុខដែលមានស្រាប់
    if (mode === 'stock_in') {
      const id = String(body.id || '');
      const addQty = Number(body.qty || 0);
      const unitCost = Number(body.cost_price ?? 0);
      const note = String(body.note || 'ទិញចូលគ្រឿងបន្លាស់');

      if (!id || addQty <= 0) {
        return NextResponse.json(
          { success: false, error: 'សូមជ្រើសរើសមុខទំនិញ និងចំនួនធំជាង 0' },
          { status: 400 }
        );
      }

      const { data: current, error: fetchErr } = await supabase
        .from('accessories')
        .select('*')
        .eq('id', id)
        .single();

      if (fetchErr || !current) {
        return NextResponse.json(
          { success: false, error: 'រកមិនឃើញគ្រឿងបន្លាស់នេះទេ' },
          { status: 404 }
        );
      }

      const nextQty = Number(current.stock_qty || 0) + addQty;
      const nextCost = unitCost > 0 ? unitCost : Number(current.cost_price || 0);

      const { data: updated, error: updErr } = await supabase
        .from('accessories')
        .update({ stock_qty: nextQty, cost_price: nextCost })
        .eq('id', id)
        .select()
        .single();

      if (updErr) {
        return NextResponse.json({ success: false, error: updErr.message }, { status: 500 });
      }

      await supabase.from('accessory_movements').insert({
        accessory_id: id,
        movement_type: 'stock_in',
        qty_change: addQty,
        unit_cost: nextCost,
        note,
      });

      await notifyStockTopic(
        `📦 <b>ទិញចូលគ្រឿងបន្លាស់ (HM Phone Shop)</b>\n` +
          `• មុខ: <b>${current.name}</b> (${current.category})\n` +
          `• ចំនួនចូល: <b>+${addQty}</b> (ស្តុកសរុប: <b>${nextQty}</b>)\n` +
          `• តម្លៃដើម: $${nextCost}`
      );

      return NextResponse.json({ success: true, data: updated });
    }

    // បង្កើតមុខគ្រឿងបន្លាស់ថ្មី
    const name = String(body.name || '').trim();
    const category = String(body.category || 'ផ្សេងៗ').trim();
    const brandCompat = String(body.brand_compat || 'ទូទៅ').trim();
    const costPrice = Number(body.cost_price || 0);
    const sellPrice = Number(body.sell_price || 0);
    const stockQty = Math.max(0, Number(body.stock_qty || 0));
    const minStock = Math.max(0, Number(body.min_stock ?? 3));

    if (!name) {
      return NextResponse.json(
        { success: false, error: 'សូមបញ្ចូលឈ្មោះគ្រឿងបន្លាស់' },
        { status: 400 }
      );
    }

    const { data: created, error } = await supabase
      .from('accessories')
      .insert({
        name,
        category,
        brand_compat: brandCompat,
        cost_price: costPrice,
        sell_price: sellPrice,
        stock_qty: stockQty,
        min_stock: minStock,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    if (stockQty > 0) {
      await supabase.from('accessory_movements').insert({
        accessory_id: created.id,
        movement_type: 'stock_in',
        qty_change: stockQty,
        unit_cost: costPrice,
        note: 'ស្តុកដំបូង',
      });
    }

    return NextResponse.json({ success: true, data: created });
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const auth = await requireStaffAuth(req);
    if (!auth.ok) {
      return NextResponse.json(
        { success: false, error: auth.error },
        { status: auth.status }
      );
    }

    const body = await req.json();
    const id = String(body.id || '');
    if (!id) {
      return NextResponse.json({ success: false, error: 'Missing id' }, { status: 400 });
    }

    const { data: current, error: fetchErr } = await supabase
      .from('accessories')
      .select('*')
      .eq('id', id)
      .single();

    if (fetchErr || !current) {
      return NextResponse.json({ success: false, error: 'Not found' }, { status: 404 });
    }

    const delta = body.delta !== undefined ? Number(body.delta) : null;
    const nextQty =
      delta !== null
        ? Math.max(0, Number(current.stock_qty || 0) + delta)
        : body.stock_qty !== undefined
          ? Math.max(0, Number(body.stock_qty))
          : Number(current.stock_qty || 0);

    const updates: Record<string, unknown> = {
      stock_qty: nextQty,
      name: body.name !== undefined ? String(body.name).trim() : current.name,
      category: body.category !== undefined ? String(body.category).trim() : current.category,
      brand_compat:
        body.brand_compat !== undefined
          ? String(body.brand_compat).trim()
          : current.brand_compat,
      cost_price:
        body.cost_price !== undefined ? Number(body.cost_price) : current.cost_price,
      sell_price:
        body.sell_price !== undefined ? Number(body.sell_price) : current.sell_price,
      min_stock:
        body.min_stock !== undefined ? Math.max(0, Number(body.min_stock)) : current.min_stock,
    };

    const { data: updated, error } = await supabase
      .from('accessories')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    const diff = nextQty - Number(current.stock_qty || 0);
    if (diff !== 0) {
      await supabase.from('accessory_movements').insert({
        accessory_id: id,
        movement_type: 'adjust',
        qty_change: diff,
        unit_cost: Number(updated.cost_price || 0),
        note: String(body.note || 'កែតម្រូវស្តុកផ្ទាល់'),
      });
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}