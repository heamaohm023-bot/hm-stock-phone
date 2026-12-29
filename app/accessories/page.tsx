'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import {
  Search,
  RefreshCw,
  Plus,
  Pencil,
  Trash2,
  Plug,
  CheckCircle2,
  DollarSign,
  AlertTriangle,
  Copy,
  Check,
  Minus,
  AlertCircle,
  X,
} from 'lucide-react';

type AccessoryStatus = 'in_stock' | 'sold' | 'reserved' | 'warranty';
type KindFilter = 'ALL' | 'ACCESSORY' | 'APPLIANCE';

interface AccessoryRow {
  id: string;
  sku: string | null;
  name: string;
  brand: string | null;
  category: string | null;
  color: string | null;
  color_hex: string | null;
  cost_price: number | null;
  sell_price: number | null;
  stock_qty: number | null;
  status: string | null;
  image_url: string | null;
  notes: string | null;
}

const VALID_STATUSES: AccessoryStatus[] = ['in_stock', 'reserved', 'warranty', 'sold'];

const STATUS_META: Record<AccessoryStatus, { label: string; badge: string }> = {
  in_stock: {
    label: 'ក្នុងស្តុក',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  reserved: {
    label: 'លក់កក់',
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  warranty: {
    label: 'ធានា',
    badge: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  sold: {
    label: 'លក់ហើយ',
    badge: 'bg-slate-100 text-slate-600 border-slate-200',
  },
};

const APPLIANCE_COLOR_HEX: Record<string, string> = {
  white: '#ffffff',
  'matte black': '#171717',
  black: '#18181b',
  'stainless steel': '#94a3b8',
  cream: '#fff7ed',
  grey: '#64748b',
  gray: '#64748b',
  'champagne gold': '#fcd34d',
  'mint green': '#6ee7b7',
  navy: '#1e3a8a',
  silver: '#cbd5e1',
  burgundy: '#6e1d33',
};

function normalizeStatus(raw?: string | null): AccessoryStatus {
  const val = (raw || 'in_stock').trim().toLowerCase();
  if (val === 'sold') return 'sold';
  if (val === 'warranty') return 'warranty';
  if (val === 'reserved' || val === 'pending' || val === 'hold') return 'reserved';
  return 'in_stock';
}

function resolveColorHex(color?: string | null, colorHex?: string | null): string {
  const cleanHex = (colorHex || '').trim();
  if (/^#[0-9a-fA-F]{3,8}$/.test(cleanHex)) return cleanHex;
  const key = (color || '').trim().toLowerCase();
  return APPLIANCE_COLOR_HEX[key] || '#cbd5e1';
}

function ColorSwatch({ color, colorHex }: { color?: string | null; colorHex?: string | null }) {
  const hex = resolveColorHex(color, colorHex);
  const label = (color || '').trim() || hex.toUpperCase();

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700">
      <span
        className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/20 shadow-inner"
        style={{ backgroundColor: hex }}
        title={hex}
      />
      <span>{label}</span>
    </span>
  );
}

function isApplianceItem(item: AccessoryRow): boolean {
  const cat = (item.category || '').trim().toLowerCase();
  if (cat === 'home_appliance' || cat === 'appliance' || cat === 'appliances') {
    return true;
  }
  return (item.notes || '').includes('ប្រភេទ:');
}

function extractSubcategory(item: AccessoryRow): string {
  if (item.notes) {
    const match = item.notes
      .split('|')
      .map((s) => s.trim())
      .find((p) => p.startsWith('ប្រភេទ:'));
    if (match) return match.replace('ប្រភេទ:', '').trim();
  }
  return isApplianceItem(item) ? 'គ្រឿងបរិក្ខារផ្ទះ' : 'គ្រឿងបន្លាស់';
}

function formatSupabaseError(err: unknown, fallback: string): string {
  if (err && typeof err === 'object') {
    const e = err as { message?: string; details?: string; hint?: string };
    const parts = [e.message, e.details, e.hint].filter(Boolean);
    if (parts.length > 0) return parts.join(' — ');
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export default function AccessoriesPage() {
  const [items, setItems] = useState<AccessoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [kindFilter, setKindFilter] = useState<KindFilter>('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('accessories')
        .select(
          'id, sku, name, brand, category, color, color_hex, cost_price, sell_price, stock_qty, status, image_url, notes'
        )
        .order('created_at', { ascending: false });

      if (error) throw error;
      setItems((data as AccessoryRow[]) || []);
    } catch (err: unknown) {
      setBanner({
        type: 'error',
        text: formatSupabaseError(err, 'មិនអាចទាញបញ្ជីគ្រឿងបន្លាស់ និងគ្រឿងបរិក្ខារផ្ទះបានទេ'),
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const subcategories = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) {
      set.add(extractSubcategory(item));
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [items]);

  const stats = useMemo(() => {
    let totalQty = 0;
    let lowStockCount = 0;
    let totalValue = 0;

    for (const item of items) {
      const qty = Math.max(0, Number(item.stock_qty ?? 0));
      const sell = Number(item.sell_price ?? 0);
      totalQty += qty;
      if (qty <= 2) lowStockCount += 1;
      if (normalizeStatus(item.status) !== 'sold') totalValue += qty * sell;
    }

    return {
      modelsCount: items.length,
      totalQty,
      lowStockCount,
      totalValue,
    };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      const isAppliance = isApplianceItem(item);
      if (kindFilter === 'APPLIANCE' && !isAppliance) return false;
      if (kindFilter === 'ACCESSORY' && isAppliance) return false;

      const qty = Math.max(0, Number(item.stock_qty ?? 0));
      if (lowStockOnly && qty > 2) return false;

      const sub = extractSubcategory(item);
      if (categoryFilter !== 'ALL' && sub !== categoryFilter) return false;

      if (!q) return true;
      const hay = [
        item.name,
        item.brand || '',
        item.sku || '',
        item.color || '',
        sub,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [items, search, kindFilter, categoryFilter, lowStockOnly]);

  async function handleQuickSellOne(item: AccessoryRow) {
    const currentQty = Math.max(0, Number(item.stock_qty ?? 0));
    if (currentQty <= 0) return;

    const nextQty = currentQty - 1;
    const nextStatus: AccessoryStatus = nextQty === 0 ? 'sold' : normalizeStatus(item.status);

    setBusyId(item.id);
    setBanner(null);

    try {
      const { error } = await supabase
        .from('accessories')
        .update({ stock_qty: nextQty, status: nextStatus })
        .eq('id', item.id);

      if (error) throw error;

      setItems((prev) =>
        prev.map((row) =>
          row.id === item.id ? { ...row, stock_qty: nextQty, status: nextStatus } : row
        )
      );
      setBanner({
        type: 'success',
        text: `បានកាត់ស្តុក -1 លើ «${item.name}» (នៅសល់ ${nextQty} គ្រឿង)`,
      });
    } catch (err: unknown) {
      setBanner({
        type: 'error',
        text: formatSupabaseError(err, 'កាត់ស្តុកមិនបានសម្រេច'),
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleStatusChange(item: AccessoryRow, nextRaw: string) {
    const nextStatus = normalizeStatus(nextRaw);
    setBusyId(item.id);
    setBanner(null);

    try {
      const { error } = await supabase
        .from('accessories')
        .update({ status: nextStatus })
        .eq('id', item.id);

      if (error) throw error;

      setItems((prev) =>
        prev.map((row) => (row.id === item.id ? { ...row, status: nextStatus } : row))
      );
      setBanner({
        type: 'success',
        text: `បានប្ដូរស្ថានភាព «${item.name}» ទៅជា «${STATUS_META[nextStatus].label}»`,
      });
    } catch (err: unknown) {
      setBanner({
        type: 'error',
        text: formatSupabaseError(err, 'ប្ដូរស្ថានភាពមិនបានសម្រេច'),
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleCopySku(item: AccessoryRow) {
    const code = (item.sku || '').trim();
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 1800);
    } catch {
      setBanner({ type: 'error', text: 'មិនអាចចម្លង SKU បានទេ' });
    }
  }

  async function handleDelete(item: AccessoryRow) {
    if (!window.confirm(`លុប «${item.name}» ចេញពីបញ្ជីមែនទេ?`)) return;

    setBusyId(item.id);
    setBanner(null);

    try {
      const { error } = await supabase.from('accessories').delete().eq('id', item.id);
      if (error) throw error;

      setItems((prev) => prev.filter((row) => row.id !== item.id));
      setBanner({ type: 'success', text: `បានលុប «${item.name}» រួចរាល់` });
    } catch (err: unknown) {
      setBanner({
        type: 'error',
        text: formatSupabaseError(err, 'មិនអាចលុបបានទេ'),
      });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0b1322]">
            គ្រឿងបន្លាស់ និងគ្រឿងបរិក្ខារផ្ទះ
          </h1>
          <p className="text-sm text-slate-500">
            គ្រប់គ្រងស្តុក SKU ពណ៌ និងការកាត់ស្តុករហ័សសម្រាប់ ហាង ហ៊ា ម៉ៅ
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadItems}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span>ធ្វើបច្ចុប្បន្នភាព</span>
          </button>

          <Link
            href="/stock/in?type=appliance"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b1322] border border-[#d4af37]/60 px-4 py-2.5 text-xs font-bold text-[#fceabb] hover:bg-slate-800 transition shadow-xs"
          >
            <Plus className="h-4 w-4 text-[#d4af37]" />
            <span>បន្ថែមគ្រឿងបន្លាស់ / គ្រឿងផ្ទះ</span>
          </Link>
        </div>
      </div>

      {/* Banner */}
      {banner && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium ${
            banner.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {banner.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span className="break-words">{banner.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="rounded-lg p-1 hover:bg-black/5 shrink-0"
            aria-label="បិទ"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-xl bg-amber-50 border border-[#d4af37]/30 flex items-center justify-center text-[#b88b1e]">
            <Plug className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">មុខទំនិញសរុប</p>
            <p className="text-xl font-bold text-[#0b1322]">{stats.modelsCount} មុខ</p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">ចំនួនស្តុកសរុប</p>
            <p className="text-xl font-bold text-[#0b1322]">{stats.totalQty} គ្រឿង</p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-xl bg-orange-50 flex items-center justify-center text-orange-600">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">ស្តុកជិតអស់ (≤ 2)</p>
            <p className="text-xl font-bold text-orange-600">{stats.lowStockCount} មុខ</p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-xl bg-amber-50 flex items-center justify-center text-[#b88b1e]">
            <DollarSign className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">តម្លៃលក់សរុប</p>
            <p className="text-xl font-bold text-[#b88b1e]">
              ${stats.totalValue.toLocaleString()}
            </p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="flex flex-col sm:flex-row gap-3 flex-1">
          <div className="inline-flex rounded-xl bg-slate-100 p-1 shrink-0">
            {(
              [
                ['ALL', 'ទាំងអស់'],
                ['ACCESSORY', 'គ្រឿងបន្លាស់'],
                ['APPLIANCE', 'គ្រឿងបរិក្ខារផ្ទះ'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setKindFilter(key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  kindFilter === key
                    ? 'bg-[#0b1322] text-[#fceabb] shadow-xs'
                    : 'text-slate-600 hover:text-[#0b1322]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ស្វែងរកតាមឈ្មោះ, SKU, ម៉ាក ឬពណ៌..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-10 pr-4 py-2.5 text-sm focus:bg-white focus:border-[#d4af37] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 focus:border-[#d4af37] focus:outline-none"
          >
            <option value="ALL">គ្រប់ប្រភេទរង</option>
            {subcategories.map((sub) => (
              <option key={sub} value={sub}>
                {sub}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setLowStockOnly((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
              lowStockOnly
                ? 'border-orange-300 bg-orange-50 text-orange-800'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5 text-orange-500" />
            <span>ស្តុកជិតអស់</span>
          </button>
        </div>
      </div>

      {/* Table (Desktop) + Cards (Mobile) */}
      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <span className="text-sm font-bold text-[#0b1322]">
            បញ្ជីគ្រឿងបន្លាស់ និងគ្រឿងបរិក្ខារផ្ទះ ({filteredItems.length} មុខ)
          </span>
        </div>

        {loading ? (
          <div className="p-12 text-center text-sm text-slate-500">កំពុងផ្ទុកបញ្ជី...</div>
        ) : filteredItems.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            មិនមានទិន្នន័យត្រូវនឹងការស្វែងរកទេ
          </div>
        ) : (
          <>
            {/* Desktop */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50/80 text-[11px] font-semibold uppercase text-slate-500 border-b border-slate-100">
                  <tr>
                    <th className="py-3 px-4">ទំនិញ</th>
                    <th className="py-3 px-4">SKU</th>
                    <th className="py-3 px-4">ពណ៌</th>
                    <th className="py-3 px-4">ស្តុក</th>
                    <th className="py-3 px-4">តម្លៃលក់</th>
                    <th className="py-3 px-4">ស្ថានភាព</th>
                    <th className="py-3 px-4 text-right">សកម្មភាព</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredItems.map((item) => {
                    const qty = Math.max(0, Number(item.stock_qty ?? 0));
                    const isLowStock = qty <= 2;
                    const st = normalizeStatus(item.status);
                    const meta = STATUS_META[st];
                    const isBusy = busyId === item.id;
                    const sub = extractSubcategory(item);

                    return (
                      <tr key={item.id} className="hover:bg-slate-50/60 transition">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div className="h-11 w-11 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                              {item.image_url ? (
                                <img
                                  src={item.image_url}
                                  alt={item.name}
                                  className="h-full w-full object-contain p-1"
                                />
                              ) : (
                                <Plug className="h-5 w-5 text-slate-300" />
                              )}
                            </div>
                            <div>
                              <p className="font-semibold text-[#0b1322]">
                                {item.brand ? `${item.brand} ` : ''}
                                {item.name}
                              </p>
                              <p className="text-[11px] text-slate-400">{sub}</p>
                            </div>
                          </div>
                        </td>

                        <td className="py-3 px-4">
                          {item.sku ? (
                            <button
                              type="button"
                              onClick={() => handleCopySku(item)}
                              title="ចម្លង SKU"
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-xs text-slate-700 hover:bg-amber-50 hover:border-[#d4af37]/60 transition"
                            >
                              <span>{item.sku}</span>
                              {copiedId === item.id ? (
                                <Check className="h-3.5 w-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="h-3.5 w-3.5 text-slate-400" />
                              )}
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>

                        <td className="py-3 px-4">
                          <ColorSwatch color={item.color} colorHex={item.color_hex} />
                        </td>

                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                              isLowStock
                                ? 'border-orange-300 bg-orange-50 text-orange-700'
                                : 'border-slate-200 bg-slate-50 text-[#0b1322]'
                            }`}
                          >
                            {isLowStock && <AlertTriangle className="h-3 w-3" />}
                            {qty} គ្រឿង
                          </span>
                        </td>

                        <td className="py-3 px-4 font-bold text-[#b88b1e]">
                          ${Number(item.sell_price ?? 0).toLocaleString()}
                        </td>

                        <td className="py-3 px-4">
                          <select
                            aria-label="ប្ដូរស្ថានភាព"
                            disabled={isBusy}
                            value={st}
                            onChange={(e) => handleStatusChange(item, e.target.value)}
                            className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold focus:outline-none disabled:opacity-50 ${meta.badge}`}
                          >
                            {VALID_STATUSES.map((key) => (
                              <option key={key} value={key} className="bg-white text-slate-800">
                                {STATUS_META[key].label}
                              </option>
                            ))}
                          </select>
                        </td>

                        <td className="py-3 px-4">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              disabled={isBusy || qty <= 0}
                              onClick={() => handleQuickSellOne(item)}
                              title="កាត់ស្តុក -1"
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-amber-50 hover:border-[#d4af37]/60 disabled:opacity-40 transition"
                            >
                              <Minus className="h-3.5 w-3.5" />
                              <span>1</span>
                            </button>

                            <Link
                              href={`/stock/in?id=${item.id}&type=appliance`}
                              title="កែប្រែ"
                              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:text-[#0b1322] hover:bg-slate-50 transition"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Link>

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDelete(item)}
                              title="លុប"
                              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 disabled:opacity-50 transition"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile */}
            <div className="md:hidden divide-y divide-slate-100">
              {filteredItems.map((item) => {
                const qty = Math.max(0, Number(item.stock_qty ?? 0));
                const isLowStock = qty <= 2;
                const st = normalizeStatus(item.status);
                const meta = STATUS_META[st];
                const isBusy = busyId === item.id;
                const sub = extractSubcategory(item);

                return (
                  <div key={item.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-12 w-12 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                          {item.image_url ? (
                            <img
                              src={item.image_url}
                              alt={item.name}
                              className="h-full w-full object-contain p-1"
                            />
                          ) : (
                            <Plug className="h-5 w-5 text-slate-300" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-sm text-[#0b1322] truncate">
                            {item.brand ? `${item.brand} ` : ''}
                            {item.name}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700">
                              {sub}
                            </span>
                            <ColorSwatch color={item.color} colorHex={item.color_hex} />
                          </div>
                          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-bold ${
                                isLowStock
                                  ? 'border-orange-300 bg-orange-50 text-orange-700'
                                  : 'border-slate-200 bg-slate-50 text-[#0b1322]'
                              }`}
                            >
                              {isLowStock && <AlertTriangle className="h-3 w-3" />}
                              {qty} គ្រឿង
                            </span>
                            {item.sku && (
                              <button
                                type="button"
                                onClick={() => handleCopySku(item)}
                                className="inline-flex items-center gap-1 font-mono text-slate-500"
                              >
                                <span>{item.sku}</span>
                                <Copy className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      <select
                        aria-label="ប្ដូរស្ថានភាព"
                        disabled={isBusy}
                        value={st}
                        onChange={(e) => handleStatusChange(item, e.target.value)}
                        className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-semibold focus:outline-none disabled:opacity-50 ${meta.badge}`}
                      >
                        {VALID_STATUSES.map((key) => (
                          <option key={key} value={key} className="bg-white text-slate-800">
                            {STATUS_META[key].label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-base font-bold text-[#b88b1e]">
                        ${Number(item.sell_price ?? 0).toLocaleString()}
                      </span>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isBusy || qty <= 0}
                          onClick={() => handleQuickSellOne(item)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-40"
                        >
                          <Minus className="h-3.5 w-3.5" />
                          <span>1</span>
                        </button>
                        <Link
                          href={`/stock/in?id=${item.id}&type=appliance`}
                          className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600"
                          aria-label="កែប្រែ"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Link>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDelete(item)}
                          className="rounded-lg border border-slate-200 bg-white p-2 text-red-500"
                          aria-label="លុប"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}