import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { requireAdminAuth, requireStaffAuth } from '@/lib/auth-server';

const BASE_SELECT =
  'id, imei, storage, color, condition, battery_health, cost_price, sell_price, status, image_url, notes, created_at';

type PhoneModelInfo = {
  brand: string;
  name: string;
  image_url?: string | null;
};

type PhoneUnitRow = Record<string, unknown> & {
  cost_price?: number | null;
  models?: PhoneModelInfo | PhoneModelInfo[] | null;
};

function getSupabaseServerClient(preferServiceRole = false) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = preferServiceRole
    ? process.env.SUPABASE_SERVICE_ROLE_KEY
    : process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) return null;
  return createClient(url, key);
}

export async function GET(req: Request) {
  try {
    const auth = await requireStaffAuth(req);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const supabase = getSupabaseServerClient(false);
    if (!supabase) {
      return NextResponse.json({ error: 'Missing Supabase env' }, { status: 500 });
    }

    let rows: PhoneUnitRow[] = [];

    const joined = await supabase
      .from('phone_units')
      .select(`${BASE_SELECT}, models(brand, name, image_url)`)
      .order('created_at', { ascending: false });

    if (joined.error) {
      // Fallback ប្រសិនបើ PostgREST join models បរាជ័យ
      const fallback = await supabase
        .from('phone_units')
        .select(BASE_SELECT)
        .order('created_at', { ascending: false });

      if (fallback.error) {
        return NextResponse.json({ error: fallback.error.message }, { status: 500 });
      }

      rows = ((fallback.data ?? []) as unknown as PhoneUnitRow[]).map((item) => ({
        ...item,
        models: null,
      }));
    } else {
      rows = (joined.data ?? []) as unknown as PhoneUnitRow[];
    }

    const authMeta = auth as { isAdmin?: boolean; role?: string };
    const isAdminUser = authMeta.isAdmin === true || authMeta.role === 'admin';

    const safeRows = rows.map((row) => {
      if (isAdminUser) return row;
      const { cost_price: _cost, ...rest } = row;
      return rest;
    });

    return NextResponse.json({ data: safeRows, units: safeRows });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to load stock';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const auth = await requireAdminAuth(req);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const id = new URL(req.url).searchParams.get('id')?.trim();
    if (!id) {
      return NextResponse.json({ error: 'Missing id' }, { status: 400 });
    }

    const supabase = getSupabaseServerClient(true);
    if (!supabase) {
      return NextResponse.json({ error: 'Missing Supabase service key' }, { status: 500 });
    }

    const { error } = await supabase.from('phone_units').delete().eq('id', id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to delete stock';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}