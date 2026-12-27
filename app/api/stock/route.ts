import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { requireStaffAuth } from '@/lib/auth-server';

export async function GET(req: Request) {
  try {
    const auth = await requireStaffAuth(req);
    if (!auth.ok) {
      return NextResponse.json(
        { error: auth.error },
        { status: auth.status }
      );
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key =
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!url || !key) {
      return NextResponse.json({ error: 'Missing Supabase env' }, { status: 500 });
    }

    const supabase = createClient(url, key);
    const { data, error } = await supabase
      .from('phone_units')
      .select(
        'id, imei, storage, color, condition, battery_health, cost_price, sell_price, status, image_url, notes, created_at, models(brand, name, image_url)'
      )
      .order('created_at', { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ data: data ?? [] });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to load stock';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}