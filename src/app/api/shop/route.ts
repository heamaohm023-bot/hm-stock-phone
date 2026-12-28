cat << 'EOF' > src/app/api/shop/route.ts
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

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

export async function GET() {
  try {
    const supabase = getSupabase();

    const [{ data: phones, error: phoneErr }, { data: accessoriesRaw, error: accErr }] =
      await Promise.all([
        supabase
          .from('phone_units')
          .select(
            'id, imei, storage, color, condition, battery_health, sell_price, image_url, models(brand, name, image_url)'
          )
          .eq('status', 'in_stock')
          .order('created_at', { ascending: false }),
        supabase
          .from('accessories')
          .select('*')
          .gt('qty_in_stock', 0)
          .order('id', { ascending: true }),
      ]);

    if (phoneErr) {
      return NextResponse.json({ error: phoneErr.message }, { status: 500 });
    }
    if (accErr) {
      return NextResponse.json({ error: accErr.message }, { status: 500 });
    }

    const accessories = (accessoriesRaw ?? []).map((acc) => ({
      id: acc.id,
      name: acc.name || acc.sku || 'គ្រឿងបន្លាស់',
      category: acc.category || 'Accessories',
      color: acc.color || '',
      sell_price: Number(acc.sell_price || 0),
      qty_in_stock: Number(acc.qty_in_stock ?? 0),
      image_url: acc.image_url || null,
    }));

    return NextResponse.json({
      phones: phones ?? [],
      accessories,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to load shop catalog';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
EOF