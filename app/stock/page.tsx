'use client';

import { useEffect, useState, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { fetchWithRetry } from '@/lib/fetchWithRetry';
import { useAuthRole } from '@/lib/useAuthRole';
import {
  Search,
  Smartphone,
  PlusCircle,
  RefreshCw,
  Trash2,
  CheckCircle2,
  Package,
  ShoppingBag,
  Pencil,
  X,
  Upload,
  Image as ImageIcon,
  AlertTriangle,
  Eye,
  EyeOff,
  DollarSign,
  BatteryCharging,
} from 'lucide-react';

interface PhoneUnit {
  id: string;
  imei: string;
  storage: string;
  color: string;
  condition?: string;
  battery_health?: number | null;
  cost_price?: number | null;
  sell_price: number;
  status: string;
  image_url?: string | null;
  notes?: string | null;
  created_at: string;
  models: { brand: string; name: string; image_url?: string | null } | null;
}

type StatusFilter = 'all' | 'in_stock' | 'sold' | 'hidden';

const STOCK_CACHE_KEY = 'hm_stock_phone_units_v1';

function getPhonePreviewSrc(phone: PhoneUnit): string {
  return (phone.image_url || phone.models?.image_url || '').trim();
}

async function getStaffAuthHeaders(): Promise<HeadersInit> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export default function StockPage() {
  const { isAdmin } = useAuthRole();
  const [phones, setPhones] = useState<PhoneUnit[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [brandFilter, setBrandFilter] = useState<string>('ទាំងអស់');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [usingCache, setUsingCache] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error' | 'warning';
    text: string;
    canRetry?: boolean;
  } | null>(null);

  // Edit Modal state
  const [editingPhone, setEditingPhone] = useState<PhoneUnit | null>(null);
  const [editStorage, setEditStorage] = useState('256GB');
  const [editColor, setEditColor] = useState('');
  const [editBattery, setEditBattery] = useState('');
  const [editCostPrice, setEditCostPrice] = useState('');
  const [editSellPrice, setEditSellPrice] = useState('');
  const [editStatus, setEditStatus] = useState('in_stock');
  const [editImageUrl, setEditImageUrl] = useState('');
  const [editImageBroken, setEditImageBroken] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);

  const loadStock = useCallback(async () => {
    setLoading(true);
    setFeedback(null);

    const res = await fetchWithRetry<PhoneUnit[]>(
      async () => {
        const authHeaders = await getStaffAuthHeaders();
        const response = await fetch('/api/stock', {
          headers: authHeaders,
          cache: 'no-store',
        });

        const json = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(json?.error || `HTTP ${response.status}`);
        }

        const list = json?.data ?? json?.units ?? [];
        return Array.isArray(list) ? (list as PhoneUnit[]) : [];
      },
      { retries: 2, baseDelayMs: 700, cacheKey: STOCK_CACHE_KEY }
    );

    if (res.data) {
      setPhones(res.data);
      setUsingCache(res.fromCache);
      if (res.fromCache) {
        setFeedback({
          type: 'warning',
          text: 'កំពុងបង្ហាញទិន្នន័យចុងក្រោយពីម៉ាស៊ីន (បណ្ដាញមានបញ្ហា)',
          canRetry: true,
        });
      }
    } else {
      setUsingCache(false);
      setFeedback({
        type: 'error',
        text: res.error || 'មិនអាចទាញទិន្នន័យស្តុកបានទេ',
        canRetry: true,
      });
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    loadStock();
  }, [loadStock]);

  function openEditModal(phone: PhoneUnit) {
    setEditingPhone(phone);
    setEditStorage(phone.storage || '256GB');
    setEditColor(phone.color || '');
    setEditBattery(
      phone.battery_health !== null && phone.battery_health !== undefined
        ? String(phone.battery_health)
        : ''
    );
    setEditCostPrice(
      phone.cost_price !== null && phone.cost_price !== undefined ? String(phone.cost_price) : ''
    );
    setEditSellPrice(String(phone.sell_price ?? ''));
    setEditStatus(phone.status || 'in_stock');
    setEditImageUrl(phone.image_url || phone.models?.image_url || '');
    setEditImageBroken(false);
  }

  async function handleEditImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingImage(true);
    setEditImageBroken(false);
    setFeedback(null);

    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `phone-${Date.now()}-${Math.random().toString(36).slice(2)}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('phones')
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from('phones').getPublicUrl(fileName);
      setEditImageUrl(data.publicUrl);
      setFeedback({ type: 'success', text: 'Upload រូបភាពថ្មីរួចរាល់!' });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'មិនអាច Upload រូបភាពបានទេ';
      setFeedback({ type: 'error', text: msg });
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingPhone) return;

    setSavingEdit(true);
    setFeedback(null);

    const payload: Record<string, unknown> = {
      storage: editStorage.trim() || '256GB',
      color: editColor.trim() || '-',
      battery_health: editBattery === '' ? null : Number(editBattery),
      sell_price: Number(editSellPrice || 0),
      status: editStatus,
      image_url: editImageUrl.trim() || null,
    };

    if (isAdmin) {
      payload.cost_price = editCostPrice === '' ? 0 : Number(editCostPrice);
    }

    const { error } = await supabase
      .from('phone_units')
      .update(payload)
      .eq('id', editingPhone.id);

    if (error) {
      setFeedback({ type: 'error', text: error.message });
    } else {
      setFeedback({ type: 'success', text: `បានកែប្រែ IMEI ${editingPhone.imei} រួចរាល់!` });
      setEditingPhone(null);
      await loadStock();
    }
    setSavingEdit(false);
  }

  async function handleToggleVisibility(phone: PhoneUnit) {
    if (phone.status === 'sold') return;
    const nextStatus = phone.status === 'hidden' ? 'in_stock' : 'hidden';

    setTogglingId(phone.id);
    setFeedback(null);

    const { error } = await supabase
      .from('phone_units')
      .update({ status: nextStatus })
      .eq('id', phone.id);

    if (error) {
      setFeedback({ type: 'error', text: error.message });
    } else {
      setPhones((prev) =>
        prev.map((p) => (p.id === phone.id ? { ...p, status: nextStatus } : p))
      );
      setFeedback({
        type: 'success',
        text:
          nextStatus === 'hidden'
            ? `បានលាក់ IMEI ${phone.imei} ចេញពីវេបសាយ /shop`
            : `បានបង្ហាញ IMEI ${phone.imei} លើវេបសាយ /shop វិញ`,
      });
    }
    setTogglingId(null);
  }

  async function handleDelete(id: string, imei: string) {
    if (!isAdmin) return;
    const confirmed = window.confirm(`តើបងពិតជាចង់លុបទូរស័ព្ទ IMEI: ${imei} ចេញពីស្តុកមែនទេ?`);
    if (!confirmed) return;

    setDeletingId(id);
    setFeedback(null);

    const { error } = await supabase.from('phone_units').delete().eq('id', id);

    if (!error) {
      setPhones((prev) => {
        const next = prev.filter((p) => p.id !== id);
        try {
          window.localStorage.setItem(
            STOCK_CACHE_KEY,
            JSON.stringify({ savedAt: Date.now(), data: next })
          );
        } catch {
          // Ignore storage errors
        }
        return next;
      });
      setFeedback({ type: 'success', text: `បានលុប IMEI ${imei} រួចរាល់` });
    } else {
      setFeedback({ type: 'error', text: error.message });
    }
    setDeletingId(null);
  }

  const brands = useMemo(() => {
    const set = new Set<string>(['ទាំងអស់']);
    phones.forEach((p) => {
      if (p.models?.brand) set.add(p.models.brand);
    });
    return Array.from(set);
  }, [phones]);

  const inStockPhones = useMemo(
    () => phones.filter((p) => p.status === 'in_stock'),
    [phones]
  );
  const inStockCount = inStockPhones.length;
  const inStockValue = useMemo(
    () => inStockPhones.reduce((sum, p) => sum + Number(p.sell_price || 0), 0),
    [inStockPhones]
  );
  const soldCount = useMemo(
    () => phones.filter((p) => p.status === 'sold').length,
    [phones]
  );
  const hiddenCount = useMemo(
    () => phones.filter((p) => p.status === 'hidden').length,
    [phones]
  );

  const filteredPhones = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return phones.filter((p) => {
      const matchStatus = statusFilter === 'all' || p.status === statusFilter;
      if (!matchStatus) return false;
      if (
        brandFilter !== 'ទាំងអស់' &&
        (p.models?.brand || '').toLowerCase() !== brandFilter.toLowerCase()
      ) {
        return false;
      }
      if (!q) return true;
      const modelName = p.models ? `${p.models.brand} ${p.models.name}`.toLowerCase() : '';
      return (
        p.imei.toLowerCase().includes(q) ||
        modelName.includes(q) ||
        (p.color || '').toLowerCase().includes(q) ||
        (p.storage || '').toLowerCase().includes(q)
      );
    });
  }, [phones, searchQuery, statusFilter, brandFilter]);

  function renderStatusBadge(status: string) {
    if (status === 'in_stock') {
      return (
        <span className="inline-flex rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
          ក្នុងស្តុក
        </span>
      );
    }
    if (status === 'hidden') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
          <EyeOff className="h-3 w-3" />
          <span>លាក់</span>
        </span>
      );
    }
    return (
      <span className="inline-flex rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
        លក់រួច
      </span>
    );
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0b1322]">
            គ្រប់គ្រងស្តុក (Stock)
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            ពិនិត្យមើលបញ្ជីទូរស័ព្ទទាំងអស់ លេខ IMEI និងស្ថានភាពលក់របស់ ហាង ហ៊ា ម៉ៅ
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadStock}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 sm:px-4 sm:py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-sm"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>ធ្វើបច្ចុប្បន្នភាព</span>
          </button>
          <Link
            href="/stock-in"
            className="inline-flex items-center gap-2 rounded-xl bg-[#0b1322] border border-[#d4af37]/50 px-4 py-2 sm:px-5 sm:py-2.5 text-xs font-bold text-[#fceabb] hover:bg-slate-800 transition shadow-sm"
          >
            <PlusCircle className="h-4 w-4 text-[#d4af37]" />
            <span>បន្ថែមទិញចូល</span>
          </Link>
        </div>
      </div>

      {/* Feedback */}
      {feedback && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs sm:text-sm font-medium ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : feedback.type === 'warning'
              ? 'border-amber-300 bg-amber-50 text-amber-900'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'warning' ? (
              <AlertTriangle className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>

          {feedback.canRetry && (
            <button
              type="button"
              onClick={loadStock}
              disabled={loading}
              className="shrink-0 rounded-lg bg-[#0b1322] px-3 py-1.5 text-xs font-semibold text-[#fceabb] hover:bg-slate-800 disabled:opacity-50 transition"
            >
              សាកម្ដងទៀត
            </button>
          )}
        </div>
      )}

      {/* កាតសង្ខេប ៤ */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl bg-white border border-slate-200/80 p-3.5 sm:p-5 shadow-sm flex items-center gap-3 sm:gap-4">
          <div className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-[#0b1322] text-[#d4af37] shrink-0">
            <Package className="h-5 w-5 sm:h-6 sm:w-6" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs font-medium text-slate-500">ទូរស័ព្ទសរុប</p>
            <p className="text-lg sm:text-2xl font-bold text-[#0b1322]">
              {loading && phones.length === 0 ? '...' : phones.length}{' '}
              <span className="text-xs font-normal text-slate-400">គ្រឿង</span>
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/80 p-3.5 sm:p-5 shadow-sm flex items-center gap-3 sm:gap-4">
          <div className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 shrink-0">
            <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs font-medium text-slate-500">
              ក្នុងស្តុក (បង្ហាញ)
            </p>
            <p className="text-lg sm:text-2xl font-bold text-emerald-600">
              {loading && phones.length === 0 ? '...' : inStockCount}{' '}
              <span className="text-xs font-normal text-slate-400">គ្រឿង</span>
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/80 p-3.5 sm:p-5 shadow-sm flex items-center gap-3 sm:gap-4">
          <div className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-[#d4af37]/15 text-[#9a6f1d] shrink-0">
            <DollarSign className="h-5 w-5 sm:h-6 sm:w-6" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs font-medium text-slate-500">
              តម្លៃស្តុកក្នុងហាង
            </p>
            <p className="text-lg sm:text-2xl font-bold text-[#b88b1e] truncate">
              {loading && phones.length === 0 ? '...' : `$${inStockValue.toLocaleString()}`}
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/80 p-3.5 sm:p-5 shadow-sm flex items-center gap-3 sm:gap-4">
          <div className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-600 shrink-0">
            <ShoppingBag className="h-5 w-5 sm:h-6 sm:w-6" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs font-medium text-slate-500">លក់រួច / លាក់</p>
            <p className="text-lg sm:text-2xl font-bold text-slate-800">
              {loading && phones.length === 0 ? '...' : `${soldCount} / ${hiddenCount}`}
            </p>
          </div>
        </div>
      </div>

      {/* របារស្វែងរក & Filter */}
      <div className="flex flex-col lg:flex-row gap-3">
        <div className="flex flex-1 gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ស្វែងរកតាម IMEI, ម៉ាក, ម៉ូដែល, ទំហំ ឬពណ៌..."
              className="w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 py-2.5 text-sm shadow-sm focus:border-[#d4af37] focus:ring-2 focus:ring-[#d4af37]/20 focus:outline-none transition"
            />
          </div>

          <select
            value={brandFilter}
            onChange={(e) => setBrandFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 shadow-sm focus:border-[#d4af37] focus:outline-none shrink-0"
          >
            {brands.map((b) => (
              <option key={b} value={b}>
                {b === 'ទាំងអស់' ? 'គ្រប់ម៉ាក' : b}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1 bg-white border border-slate-200 p-1 rounded-xl shadow-sm overflow-x-auto shrink-0">
          {[
            { key: 'all', label: 'ទាំងអស់' },
            { key: 'in_stock', label: 'ក្នុងស្តុក' },
            { key: 'hidden', label: 'លាក់' },
            { key: 'sold', label: 'លក់រួច' },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key as StatusFilter)}
              className={`shrink-0 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                statusFilter === tab.key
                  ? 'bg-[#0b1322] text-[#fceabb]'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* បញ្ជីស្តុក */}
      <div className="rounded-2xl bg-white border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2 bg-slate-50/50">
          <div className="flex items-center gap-2">
            <Smartphone className="h-4 w-4 text-[#0b1322]" />
            <h2 className="font-bold text-[#0b1322] text-sm">
              បញ្ជីទូរស័ព្ទ ({filteredPhones.length} គ្រឿង)
            </h2>
          </div>
          {usingCache && (
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
              Cache
            </span>
          )}
        </div>

        {loading && phones.length === 0 ? (
          <p className="p-10 text-center text-sm text-slate-400">កំពុងទាញទិន្នន័យស្តុក...</p>
        ) : filteredPhones.length === 0 ? (
          <p className="p-10 text-center text-sm text-slate-400">រកមិនឃើញទិន្នន័យទេ</p>
        ) : (
          <>
            {/* Mobile Card View */}
            <div className="grid grid-cols-1 gap-3 p-3 md:hidden">
              {filteredPhones.map((phone) => {
                const previewSrc = getPhonePreviewSrc(phone);
                return (
                  <div
                    key={phone.id}
                    className="rounded-2xl border border-slate-200 bg-white p-3 space-y-2.5"
                  >
                    <div className="flex items-start gap-3">
                      <div className="h-16 w-14 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                        {previewSrc ? (
                          <img
                            src={previewSrc}
                            alt={phone.models?.name || 'Phone'}
                            className="h-full w-full object-contain p-1"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                        ) : (
                          <Smartphone className="h-6 w-6 text-slate-300" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-bold text-[#0b1322] text-sm truncate">
                            {phone.models
                              ? `${phone.models.brand} ${phone.models.name}`
                              : 'ទូរស័ព្ទ'}
                          </h3>
                          {renderStatusBadge(phone.status)}
                        </div>
                        <p className="text-xs text-slate-600">
                          {phone.storage} • {phone.color || '-'}
                          {phone.battery_health ? (
                            <span className="ml-2 inline-flex items-center gap-0.5 text-emerald-700 font-semibold">
                              <BatteryCharging className="h-3 w-3" />
                              {phone.battery_health}%
                            </span>
                          ) : null}
                        </p>
                        <p className="font-mono text-[11px] text-slate-400 truncate">
                          IMEI: {phone.imei}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                      <p className="text-lg font-extrabold text-[#b88b1e]">
                        ${Number(phone.sell_price || 0).toLocaleString()}
                      </p>
                      <div className="flex items-center gap-1.5">
                        {phone.status !== 'sold' && (
                          <button
                            type="button"
                            disabled={togglingId === phone.id}
                            onClick={() => handleToggleVisibility(phone)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-amber-50 hover:text-amber-800 transition"
                            title={phone.status === 'hidden' ? 'បង្ហាញលើ /shop' : 'លាក់ពី /shop'}
                          >
                            {phone.status === 'hidden' ? (
                              <>
                                <Eye className="h-3.5 w-3.5" />
                                <span>បង្ហាញ</span>
                              </>
                            ) : (
                              <>
                                <EyeOff className="h-3.5 w-3.5" />
                                <span>លាក់</span>
                              </>
                            )}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditModal(phone)}
                          className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 p-1.5 text-slate-600 hover:bg-amber-50 hover:text-[#b88b1e] transition"
                          title="កែប្រែ"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        {isAdmin && (
                          <button
                            type="button"
                            disabled={deletingId === phone.id}
                            onClick={() => handleDelete(phone.id, phone.imei)}
                            className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 transition"
                            title="លុប"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-100">
                  <tr>
                    <th className="px-5 py-3 font-semibold">ម៉ូដែល</th>
                    <th className="px-5 py-3 font-semibold">ទំហំ / ពណ៌</th>
                    <th className="px-5 py-3 font-semibold">IMEI</th>
                    <th className="px-5 py-3 font-semibold">ថ្ម</th>
                    <th className="px-5 py-3 font-semibold text-right">តម្លៃលក់</th>
                    <th className="px-5 py-3 font-semibold text-center">ស្ថានភាព</th>
                    <th className="px-5 py-3 font-semibold text-right">សកម្មភាព</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPhones.map((phone) => {
                    const previewSrc = getPhonePreviewSrc(phone);
                    return (
                      <tr key={phone.id} className="hover:bg-slate-50/80 transition">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="h-11 w-10 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                              {previewSrc ? (
                                <img
                                  src={previewSrc}
                                  alt={phone.models?.name || 'Phone'}
                                  className="h-full w-full object-contain p-0.5"
                                  onError={(e) => {
                                    e.currentTarget.style.display = 'none';
                                  }}
                                />
                              ) : (
                                <Smartphone className="h-4 w-4 text-slate-300" />
                              )}
                            </div>
                            <span className="font-bold text-[#0b1322]">
                              {phone.models
                                ? `${phone.models.brand} ${phone.models.name}`
                                : 'ទូរស័ព្ទ'}
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-slate-600 text-xs">
                          {phone.storage} • {phone.color || '-'}
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs text-slate-500">
                          {phone.imei}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-600">
                          {phone.battery_health ? `${phone.battery_health}%` : '-'}
                        </td>
                        <td className="px-5 py-3.5 text-right font-bold text-[#b88b1e]">
                          ${Number(phone.sell_price || 0).toLocaleString()}
                        </td>
                        <td className="px-5 py-3.5 text-center">
                          {renderStatusBadge(phone.status)}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            {phone.status !== 'sold' && (
                              <button
                                type="button"
                                disabled={togglingId === phone.id}
                                onClick={() => handleToggleVisibility(phone)}
                                className="inline-flex items-center justify-center rounded-lg p-1.5 text-slate-400 hover:bg-amber-50 hover:text-amber-700 transition"
                                title={
                                  phone.status === 'hidden'
                                    ? 'បង្ហាញលើវេបសាយ /shop'
                                    : 'លាក់ពីវេបសាយ /shop'
                                }
                              >
                                {phone.status === 'hidden' ? (
                                  <Eye className="h-4 w-4" />
                                ) : (
                                  <EyeOff className="h-4 w-4" />
                                )}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openEditModal(phone)}
                              className="inline-flex items-center justify-center rounded-lg p-1.5 text-slate-400 hover:bg-amber-50 hover:text-[#b88b1e] transition"
                              title="កែប្រែ"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            {isAdmin && (
                              <button
                                type="button"
                                disabled={deletingId === phone.id}
                                onClick={() => handleDelete(phone.id, phone.imei)}
                                className="inline-flex items-center justify-center rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 transition"
                                title="លុប"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Edit Modal */}
      {editingPhone && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-[#0b1322] text-base">កែប្រែទូរស័ព្ទក្នុងស្តុក</h3>
                <p className="text-[11px] font-mono text-slate-400">{editingPhone.imei}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingPhone(null)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3.5">
              {/* Upload / Preview Image */}
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-3.5 space-y-2.5">
                <label className="flex items-center gap-1.5 text-xs font-bold text-[#0b1322]">
                  <ImageIcon className="h-4 w-4 text-[#b88b1e]" />
                  <span>រូបភាពទូរស័ព្ទ</span>
                </label>

                <div className="flex items-center gap-3">
                  <label className="relative h-20 w-16 rounded-xl border-2 border-dashed border-slate-300 bg-white flex flex-col items-center justify-center overflow-hidden shrink-0 cursor-pointer hover:border-[#d4af37] transition">
                    {editImageUrl.trim() && !editImageBroken ? (
                      <img
                        src={editImageUrl.trim()}
                        alt="Preview"
                        className="h-full w-full object-contain p-1"
                        onError={() => setEditImageBroken(true)}
                      />
                    ) : (
                      <Smartphone className="h-6 w-6 text-slate-300" />
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleEditImageUpload}
                      disabled={uploadingImage}
                      className="hidden"
                    />
                  </label>

                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b1322] border border-[#d4af37]/50 px-3 py-1.5 text-xs font-semibold text-[#fceabb] hover:bg-slate-800 cursor-pointer transition">
                        <Upload className="h-3.5 w-3.5 text-[#d4af37]" />
                        <span>{uploadingImage ? 'កំពុង Upload...' : 'ប្ដូររូប'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleEditImageUpload}
                          disabled={uploadingImage}
                          className="hidden"
                        />
                      </label>

                      {editImageUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditImageUrl('');
                            setEditImageBroken(false);
                          }}
                          className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-500 hover:bg-red-50 transition"
                        >
                          លុបរូប
                        </button>
                      )}
                    </div>

                    <input
                      type="text"
                      value={editImageUrl}
                      onChange={(e) => {
                        setEditImageUrl(e.target.value);
                        setEditImageBroken(false);
                      }}
                      placeholder="/phones/... ឬ https://..."
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs focus:border-[#d4af37] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">ទំហំ</label>
                  <input
                    type="text"
                    value={editStorage}
                    onChange={(e) => setEditStorage(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#d4af37] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">ពណ៌</label>
                  <input
                    type="text"
                    value={editColor}
                    onChange={(e) => setEditColor(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#d4af37] focus:outline-none"
                  />
                </div>
              </div>

              <div className={`grid gap-2.5 ${isAdmin ? 'grid-cols-3' : 'grid-cols-2'}`}>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">ថ្ម (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={editBattery}
                    onChange={(e) => setEditBattery(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#d4af37] focus:outline-none"
                  />
                </div>
                {isAdmin && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      តម្លៃដើម
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={editCostPrice}
                      onChange={(e) => setEditCostPrice(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#d4af37] focus:outline-none"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    តម្លៃលក់
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={editSellPrice}
                    onChange={(e) => setEditSellPrice(e.target.value)}
                    className="w-full rounded-xl border border-[#d4af37]/60 px-3 py-2 text-sm font-semibold focus:border-[#d4af37] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">ស្ថានភាព</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#d4af37] focus:outline-none"
                >
                  <option value="in_stock">ក្នុងស្តុក (បង្ហាញលើ /shop)</option>
                  <option value="hidden">លាក់ពីវេបសាយ (hidden)</option>
                  <option value="sold">លក់រួច (sold)</option>
                </select>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  disabled={savingEdit || uploadingImage}
                  className="flex-1 rounded-xl bg-[#0b1322] border border-[#d4af37]/50 py-2.5 text-sm font-bold text-[#fceabb] hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 transition"
                >
                  {savingEdit ? 'កំពុងរក្សាទុក...' : 'រក្សាទុក'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingPhone(null)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition"
                >
                  បោះបង់
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}