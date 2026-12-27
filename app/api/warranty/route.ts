import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const q = (searchParams.get('q') || '').trim();

    if (!q) {
      return NextResponse.json({ success: true, data: [] });
    }

    // 1. ស្វែងរកតាម phone_units.imei
    const { data: unitMatches } = await supabase
      .from('phone_units')
      .select(`
        id,
        imei,
        storage,
        color,
        sell_price,
        status,
        models ( brand, name )
      `)
      .ilike('imei', `%${q}%`)
      .limit(10);

    const matchedSaleIds = new Set<string>();

    if (unitMatches && unitMatches.length > 0) {
      const unitIds = unitMatches.map((u) => u.id);
      const { data: siMatches } = await supabase
        .from('sale_items')
        .select('sale_id')
        .in('phone_unit_id', unitIds);

      (siMatches || []).forEach((row) => {
        if (row.sale_id) matchedSaleIds.add(row.sale_id);
      });
    }

    // 2. ស្វែងរកតាម invoice_no, customer_phone, customer_name ក្នុង sales
    const { data: directSales } = await supabase
      .from('sales')
      .select('id')
      .or(`invoice_no.ilike.%${q}%,customer_phone.ilike.%${q}%,customer_name.ilike.%${q}%`)
      .limit(10);

    (directSales || []).forEach((s) => matchedSaleIds.add(s.id));

    if (matchedSaleIds.size === 0) {
      return NextResponse.json({ success: true, data: [] });
    }

    // 3. ទាញព័ត៌មានលម្អិតនៃ sales + sale_items + phone_units + models
    const { data: salesData, error } = await supabase
      .from('sales')
      .select(`
        id,
        invoice_no,
        customer_name,
        customer_phone,
        total_amount,
        discount,
        payment_method,
        created_at,
        sale_items (
          id,
          sell_price,
          phone_units (
            id,
            imei,
            storage,
            color,
            sell_price,
            models ( brand, name )
          )
        )
      `)
      .in('id', Array.from(matchedSaleIds))
      .order('created_at', { ascending: false });

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, data: salesData || [] });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'មានបញ្ហាក្នុងការស្វែងរក';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
