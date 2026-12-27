import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { requireStaffAuth } from '@/lib/auth-server';

function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error('Missing Supabase env variables');
  }
  return createClient(url, key);
}

// ទាញបញ្ជីម៉ូដែល (GET /api/stock-in)
export async function GET() {
  try {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from('models')
      .select('id, brand, name')
      .order('brand', { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ data: data ?? [] });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to load models';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// រក្សាទុកទូរស័ព្ទចូលស្តុក (POST /api/stock-in)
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
      selectedModelId,
      brand,
      modelName,
      imei,
      storage,
      color,
      condition,
      batteryHealth,
      costPrice,
      sellPrice,
      imageUrl,
      notes,
    } = body;

    if (!brand || !modelName || !imei) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const supabase = getSupabase();
    let modelId = selectedModelId;
    let createdModel: { id: string; brand: string; name: string } | null = null;

    if (!modelId) {
      const { data: existingModel } = await supabase
        .from('models')
        .select('id')
        .eq('brand', brand)
        .eq('name', modelName)
        .maybeSingle();

      if (existingModel?.id) {
        modelId = existingModel.id;
      } else {
        const { data: newModel, error: modelError } = await supabase
          .from('models')
          .insert({ brand, name: modelName })
          .select('id, brand, name')
          .single();

        if (modelError || !newModel) {
          return NextResponse.json(
            { error: modelError?.message || 'មិនអាចបង្កើតម៉ូដែលទូរស័ព្ទបានទេ' },
            { status: 500 }
          );
        }
        modelId = newModel.id;
        createdModel = newModel;
      }
    }

    const { error: insertError } = await supabase.from('phone_units').insert({
      model_id: modelId,
      imei,
      storage: storage || '256GB',
      color: color || '-',
      condition,
      battery_health: batteryHealth !== '' && batteryHealth !== null ? Number(batteryHealth) : null,
      cost_price: Number(costPrice || 0),
      sell_price: Number(sellPrice || 0),
      status: 'in_stock',
      image_url: imageUrl || null,
      notes: notes || null,
    });

    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, createdModel });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to save stock';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}