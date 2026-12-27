import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { requireStaffAuth } from '@/lib/auth-server';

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

interface PosCheckoutItem {
  id?: string;
  phone_unit_id?: string;
  accessory_id?: string;
  item_type?: 'phone' | 'accessory';
  item_name?: string;
  qty?: number;
  sell_price?: number;
}

async function notifySalesTopic(text: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return;

  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        message_thread_id: 3, // Topic 3: Sales
        text,
        parse_mode: 'HTML',
      }),
    });
  } catch {
    // មិនរារាំងការរក្សាទុកវិក្កយបត្រទេ
  }
}

// ទាញទូរស័ព្ទ in_stock និងគ្រឿងបន្លាស់ (GET /api/pos)
export async function GET(req: Request) {
  try {
    const auth = await requireStaffAuth(req);
    if (!auth.ok) {
      return NextResponse.json(
        { error: auth.error },
        { status: auth.status }
      );
    }

    const supabase = getSupabase();

    const [{ data, error }, { data: accessoriesRaw, error: accError }] =
      await Promise.all([
        supabase
          .from('phone_units')
          .select(
            'id, imei, storage, color, condition, battery_health, sell_price, status, image_url, models(brand, name, image_url)'
          )
          .eq('status', 'in_stock')
          .order('created_at', { ascending: false }),
        supabase
          .from('accessories')
          .select('*')
          .gt('qty_in_stock', 0)
          .order('id', { ascending: true }),
      ]);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (accError) {
      return NextResponse.json({ error: accError.message }, { status: 500 });
    }

    // បម្លែង qty_in_stock -> quantity ដើម្បីឱ្យត្រូវជាមួយ src/app/pos/page.tsx
    const accessories = (accessoriesRaw ?? []).map((acc) => ({
      ...acc,
      name: acc.name || acc.sku || 'គ្រឿងបន្លាស់',
      category: acc.category || 'Accessories',
      quantity: Number(acc.qty_in_stock ?? 0),
    }));

    return NextResponse.json({
      data: data ?? [],
      accessories,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Failed to load phones';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// រក្សាទុកការលក់ & កាត់ស្តុក (POST /api/pos)
export async function POST(req: Request) {
  try {
    const auth = await requireStaffAuth(req);
    if (!auth.ok) {
      return NextResponse.json(
        { error: auth.error },
        { status: auth.status }
      );
    }

    const body = await req.json();
    const {
      invoiceNo,
      customerName,
      customerPhone,
      totalAmount,
      discount,
      paymentMethod,
      items,
    } = body;

    if (!invoiceNo || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: 'Invalid checkout data' },
        { status: 400 }
      );
    }

    const supabase = getSupabase();
    const cleanCustomer = String(customerName || 'អតិថិជនទូទៅ').trim();
    const cleanPhone = customerPhone ? String(customerPhone).trim() : null;
    const cleanPayment = String(paymentMethod || 'cash').trim();
    const cleanDiscount = Math.max(0, Number(discount || 0));
    const cleanTotal = Math.max(0, Number(totalAmount || 0));

    const { data: sale, error: saleError } = await supabase
      .from('sales')
      .insert({
        invoice_no: String(invoiceNo).trim(),
        customer_name: cleanCustomer,
        customer_phone: cleanPhone,
        total_amount: cleanTotal,
        discount: cleanDiscount,
        payment_method: cleanPayment,
      })
      .select()
      .single();

    if (saleError || !sale) {
      return NextResponse.json(
        { error: saleError?.message || 'មិនអាចរក្សាទុកវិក្កយបត្របានទេ' },
        { status: 500 }
      );
    }

    const summaryLines: string[] = [];

    for (const rawItem of items as PosCheckoutItem[]) {
      const qty = Math.max(1, Number(rawItem.qty || 1));
      const unitPrice = Math.max(0, Number(rawItem.sell_price || 0));
      const isAccessory =
        rawItem.item_type === 'accessory' || Boolean(rawItem.accessory_id);

      if (isAccessory) {
        const accessoryId = rawItem.accessory_id || rawItem.id;
        if (!accessoryId) {
          return NextResponse.json(
            { error: 'Missing accessory id' },
            { status: 400 }
          );
        }

        const { data: acc, error: accErr } = await supabase
          .from('accessories')
          .select('*')
          .eq('id', accessoryId)
          .single();

        if (accErr || !acc) {
          return NextResponse.json(
            { error: `រកមិនឃើញគ្រឿងបន្លាស់ ${rawItem.item_name || ''}` },
            { status: 404 }
          );
        }

        const currentQty = Number(acc.qty_in_stock ?? 0);
        const accName = acc.name || acc.sku || rawItem.item_name || 'គ្រឿងបន្លាស់';

        if (currentQty < qty) {
          return NextResponse.json(
            {
              error: `ស្តុក ${accName} មិនគ្រប់គ្រាន់ (សល់ ${currentQty})`,
            },
            { status: 400 }
          );
        }

        const nextQty = currentQty - qty;
        const { error: updateAccErr } = await supabase
          .from('accessories')
          .update({ qty_in_stock: nextQty })
          .eq('id', acc.id);

        if (updateAccErr) {
          return NextResponse.json(
            { error: updateAccErr.message },
            { status: 500 }
          );
        }

        // កត់ចលនាស្តុក (មិនបញ្ឈប់បើតារាងមិនទាន់មាន)
        await supabase.from('accessory_movements').insert({
          accessory_id: acc.id,
          movement_type: 'sale',
          qty_change: -qty,
          unit_cost: Number(acc.cost_price || 0),
          note: `លក់តាមវិក្កយបត្រ ${sale.invoice_no}`,
        });

        const { error: itemError } = await supabase.from('sale_items').insert({
          sale_id: sale.id,
          item_type: 'accessory',
          accessory_id: acc.id,
          item_name: accName,
          qty,
          unit_price: unitPrice,
          sell_price: unitPrice * qty,
        });

        if (itemError) {
          return NextResponse.json({ error: itemError.message }, { status: 500 });
        }

        summaryLines.push(
          `• ${accName} x${qty} — $${(unitPrice * qty).toLocaleString()}`
        );
      } else {
        const phoneUnitId = rawItem.phone_unit_id || rawItem.id;
        if (!phoneUnitId) {
          return NextResponse.json(
            { error: 'Missing phone unit id' },
            { status: 400 }
          );
        }

        const { error: itemError } = await supabase.from('sale_items').insert({
          sale_id: sale.id,
          item_type: 'phone',
          phone_unit_id: phoneUnitId,
          item_name: rawItem.item_name || 'ទូរស័ព្ទ',
          qty: 1,
          unit_price: unitPrice,
          sell_price: unitPrice,
        });

        if (itemError) {
          return NextResponse.json({ error: itemError.message }, { status: 500 });
        }

        const { error: updateError } = await supabase
          .from('phone_units')
          .update({ status: 'sold' })
          .eq('id', phoneUnitId);

        if (updateError) {
          return NextResponse.json(
            { error: updateError.message },
            { status: 500 }
          );
        }

        summaryLines.push(
          `• ${rawItem.item_name || 'ទូរស័ព្ទ'} — $${unitPrice.toLocaleString()}`
        );
      }
    }

    await notifySalesTopic(
      `🧾 <b>វិក្កយបត្រថ្មី: ${sale.invoice_no}</b>\n` +
        `• អតិថិជន: <b>${cleanCustomer}</b>${cleanPhone ? ` (${cleanPhone})` : ''}\n` +
        `${summaryLines.join('\n')}\n` +
        (cleanDiscount > 0
          ? `• បញ្ចុះតម្លៃ: -$${cleanDiscount.toLocaleString()}\n`
          : '') +
        `• ទូទាត់: <b>${cleanPayment}</b> | សរុប: <b>$${cleanTotal.toLocaleString()}</b>`
    );

    return NextResponse.json({ success: true, sale });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Failed to complete checkout';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}