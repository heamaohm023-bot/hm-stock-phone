'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import {
  Search,
  RefreshCw,
  Plus,
  Minus,
  Pencil,
  Trash2,
  Package,
  CheckCircle2,
  DollarSign,
  ShoppingBag,
  Smartphone,
  Headphones,
  Plug,
  AlertCircle,
  AlertTriangle,
  X,
  Eye,
  EyeOff,
  Download,
  TrendingUp,
} from 'lucide-react';

type StockTab = 'phones' | 'accessories' | 'appliances';
type UnitStatus = 'in_stock' | 'sold' | 'warranty' | 'reserved';
type SortOption = 'newest' | 'price_desc' | 'price_asc' | 'profit_desc';

interface ModelInfo {
  brand: string;
  name: string;
}

interface PhoneUnitRow {
  id: string;
  model_id: string | null;
  imei: string;
  storage: string | null;
  color: string | null;
  color_hex: string | null;
  condition: string | null;
  battery_health: number | null;
  cost_price: number | null;
  sell_price: number | null;
  status: string;
  image_url: string | null;
  notes: string | null;
  models: ModelInfo | ModelInfo[] | null;
}

interface AccessoryRow {
  id: string;
  name: string;
  category: string;
  brand?: string | null;
  color?: string | null;
  cost_price?: number | null;
  sell_price: number;
  quantity: number;
  image_url?: string | null;
  notes?: string | null;
}

const VALID_STATUSES: UnitStatus[] = ['in_stock', 'sold', 'warranty', 'reserved'];
const LOW_STOCK_THRESHOLD = 5;

const STATUS_META: Record<
  UnitStatus,
  {
    label: string;
    badge: string;
    nextStatus: UnitStatus;
    nextLabel: string;
  }
> = {
  in_stock: {
    label: 'ក្នុងស្តុក',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    nextStatus: 'sold',
    nextLabel: 'លក់',
  },
  reserved: {
    label: 'លក់កក់',
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    nextStatus: 'sold',
    nextLabel: 'បញ្ចប់លក់',
  },
  warranty: {
    label: 'ធានា',
    badge: 'bg-sky-50 text-sky-700 border-sky-200',
    nextStatus: 'in_stock',
    nextLabel: 'ដាក់ចូលស្តុក',
  },
  sold: {
    label: 'លក់ហើយ',
    badge: 'bg-slate-100 text-slate-600 border-slate-200',
    nextStatus: 'in_stock',
    nextLabel: 'ដាក់ចូលស្តុក',
  },
};

const COLOR_NAME_TO_HEX: Record<string, string> = {
  black: '#18181b',
  midnight: '#111827',
  silver: '#e5e7eb',
  white: '#f8fafc',
  burgundy: '#6d1b2b',
  red: '#dc2626',
  gold: '#d4af37',
  desert: '#c2a382',
  titanium: '#8e8d8a',
  blue: '#2563eb',
  'natural titanium': '#9a958e',
  'space black': '#27272a',
};

function resolveColorHex(color?: string | null, colorHex?: string | null): string {
  const cleanHex = (colorHex || '').trim();
  if (/^#[0-9a-fA-F]{3,8}$/.test(cleanHex)) return cleanHex;

  const key = (color || '').trim().toLowerCase();
  return COLOR_NAME_TO_HEX[key] || '#cbd5e1';
}

function ColorSwatch({
  color,
  colorHex,
}: {
  color?: string | null;
  colorHex?: string | null;
}) {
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

function normalizeStatus(raw?: string | null): UnitStatus {
  const val = (raw || 'in_stock').trim().toLowerCase();
  if (val === 'sold') return 'sold';
  if (val === 'warranty') return 'warranty';
  if (val === 'reserved' || val === 'pending' || val === 'hold') return 'reserved';
  return 'in_stock';
}

function getModelDisplay(models: PhoneUnitRow['models']): ModelInfo {
  if (!models) return { brand: 'Phone', name: 'Model' };
  if (Array.isArray(models)) return models[0] || { brand: 'Phone', name: 'Model' };
  return models;
}

function isApplianceItem(acc: AccessoryRow): boolean {
  const cat = (acc.category || '').toLowerCase();
  return (
    cat.includes('គ្រឿងបរិក្ខារផ្ទះ') ||
    cat.includes('បរិក្ខារផ្ទះ') ||
    cat.includes('appliance') ||
    cat.includes('home')
  );
}

function formatSupabaseError(err: unknown, fallback: string): string {
  if (err && typeof err === 'object') {
    const e = err as { message?: string; details?: string; hint?: string; code?: string };
    const parts = [e.message, e.details, e.hint].filter(Boolean);
    if (parts.length > 0) return parts.join(' — ');
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export default function StockPage() {
  const [activeTab, setActiveTab] = useState<StockTab>('phones');
  const [units, setUnits] = useState<PhoneUnitRow[]>([]);
  const [accessories, setAccessories] = useState<AccessoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [brandFilter, setBrandFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | UnitStatus>('ALL');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [showCost, setShowCost] = useState(false);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadAllStock = useCallback(async () => {
    setLoading(true);
    try {
      const [phoneRes, accRes] = await Promise.all([
        supabase
          .from('phone_units')
          .select(
            'id, model_id, imei, storage, color, color_hex, condition, battery_health, cost_price, sell_price, status, image_url, notes, models(brand, name)'
          )
          .order('id', { ascending: false }),
        supabase
          .from('accessories')
          .select('id, name, category, brand, color, cost_price, sell_price, quantity, image_url, notes')
          .order('id', { ascending: false }),
      ]);

      if (phoneRes.error) throw phoneRes.error;
      setUnits((phoneRes.data as PhoneUnitRow[]) || []);
      if (!accRes.error && accRes.data) {
        setAccessories(accRes.data as AccessoryRow[]);
      }
    } catch (err: unknown) {
      setBanner({
        type: 'error',
        text: formatSupabaseError(err, 'មិនអាចទាញបញ្ជីស្តុកបានទេ'),
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAllStock();
  }, [loadAllStock]);

  const accessoryOnly = useMemo(
    () => accessories.filter((a) => !isApplianceItem(a)),
    [accessories]
  );

  const applianceOnly = useMemo(
    () => accessories.filter((a) => isApplianceItem(a)),
    [accessories]
  );

  const lowStockCount = useMemo(
    () => accessories.filter((a) => Number(a.quantity || 0) <= LOW_STOCK_THRESHOLD).length,
    [accessories]
  );

  const brands = useMemo(() => {
    const set = new Set<string>();
    for (const u of units) {
      const b = getModelDisplay(u.models).brand?.trim();
      if (b) set.add(b);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [units]);

  const stats = useMemo(() => {
    let inStockCount = 0;
    let soldCount = 0;
    let reservedCount = 0;
    let stockSellValue = 0;
    let stockCostValue = 0;

    for (const u of units) {
      const st = normalizeStatus(u.status);
      if (st === 'in_stock') {
        inStockCount += 1;
        stockSellValue += Number(u.sell_price || 0);
        stockCostValue += Number(u.cost_price || 0);
      } else if (st === 'sold') {
        soldCount += 1;
      } else if (st === 'reserved') {
        reservedCount += 1;
      }
    }

    const totalAccQty = accessoryOnly.reduce((s, a) => s + Number(a.quantity || 0), 0);
    const totalAppQty = applianceOnly.reduce((s, a) => s + Number(a.quantity || 0), 0);

    return {
      totalPhones: units.length,
      inStockCount,
      soldCount,
      reservedCount,
      stockSellValue,
      stockCostValue,
      expectedProfit: stockSellValue - stockCostValue,
      totalAccQty,
      totalAppQty,
    };
  }, [units, accessoryOnly, applianceOnly]);

  const filteredUnits = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = units.filter((u) => {
      const st = normalizeStatus(u.status);
      if (statusFilter !== 'ALL' && st !== statusFilter) return false;

      const model = getModelDisplay(u.models);
      if (brandFilter !== 'ALL' && model.brand !== brandFilter) return false;

      if (!q) return true;
      const hay = [
        model.brand,
        model.name,
        u.imei,
        u.storage || '',
        u.color || '',
        u.condition || '',
        u.notes || '',
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });

    if (sortBy === 'price_desc') {
      return [...list].sort((a, b) => Number(b.sell_price || 0) - Number(a.sell_price || 0));
    }
    if (sortBy === 'price_asc') {
      return [...list].sort((a, b) => Number(a.sell_price || 0) - Number(b.sell_price || 0));
    }
    if (sortBy === 'profit_desc') {
      return [...list].sort((a, b) => {
        const profitA = Number(a.sell_price || 0) - Number(a.cost_price || 0);
        const profitB = Number(b.sell_price || 0) - Number(b.cost_price || 0);
        return profitB - profitA;
      });
    }
    return list;
  }, [units, search, brandFilter, statusFilter, sortBy]);

  const filteredAccList = useMemo(() => {
    const source = activeTab === 'appliances' ? applianceOnly : accessoryOnly;
    const q = search.trim().toLowerCase();
    const list = source.filter((a) => {
      if (lowStockOnly && Number(a.quantity || 0) > LOW_STOCK_THRESHOLD) return false;
      if (!q) return true;
      const hay = [a.name, a.category, a.brand || '', a.color || '', a.notes || '']
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });

    if (sortBy === 'price_desc') {
      return [...list].sort((a, b) => Number(b.sell_price || 0) - Number(a.sell_price || 0));
    }
    if (sortBy === 'price_asc') {
      return [...list].sort((a, b) => Number(a.sell_price || 0) - Number(b.sell_price || 0));
    }
    if (sortBy === 'profit_desc') {
      return [...list].sort((a, b) => {
        const pA = Number(a.sell_price || 0) - Number(a.cost_price || 0);
        const pB = Number(b.sell_price || 0) - Number(b.cost_price || 0);
        return pB - pA;
      });
    }
    return list;
  }, [activeTab, accessoryOnly, applianceOnly, search, lowStockOnly, sortBy]);

  async function handleStatusChange(unit: PhoneUnitRow, nextRaw: string) {
    const nextStatus = normalizeStatus(nextRaw);
    if (!VALID_STATUSES.includes(nextStatus)) return;

    setBusyId(unit.id);
    setBanner(null);

    try {
      const { error } = await supabase
        .from('phone_units')
        .update({ status: nextStatus })
        .eq('id', unit.id);

      if (error) throw error;

      setUnits((prev) =>
        prev.map((row) => (row.id === unit.id ? { ...row, status: nextStatus } : row))
      );
      setBanner({
        type: 'success',
        text: `បានប្ដូរស្ថានភាព IMEI ${unit.imei} ទៅជា «${STATUS_META[nextStatus].label}»`,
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

  async function handleDeletePhone(unit: PhoneUnitRow) {
    if (!window.confirm(`លុប IMEI ${unit.imei} ចេញពីស្តុកមែនទេ?`)) return;

    setBusyId(unit.id);
    setBanner(null);

    try {
      const { error } = await supabase.from('phone_units').delete().eq('id', unit.id);
      if (error) throw error;

      setUnits((prev) => prev.filter((row) => row.id !== unit.id));
      setBanner({ type: 'success', text: `បានលុប IMEI ${unit.imei} រួចរាល់` });
    } catch (err: unknown) {
      setBanner({
        type: 'error',
        text: formatSupabaseError(err, 'មិនអាចលុបបានទេ'),
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleAdjustQty(item: AccessoryRow, delta: number) {
    const nextQty = Math.max(0, Number(item.quantity || 0) + delta);
    if (nextQty === item.quantity) return;

    setBusyId(item.id);
    setBanner(null);

    try {
      const { error } = await supabase
        .from('accessories')
        .update({ quantity: nextQty })
        .eq('id', item.id);

      if (error) throw error;

      setAccessories((prev) =>
        prev.map((row) => (row.id === item.id ? { ...row, quantity: nextQty } : row))
      );
      setBanner({
        type: 'success',
        text: `បានកែចំនួនស្តុក «${item.name}» ទៅ ${nextQty} ដុំ`,
      });
    } catch (err: unknown) {
      setBanner({
        type: 'error',
        text: formatSupabaseError(err, 'មិនអាចកែចំនួនស្តុកបានទេ'),
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteAccessory(item: AccessoryRow) {
    if (!window.confirm(`លុប «${item.name}» ចេញពីស្តុកមែនទេ?`)) return;

    setBusyId(item.id);
    setBanner(null);

    try {
      const { error } = await supabase.from('accessories').delete().eq('id', item.id);
      if (error) throw error;

      setAccessories((prev) => prev.filter((row) => row.id !== item.id));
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

  function handleExportCsv() {
    let csv = '';
    if (activeTab === 'phones') {
      if (filteredUnits.length === 0) return;
      const headers = [
        'Brand',
        'Model',
        'IMEI',
        'Storage',
        'Color',
        'Battery',
        'Cost Price ($)',
        'Sell Price ($)',
        'Profit ($)',
        'Status',
        'Notes',
      ];
      const rows = filteredUnits.map((u) => {
        const model = getModelDisplay(u.models);
        const cost = Number(u.cost_price || 0);
        const sell = Number(u.sell_price || 0);
        const st = normalizeStatus(u.status);
        return [
          model.brand,
          model.name,
          `="${u.imei}"`,
          u.storage || '',
          u.color || '',
          u.battery_health != null ? `${u.battery_health}%` : '',
          cost,
          sell,
          sell - cost,
          STATUS_META[st].label,
          (u.notes || '').replace(/"/g, '""'),
        ]
          .map((v) => `"${v}"`)
          .join(',');
      });
      csv = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    } else {
      if (filteredAccList.length === 0) return;
      const headers = ['Name', 'Category', 'Brand', 'Color', 'Quantity', 'Cost ($)', 'Sell ($)', 'Profit ($)'];
      const rows = filteredAccList.map((a) => {
        const cost = Number(a.cost_price || 0);
        const sell = Number(a.sell_price || 0);
        return [a.name, a.category, a.brand || '', a.color || '', a.quantity, cost, sell, sell - cost]
          .map((v) => `"${v}"`)
          .join(',');
      });
      csv = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    }

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `hm-stock-${activeTab}-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0b1322]">គ្រប់គ្រងស្តុក (Stock)</h1>
          <p className="text-sm text-slate-500">
            គ្រប់គ្រងទូរស័ព្ទ គ្រឿងបន្លាស់ និងគ្រឿងបរិក្ខារផ្ទះរបស់ ហាង ហ៊ា ម៉ៅ
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCost((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition ${
              showCost
                ? 'border-[#d4af37] bg-amber-50 text-[#7a5410]'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {showCost ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            <span>{showCost ? 'លាក់តម្លៃដើម' : 'មើលតម្លៃដើម'}</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            <Download className="h-4 w-4" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={loadAllStock}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span>ធ្វើបច្ចុប្បន្នភាព</span>
          </button>

          <Link
            href="/stock/in"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b1322] border border-[#d4af37]/60 px-4 py-2.5 text-xs font-bold text-[#fceabb] hover:bg-slate-800 transition shadow-xs"
          >
            <Plus className="h-4 w-4 text-[#d4af37]" />
            <span>បន្ថែមទិញចូល</span>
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
            <Package className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">ទូរស័ព្ទ (ក្នុងស្តុក/សរុប)</p>
            <p className="text-xl font-bold text-[#0b1322]">
              {stats.inStockCount} / {stats.totalPhones}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-xl bg-amber-50 flex items-center justify-center text-[#b88b1e]">
            <DollarSign className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">តម្លៃលក់ស្តុកទូរស័ព្ទ</p>
            <p className="text-xl font-bold text-[#b88b1e]">
              ${stats.stockSellValue.toLocaleString()}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
            <TrendingUp className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">
              {showCost ? 'ចំណេញរំពឹងទុក (ទូរស័ព្ទ)' : 'តម្លៃដើម / ចំណេញ'}
            </p>
            <p className="text-xl font-bold text-emerald-700">
              {showCost ? `$${stats.expectedProfit.toLocaleString()}` : '•••••'}
            </p>
            {showCost && (
              <p className="text-[10px] text-slate-400">
                ដើមសរុប: ${stats.stockCostValue.toLocaleString()}
              </p>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs flex items-center gap-3.5">
          <div
            className={`h-11 w-11 rounded-xl flex items-center justify-center ${
              lowStockCount > 0 ? 'bg-red-50 text-red-600' : 'bg-slate-100 text-slate-700'
            }`}
          >
            {lowStockCount > 0 ? (
              <AlertTriangle className="h-5 w-5" />
            ) : (
              <ShoppingBag className="h-5 w-5" />
            )}
          </div>
          <div>
            <p className="text-xs text-slate-500">ជិតអស់ស្តុក (≤{LOW_STOCK_THRESHOLD} ដុំ)</p>
            <p
              className={`text-xl font-bold ${
                lowStockCount > 0 ? 'text-red-600' : 'text-[#0b1322]'
              }`}
            >
              {lowStockCount} មុខ
            </p>
          </div>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="inline-flex flex-wrap rounded-xl bg-white p-1 border border-slate-200/80 shadow-xs gap-1">
        <button
          type="button"
          onClick={() => {
            setActiveTab('phones');
            setLowStockOnly(false);
          }}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition ${
            activeTab === 'phones'
              ? 'bg-[#0b1322] text-[#fceabb]'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Smartphone className="h-3.5 w-3.5" />
          <span>ទូរស័ព្ទ ({units.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('accessories')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition ${
            activeTab === 'accessories'
              ? 'bg-[#0b1322] text-[#fceabb]'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Headphones className="h-3.5 w-3.5" />
          <span>
            គ្រឿងបន្លាស់ ({accessoryOnly.length} មុខ • {stats.totalAccQty} ដុំ)
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('appliances')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition ${
            activeTab === 'appliances'
              ? 'bg-[#0b1322] text-[#fceabb]'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Plug className="h-3.5 w-3.5" />
          <span>
            គ្រឿងបរិក្ខារផ្ទះ ({applianceOnly.length} មុខ • {stats.totalAppQty} ដុំ)
          </span>
        </button>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              activeTab === 'phones'
                ? 'ស្វែងរកតាម IMEI, ម៉ាក, ម៉ូដែល, ទំហំ, ពណ៌ ឬចំណាំ...'
                : 'ស្វែងរកឈ្មោះទំនិញ, ប្រភេទ, ម៉ាក ឬពណ៌...'
            }
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-10 pr-4 py-2.5 text-sm focus:bg-white focus:border-[#d4af37] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeTab === 'phones' && (
            <select
              value={brandFilter}
              onChange={(e) => setBrandFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 focus:border-[#d4af37] focus:outline-none"
            >
              <option value="ALL">គ្រប់ម៉ាក</option>
              {brands.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          )}

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 focus:border-[#d4af37] focus:outline-none"
          >
            <option value="newest">តម្រៀប: ថ្មីបំផុត</option>
            <option value="price_desc">តម្លៃលក់: ថ្លៃ → ថោក</option>
            <option value="price_asc">តម្លៃលក់: ថោក → ថ្លៃ</option>
            <option value="profit_desc">ចំណេញច្រើនបំផុត</option>
          </select>

          {activeTab === 'phones' ? (
            <div className="inline-flex rounded-xl bg-slate-100 p-1">
              {(
                [
                  ['ALL', 'ទាំងអស់'],
                  ['in_stock', 'ក្នុងស្តុក'],
                  ['reserved', 'លក់កក់'],
                  ['sold', 'លក់ហើយ'],
                  ['warranty', 'ធានា'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setStatusFilter(key)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    statusFilter === key
                      ? 'bg-[#0b1322] text-[#fceabb] shadow-xs'
                      : 'text-slate-600 hover:text-[#0b1322]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setLowStockOnly((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                lowStockOnly
                  ? 'border-red-300 bg-red-50 text-red-700'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>មើលតែជិតអស់ (≤{LOW_STOCK_THRESHOLD})</span>
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      {activeTab === 'phones' ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <span className="text-sm font-bold text-[#0b1322]">
              បញ្ជីទូរស័ព្ទ ({filteredUnits.length} គ្រឿង)
            </span>
          </div>

          {loading ? (
            <div className="p-12 text-center text-sm text-slate-500">កំពុងផ្ទុកបញ្ជីស្តុក...</div>
          ) : filteredUnits.length === 0 ? (
            <div className="p-12 text-center text-sm text-slate-500">
              មិនមានទិន្នន័យត្រូវនឹងការស្វែងរក
            </div>
          ) : (
            <>
              {/* Desktop */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50/80 text-[11px] font-semibold uppercase text-slate-500 border-b border-slate-100">
                    <tr>
                      <th className="py-3 px-4">ម៉ូដែល</th>
                      <th className="py-3 px-4">ទំហំ / ពណ៌</th>
                      <th className="py-3 px-4">IMEI</th>
                      <th className="py-3 px-4">ថ្ម</th>
                      {showCost && <th className="py-3 px-4">ដើម / ចំណេញ</th>}
                      <th className="py-3 px-4">តម្លៃលក់</th>
                      <th className="py-3 px-4">ស្ថានភាព</th>
                      <th className="py-3 px-4 text-right">សកម្មភាព</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredUnits.map((unit) => {
                      const model = getModelDisplay(unit.models);
                      const st = normalizeStatus(unit.status);
                      const meta = STATUS_META[st];
                      const isBusy = busyId === unit.id;
                      const cost = Number(unit.cost_price || 0);
                      const sell = Number(unit.sell_price || 0);
                      const profit = sell - cost;

                      return (
                        <tr key={unit.id} className="hover:bg-slate-50/60 transition">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <div className="h-11 w-11 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                                {unit.image_url ? (
                                  <img
                                    src={unit.image_url}
                                    alt={`${model.brand} ${model.name}`}
                                    className="h-full w-full object-contain p-1"
                                  />
                                ) : (
                                  <Smartphone className="h-5 w-5 text-slate-300" />
                                )}
                              </div>
                              <div className="min-w-0">
                                <span className="font-semibold text-[#0b1322] block">
                                  {model.brand} {model.name}
                                </span>
                                {unit.notes && (
                                  <span className="text-[10px] text-slate-400 truncate block max-w-44">
                                    {unit.notes}
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>

                          <td className="py-3 px-4 text-xs text-slate-600">
                            <div className="inline-flex flex-wrap items-center gap-1.5">
                              <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700">
                                {unit.storage || '-'}
                              </span>
                              <ColorSwatch color={unit.color} colorHex={unit.color_hex} />
                            </div>
                          </td>

                          <td className="py-3 px-4 font-mono text-xs text-slate-600">{unit.imei}</td>
                          <td className="py-3 px-4 text-xs text-slate-600">
                            {unit.battery_health != null ? `${unit.battery_health}%` : '-'}
                          </td>
                          {showCost && (
                            <td className="py-3 px-4 text-xs">
                              <p className="text-slate-600">${cost.toLocaleString()}</p>
                              <p
                                className={`text-[11px] font-semibold ${
                                  profit >= 0 ? 'text-emerald-600' : 'text-red-600'
                                }`}
                              >
                                {profit >= 0 ? '+' : ''}${profit.toLocaleString()}
                              </p>
                            </td>
                          )}
                          <td className="py-3 px-4 font-bold text-[#b88b1e]">
                            ${sell.toLocaleString()}
                          </td>
                          <td className="py-3 px-4">
                            <select
                              aria-label="ប្ដូរស្ថានភាព"
                              disabled={isBusy}
                              value={st}
                              onChange={(e) => handleStatusChange(unit, e.target.value)}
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
                                disabled={isBusy}
                                onClick={() => handleStatusChange(unit, meta.nextStatus)}
                                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-amber-50 hover:border-[#d4af37]/60 disabled:opacity-50 transition"
                              >
                                {meta.nextLabel}
                              </button>

                              <Link
                                href={`/stock/in?id=${unit.id}`}
                                title="កែប្រែ"
                                className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:text-[#0b1322] hover:bg-slate-50 transition"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Link>

                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleDeletePhone(unit)}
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
                {filteredUnits.map((unit) => {
                  const model = getModelDisplay(unit.models);
                  const st = normalizeStatus(unit.status);
                  const meta = STATUS_META[st];
                  const isBusy = busyId === unit.id;
                  const cost = Number(unit.cost_price || 0);
                  const sell = Number(unit.sell_price || 0);
                  const profit = sell - cost;

                  return (
                    <div key={unit.id} className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="h-12 w-12 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                            {unit.image_url ? (
                              <img
                                src={unit.image_url}
                                alt={`${model.brand} ${model.name}`}
                                className="h-full w-full object-contain p-1"
                              />
                            ) : (
                              <Smartphone className="h-5 w-5 text-slate-300" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-sm text-[#0b1322] truncate">
                              {model.brand} {model.name}
                            </p>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                              <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700">
                                {unit.storage || '-'}
                              </span>
                              <ColorSwatch color={unit.color} colorHex={unit.color_hex} />
                              {unit.battery_health != null && (
                                <span>• {unit.battery_health}%</span>
                              )}
                            </div>
                            <p className="mt-1 text-[11px] font-mono text-slate-400 truncate">
                              IMEI: {unit.imei}
                            </p>
                            {showCost && (
                              <p className="mt-0.5 text-[11px] text-slate-500">
                                ដើម: ${cost.toLocaleString()} • ចំណេញ:{' '}
                                <span
                                  className={`font-semibold ${
                                    profit >= 0 ? 'text-emerald-600' : 'text-red-600'
                                  }`}
                                >
                                  {profit >= 0 ? '+' : ''}${profit.toLocaleString()}
                                </span>
                              </p>
                            )}
                          </div>
                        </div>

                        <select
                          aria-label="ប្ដូរស្ថានភាព"
                          disabled={isBusy}
                          value={st}
                          onChange={(e) => handleStatusChange(unit, e.target.value)}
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
                          ${sell.toLocaleString()}
                        </span>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleStatusChange(unit, meta.nextStatus)}
                            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
                          >
                            {meta.nextLabel}
                          </button>
                          <Link
                            href={`/stock/in?id=${unit.id}`}
                            className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600"
                            aria-label="កែប្រែ"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Link>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDeletePhone(unit)}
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
      ) : (
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <span className="text-sm font-bold text-[#0b1322]">
              {activeTab === 'appliances' ? 'បញ្ជីគ្រឿងបរិក្ខារផ្ទះ' : 'បញ្ជីគ្រឿងបន្លាស់'} (
              {filteredAccList.length} មុខ)
            </span>
          </div>

          {loading ? (
            <div className="p-12 text-center text-sm text-slate-500">កំពុងផ្ទុកបញ្ជីស្តុក...</div>
          ) : filteredAccList.length === 0 ? (
            <div className="p-12 text-center text-sm text-slate-500">
              មិនមានទិន្នន័យត្រូវនឹងការស្វែងរក
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50/80 text-[11px] font-semibold uppercase text-slate-500 border-b border-slate-100">
                  <tr>
                    <th className="py-3 px-4">ឈ្មោះទំនិញ</th>
                    <th className="py-3 px-4">ប្រភេទ / ពណ៌</th>
                    {showCost && <th className="py-3 px-4">ដើម / ចំណេញ</th>}
                    <th className="py-3 px-4">តម្លៃលក់</th>
                    <th className="py-3 px-4">ចំនួនស្តុក</th>
                    <th className="py-3 px-4 text-right">សកម្មភាព</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAccList.map((item) => {
                    const isBusy = busyId === item.id;
                    const qty = Number(item.quantity || 0);
                    const isOut = qty <= 0;
                    const isLow = qty > 0 && qty <= LOW_STOCK_THRESHOLD;
                    const cost = Number(item.cost_price || 0);
                    const sell = Number(item.sell_price || 0);
                    const profit = sell - cost;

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
                              ) : activeTab === 'appliances' ? (
                                <Plug className="h-5 w-5 text-slate-300" />
                              ) : (
                                <Headphones className="h-5 w-5 text-slate-300" />
                              )}
                            </div>
                            <div>
                              <p className="font-semibold text-[#0b1322]">{item.name}</p>
                              {item.brand && (
                                <p className="text-[11px] text-slate-400">{item.brand}</p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">
                          {item.category}
                          {item.color ? ` • ${item.color}` : ''}
                        </td>
                        {showCost && (
                          <td className="py-3 px-4 text-xs">
                            <p className="text-slate-600">${cost.toLocaleString()}</p>
                            <p
                              className={`text-[11px] font-semibold ${
                                profit >= 0 ? 'text-emerald-600' : 'text-red-600'
                              }`}
                            >
                              {profit >= 0 ? '+' : ''}${profit.toLocaleString()}
                            </p>
                          </td>
                        )}
                        <td className="py-3 px-4 font-bold text-[#b88b1e]">
                          ${sell.toLocaleString()}
                        </td>
                        <td className="py-3 px-4">
                          <div className="inline-flex items-center gap-2">
                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                                isOut
                                  ? 'bg-red-100 text-red-700 border-red-200'
                                  : isLow
                                  ? 'bg-amber-50 text-amber-800 border-amber-300'
                                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              }`}
                            >
                              {qty} ដុំ
                            </span>
                            {isOut && (
                              <span className="text-[10px] font-bold text-red-600">អស់ស្តុក</span>
                            )}
                            {isLow && (
                              <span className="text-[10px] font-bold text-amber-700">
                                ជិតអស់
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              disabled={isBusy || qty <= 0}
                              onClick={() => handleAdjustQty(item, -1)}
                              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                              title="ដក 1 ដុំ"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleAdjustQty(item, 1)}
                              className="rounded-lg bg-[#0b1322] p-1.5 text-[#fceabb] hover:bg-slate-800 disabled:opacity-40"
                              title="បន្ថែម 1 ដុំ"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDeleteAccessory(item)}
                              title="លុប"
                              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 disabled:opacity-50"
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
          )}
        </div>
      )}
    </div>
  );
}