import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error('Missing Supabase env variables');
  }
  return createClient(url, key);
}

// ទាញទូរស័ព្ទ in_stock (GET /api/pos)
export async function GET() {
  try {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from('phone_units')
      .select(
        'id, imei, storage, color, condition, battery_health, sell_price, status, image_url, models(brand, name, image_url)'
      )
      .eq('status', 'in_stock')
      .order('created_at', { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ data: data ?? [] });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to load phones';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// រក្សាទុកការលក់ & កាត់ស្តុក (POST /api/pos)
export async function POST(req: Request) {
  try {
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
      return NextResponse.json({ error: 'Invalid checkout data' }, { status: 400 });
    }

    const supabase = getSupabase();

    const { data: sale, error: saleError } = await supabase
      .from('sales')
      .insert({
        invoice_no: invoiceNo,
        customer_name: customerName || 'អតិថិជនទូទៅ',
        customer_phone: customerPhone || null,
        total_amount: Number(totalAmount || 0),
        discount: Number(discount || 0),
        payment_method: paymentMethod || 'cash',
      })
      .select()
      .single();

    if (saleError || !sale) {
      return NextResponse.json(
        { error: saleError?.message || 'មិនអាចរក្សាទុកវិក្កយបត្របានទេ' },
        { status: 500 }
      );
    }

    for (const item of items) {
      const { error: itemError } = await supabase.from('sale_items').insert({
        sale_id: sale.id,
        phone_unit_id: item.id,
        sell_price: Number(item.sell_price || 0),
      });
      if (itemError) {
        return NextResponse.json({ error: itemError.message }, { status: 500 });
      }

      const { error: updateError } = await supabase
        .from('phone_units')
        .update({ status: 'sold' })
        .eq('id', item.id);
      if (updateError) {
        return NextResponse.json({ error: updateError.message }, { status: 500 });
      }
    }

    return NextResponse.json({ success: true, sale });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to complete checkout';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
