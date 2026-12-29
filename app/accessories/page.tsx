'use client';

import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';
import {
  Headphones,
  Plus,
  RefreshCw,
  Search,
  Layers,
  Package,
  DollarSign,
  Minus,
  Pencil,
  Trash2,
  X,
  CheckCircle2,
  AlertTriangle,
  Image as ImageIcon,
  Home,
} from 'lucide-react';

interface Accessory {
  id: string;
  name: string;
  category: string;
  brand?: string | null;
  color?: string | null;
  cost_price?: number;
  sell_price: number;
  quantity: number;
  qty_in_stock?: number | null;
  min_stock?: number | null;
  image_url?: string | null;
  created_at?: string;
}

const CATEGORIES = [
  'ស្រោមទូរស័ព្ទ (Case)',
  'កញ្ចក់ការពារ / ហ្វីល',
  'ក្បាលសាក (Adapter)',
  'ខ្សែសាក (Cable)',
  'កាស (Earphones / Buds)',
  'Power Bank',
  'Speaker / បាស',
  'នាឡិកា / ខ្សែនាឡិកា',
  'គ្រឿងបរិក្ខារផ្ទះ - ផ្ទះបាយ',
  'គ្រឿងបរិក្ខារផ្ទះ - ត្រជាក់ & ខ្យល់',
  'គ្រឿងបរិក្ខារផ្ទះ - សម្អាត & បោកគក់',
  'គ្រឿងបរិក្ខារផ្ទះ - ទូទឹកកក/ធំៗ',
  'គ្រឿងបរិក្ខារផ្ទះ - បន្ទប់ទឹក & ភ្លើង',
  'ផ្សេងៗ',
];

const BRANDS = [
  'Apple',
  'Samsung',
  'Anker',
  'Baseus',
  'Ugreen',
  'Remax',
  'Hoco',
  'WiWU',
  'JBL',
  'OPPO',
  'vivo',
  'HONOR',
  'Xiaomi',
  'Midea',
  'LG',
  'Panasonic',
  'ផ្សេងៗ',
];

const COLORS = [
  'ខ្មៅ (Black)',
  'ខ្មៅស្រអាប់ (Matte Black)',
  'ស (White)',
  'ថ្លា (Clear)',
  'ថ្លា Matte (Clear Matte)',
  'ប្រផេះ (Gray)',
  'ប្រផេះចាស់ (Space Gray)',
  'ទឹកប្រាក់ (Silver)',
  'មាស (Gold)',
  'មាសផ្កាឈូក (Rose Gold)',
  'ទីតាញ៉ូមធម្មជាតិ (Natural Titanium)',
  'ទីតាញ៉ូមខ្មៅ (Black Titanium)',
  'ទីតាញ៉ូមស (White Titanium)',
  'ទីតាញ៉ូមខ្សាច់ (Desert Titanium)',
  'ខៀវ (Blue)',
  'ខៀវចាស់ (Navy Blue)',
  'ខៀវមេឃ (Sky Blue)',
  'ខៀវទឹកប៊ិច (Dark Blue)',
  'ខៀវទឹកសមុទ្រ (Teal / Sierra Blue)',
  'បៃតង (Green)',
  'បៃតងចាស់ (Alpine / Forest Green)',
  'បៃតងខ្ចី (Mint Green)',
  'បៃតងស្លឹកឈើ (Olive Green)',
  'ក្រហម (Red)',
  'ក្រហមឈាមជ្រូក (Burgundy / Wine Red)',
  'ផ្កាឈូក (Pink)',
  'ផ្កាឈូកខ្ចី (Baby Pink)',
  'ស្វាយ (Purple)',
  'ស្វាយខ្ចី (Lavender)',
  'លឿង (Yellow)',
  'ទឹកក្រូច (Orange)',
  'ត្នោត (Brown)',
  'ត្នោតខ្ចី / ក្រែម (Beige / Cream)',
  'ចម្រុះពណ៌ (Multicolor)',
  'ផ្សេងៗ (Other)',
];

function isHomeApplianceCategory(category?: string, name?: string) {
  const text = `${category || ''} ${name || ''}`.toLowerCase();
  return [
    'គ្រឿងបរិក្ខារ',
    'បរិក្ខារ',
    'ផ្ទះបាយ',
    'ផ្ទះ',
    'ម៉ាស៊ីន',
    'កង្ហារ',
    'ទូរទឹកកក',
    'ទូទឹកកក',
    'ទូក្លាសេ',
    'ឆ្នាំង',
    'កំសៀវ',
    'ចង្ក្រាន',
    'បូមធូលី',
    'បោកគក់',
    'ទឹកក្តៅ',
    'ទូរទស្សន៍',
    'home',
    'appliance',
    'kitchen',
    'purifier',
    'air fryer',
    'rice cooker',
    'blender',
    'kettle',
    'stove',
    'microwave',
    'oven',
    'fan',
    'cooler',
    'washer',
    'dryer',
    'vacuum',
    'iron',
    'steamer',
    'fridge',
    'refrigerator',
    'freezer',
    'dispenser',
    'heater',
    'smart tv',
  ].some((kw) => text.includes(kw));
}

function getStockQty(item: Partial<Accessory>): number {
  const q = item.quantity;
  const qs = item.qty_in_stock;
  if (typeof q === 'number' && q > 0) return q;
  if (typeof qs === 'number') return qs;
  return Number(q ?? qs ?? 0);
}

async function getStaffAuthHeaders(): Promise<HeadersInit> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export default function AccessoriesPage() {
  const [items, setItems] = useState<Accessory[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState<'all' | 'accessories' | 'appliances'>('all');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedBrand, setSelectedBrand] = useState('all');
  const [sortBy, setSortBy] = useState<'newest' | 'qty_asc' | 'price_asc' | 'price_desc'>('newest');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [brokenIds, setBrokenIds] = useState<Record<string, boolean>>({});
  const [deleteTarget, setDeleteTarget] = useState<Accessory | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Modal បន្ថែម / កែ
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<Accessory | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [brand, setBrand] = useState('');
  const [color, setColor] = useState('');
  const [costPrice, setCostPrice] = useState('');
  const [sellPrice, setSellPrice] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [minStock, setMinStock] = useState('3');
  const [imageUrl, setImageUrl] = useState('');
  const [imageBroken, setImageBroken] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [saving, setSaving] = useState(false);

  async function loadAccessories() {
    setLoading(true);
    const { data, error } = await supabase
      .from('accessories')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      setMessage({ type: 'error', text: error.message });
    } else if (data) {
      const normalized = (data as Accessory[]).map((item) => {
        const qty = getStockQty(item);
        return { ...item, quantity: qty, qty_in_stock: qty };
      });
      setItems(normalized);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadAccessories();
  }, []);

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(null), 4000);
    return () => clearTimeout(t);
  }, [message]);

  const isLowStock = (item: Accessory) =>
    Number(item.quantity || 0) <= Number(item.min_stock ?? 3);

  const appliancesCount = useMemo(
    () => items.filter((item) => isHomeApplianceCategory(item.category, item.name)).length,
    [items]
  );
  const accessoriesCount = items.length - appliancesCount;

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = items.filter((item) => {
      const isAppliance = isHomeApplianceCategory(item.category, item.name);
      if (groupFilter === 'appliances' && !isAppliance) return false;
      if (groupFilter === 'accessories' && isAppliance) return false;

      const matchCat = selectedCategory === 'all' || item.category === selectedCategory;
      const itemBrand = (item.brand || '').trim();
      const itemColor = (item.color || '').trim();
      const matchBrand =
        selectedBrand === 'all' || itemBrand.toLowerCase() === selectedBrand.toLowerCase();
      const matchLow = !lowStockOnly || isLowStock(item);
      const matchQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        (item.category || '').toLowerCase().includes(q) ||
        itemBrand.toLowerCase().includes(q) ||
        itemColor.toLowerCase().includes(q);
      return matchCat && matchBrand && matchLow && matchQuery;
    });

    if (sortBy === 'qty_asc') {
      return [...list].sort((a, b) => Number(a.quantity || 0) - Number(b.quantity || 0));
    }
    if (sortBy === 'price_asc') {
      return [...list].sort((a, b) => Number(a.sell_price || 0) - Number(b.sell_price || 0));
    }
    if (sortBy === 'price_desc') {
      return [...list].sort((a, b) => Number(b.sell_price || 0) - Number(a.sell_price || 0));
    }
    return list;
  }, [items, searchQuery, groupFilter, selectedCategory, selectedBrand, lowStockOnly, sortBy]);

  const totalTypes = items.length;
  const totalQty = items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  const totalValue = items.reduce(
    (sum, item) => sum + Number(item.sell_price || 0) * Number(item.quantity || 0),
    0
  );
  const lowStockCount = items.filter(isLowStock).length;

  function openAddModal() {
    setEditingItem(null);
    setName('');
    setCategory(
      groupFilter === 'appliances' ? 'គ្រឿងបរិក្ខារផ្ទះ - ផ្ទះបាយ' : CATEGORIES[0]
    );
    setBrand('');
    setColor('');
    setCostPrice('');
    setSellPrice('');
    setQuantity('1');
    setMinStock('3');
    setImageUrl('');
    setImageBroken(false);
    setShowModal(true);
  }

  function openEditModal(item: Accessory) {
    setEditingItem(item);
    setName(item.name);
    setCategory(item.category || CATEGORIES[0]);
    setBrand(item.brand || '');
    setColor(item.color || '');
    setCostPrice(item.cost_price !== undefined ? String(item.cost_price) : '');
    setSellPrice(String(item.sell_price ?? ''));
    setQuantity(String(getStockQty(item)));
    setMinStock(String(item.min_stock ?? 3));
    setImageUrl(item.image_url || '');
    setImageBroken(false);
    setShowModal(true);
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingImage(true);
    setImageBroken(false);

    try {
      const fileExt = file.name.split('.').pop() || 'jpg';
      const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('accessories')
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from('accessories').getPublicUrl(fileName);
      setImageUrl(data.publicUrl);
      setMessage({ type: 'success', text: 'Upload រូបភាពបានជោគជ័យ!' });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'មិនអាច Upload រូបភាពបានទេ';
      setMessage({ type: 'error', text: msg });
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || sellPrice === '') {
      setMessage({ type: 'error', text: 'សូមបំពេញឈ្មោះ និងតម្លៃលក់!' });
      return;
    }

    setSaving(true);
    setMessage(null);

    const qty = Math.max(0, Number(quantity || 0));
    const payload = {
      name: name.trim(),
      category,
      brand: brand.trim() || null,
      color: color.trim() || null,
      cost_price: Number(costPrice || 0),
      sell_price: Number(sellPrice || 0),
      quantity: qty,
      qty_in_stock: qty, // Sync ជាមួយ Storefront (/api/shop)
      min_stock: Math.max(0, Number(minStock || 3)),
      image_url: imageUrl.trim() || null,
    };

    try {
      let result = editingItem
        ? await supabase.from('accessories').update(payload).eq('id', editingItem.id)
        : await supabase.from('accessories').insert(payload);

      // Fallback ប្រសិនបើ column min_stock ឬ qty_in_stock មិនមានក្នុង schema
      if (
        result.error &&
        (result.error.message.includes('min_stock') ||
          result.error.message.includes('qty_in_stock'))
      ) {
        const legacyPayload: Record<string, unknown> = { ...payload };
        if (result.error.message.includes('min_stock')) delete legacyPayload.min_stock;
        if (result.error.message.includes('qty_in_stock')) delete legacyPayload.qty_in_stock;

        result = editingItem
          ? await supabase.from('accessories').update(legacyPayload).eq('id', editingItem.id)
          : await supabase.from('accessories').insert(legacyPayload);
      }

      if (result.error) {
        const e = result.error;
        const fullMsg = [
          e.message,
          e.code ? `(code: ${e.code})` : '',
          e.details ? `| ${e.details}` : '',
        ]
          .filter(Boolean)
          .join(' ');
        setMessage({ type: 'error', text: fullMsg });
        return;
      }

      if (editingItem) {
        setBrokenIds((prev) => ({ ...prev, [editingItem.id]: false }));
      }

      if (!editingItem) {
        try {
          const notesParts = [
            `ប្រភេទ: ${payload.category}`,
            payload.brand ? `ប្រេន: ${payload.brand}` : null,
            payload.cost_price > 0 ? `តម្លៃដើម: $${payload.cost_price.toLocaleString()}` : null,
            `តម្លៃលក់: $${payload.sell_price.toLocaleString()}`,
            `ស្តុកបច្ចុប្បន្ន: ${payload.quantity} ដុំ`,
          ]
            .filter(Boolean)
            .join('\n');

          const authHeaders = await getStaffAuthHeaders();

          await fetch('/api/telegram/notify', {
            method: 'POST',
            headers: authHeaders,
            body: JSON.stringify({
              event: 'stock_in',
              title: `${payload.name} (${isHomeApplianceCategory(payload.category, payload.name) ? 'Appliances' : 'Accessories'})`,
              color: payload.color || undefined,
              quantity: payload.quantity,
              costPrice: payload.cost_price,
              sellPrice: payload.sell_price,
              notes: notesParts,
            }),
          });
        } catch {
          // មិនរារាំងការរក្សាទុកទេ
        }
      }

      setMessage({
        type: 'success',
        text: editingItem
          ? `បានកែប្រែ "${payload.name}" រួចរាល់!`
          : `បានបន្ថែម "${payload.name}" ចូលស្តុក!`,
      });
      setShowModal(false);
      await loadAccessories();
    } catch (err) {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdateQty(item: Accessory, delta: number) {
    const newQty = Math.max(0, Number(item.quantity || 0) + delta);
    if (newQty === item.quantity) return;

    const actualDelta = newQty - Number(item.quantity || 0);
    setItems((prev) =>
      prev.map((it) =>
        it.id === item.id ? { ...it, quantity: newQty, qty_in_stock: newQty } : it
      )
    );

    let { error } = await supabase
      .from('accessories')
      .update({ quantity: newQty, qty_in_stock: newQty })
      .eq('id', item.id);

    if (error && error.message.includes('qty_in_stock')) {
      const retry = await supabase
        .from('accessories')
        .update({ quantity: newQty })
        .eq('id', item.id);
      error = retry.error;
    }

    if (error) {
      setMessage({ type: 'error', text: error.message });
      await loadAccessories();
      return;
    }

    try {
      const absDelta = Math.abs(actualDelta);
      const isSale = actualDelta < 0;
      const notesParts = [
        `ប្រភេទ: ${item.category}`,
        item.brand ? `ប្រេន: ${item.brand}` : null,
        `ស្តុកនៅសល់: ${newQty} ដុំ (មុននេះ ${item.quantity} ដុំ)`,
      ]
        .filter(Boolean)
        .join('\n');

      const authHeaders = await getStaffAuthHeaders();

      await fetch('/api/telegram/notify', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          event: isSale ? 'sale' : 'stock_in',
          title: `${item.name} (Accessories)`,
          color: item.color || undefined,
          quantity: absDelta,
          sellPrice: Number(item.sell_price || 0) * absDelta,
          notes: notesParts,
        }),
      });
    } catch {
      // មិនរារាំងការកែស្តុកទេ
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);

    const { error } = await supabase.from('accessories').delete().eq('id', deleteTarget.id);
    if (error) {
      setMessage({ type: 'error', text: error.message });
    } else {
      setItems((prev) => prev.filter((it) => it.id !== deleteTarget.id));
      setMessage({ type: 'success', text: `បានលុប "${deleteTarget.name}" រួចរាល់` });
    }

    setDeleting(false);
    setDeleteTarget(null);
  }

  return (
    <div className="space-y-5 pt-1 pb-8 min-w-0">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold text-[#0b1322]">
            គ្រឿងបន្លាស់ & គ្រឿងបរិក្ខារផ្ទះ
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            គ្រប់គ្រងស្តុកស្រោម កាស ខ្សែសាក និងគ្រឿងបរិក្ខារផ្ទះរបស់ ហាង ហ៊ា ម៉ៅ
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={loadAccessories}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>ធ្វើបច្ចុប្បន្នភាព</span>
          </button>

          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b1322] border border-[#d4af37]/50 px-4 py-2.5 text-xs font-bold text-[#fceabb] hover:bg-slate-800 transition shadow-sm"
          >
            <Plus className="h-4 w-4 text-[#d4af37]" />
            <span>បន្ថែមទំនិញថ្មី</span>
          </button>
        </div>
      </div>

      {/* Alert */}
      {message && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs sm:text-sm font-medium shadow-xs ${
            message.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span className="truncate">{message.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setMessage(null)}
            className="rounded-lg p-1 opacity-70 hover:bg-black/5 shrink-0"
            aria-label="បិទសារ"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl bg-white border border-slate-200/80 p-4 shadow-xs flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-xl bg-[#0b1322] flex items-center justify-center shrink-0">
            <Layers className="h-5 w-5 text-[#d4af37]" />
          </div>
          <div>
            <p className="text-xs text-slate-500">មុខទំនិញសរុប</p>
            <p className="text-xl font-bold text-[#0b1322]">
              {totalTypes} <span className="text-xs font-normal text-slate-400">មុខ</span>
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/80 p-4 shadow-xs flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0">
            <Package className="h-5 w-5 text-emerald-600" />
          </div>
          <div>
            <p className="text-xs text-slate-500">ចំនួនស្តុកសរុប</p>
            <p className="text-xl font-bold text-emerald-600">
              {totalQty} <span className="text-xs font-normal text-slate-400">ដុំ</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setLowStockOnly((prev) => !prev)}
          className={`rounded-2xl border p-4 shadow-xs flex items-center gap-3.5 text-left transition ${
            lowStockOnly
              ? 'bg-amber-50 border-amber-300 ring-2 ring-amber-200/60'
              : 'bg-white border-slate-200/80 hover:border-amber-200'
          }`}
        >
          <div className="h-11 w-11 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
            <AlertTriangle className="h-5 w-5 text-amber-600" />
          </div>
          <div>
            <p className="text-xs text-slate-500">ជិតអស់ស្តុក</p>
            <p className="text-xl font-bold text-amber-700">
              {lowStockCount} <span className="text-xs font-normal text-slate-400">មុខ</span>
            </p>
          </div>
        </button>

        <div className="rounded-2xl bg-[#0b1322] border border-[#d4af37]/40 p-4 shadow-sm flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-xl bg-[#d4af37]/20 flex items-center justify-center shrink-0">
            <DollarSign className="h-5 w-5 text-[#fceabb]" />
          </div>
          <div>
            <p className="text-xs text-slate-300">តម្លៃស្តុកសរុប</p>
            <p className="text-xl font-bold text-[#fceabb]">${totalValue.toLocaleString()}</p>
          </div>
        </div>
      </div>

      {/* Group Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setGroupFilter('all')}
          className={`shrink-0 rounded-xl px-4 py-2 text-xs font-semibold transition border ${
            groupFilter === 'all'
              ? 'bg-[#0b1322] text-[#fceabb] border-[#0b1322]'
              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
          }`}
        >
          ទាំងអស់ ({items.length})
        </button>
        <button
          type="button"
          onClick={() => setGroupFilter('accessories')}
          className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition border ${
            groupFilter === 'accessories'
              ? 'bg-[#0b1322] text-[#fceabb] border-[#0b1322]'
              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Headphones className="h-3.5 w-3.5" />
          <span>គ្រឿងបន្លាស់ ({accessoriesCount})</span>
        </button>
        <button
          type="button"
          onClick={() => setGroupFilter('appliances')}
          className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition border ${
            groupFilter === 'appliances'
              ? 'bg-[#0b1322] text-[#fceabb] border-[#0b1322]'
              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Home className="h-3.5 w-3.5" />
          <span>គ្រឿងបរិក្ខារផ្ទះ ({appliancesCount})</span>
        </button>
      </div>

      {/* Search & Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative sm:col-span-2">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ស្វែងរកឈ្មោះ ប្រភេទ ប្រេន ឬពណ៌..."
            className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-sm shadow-xs focus:border-[#d4af37] focus:outline-none"
          />
        </div>

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm shadow-xs focus:border-[#d4af37] focus:outline-none"
        >
          <option value="all">គ្រប់ប្រភេទទាំងអស់</option>
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <select
          value={selectedBrand}
          onChange={(e) => setSelectedBrand(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm shadow-xs focus:border-[#d4af37] focus:outline-none"
        >
          <option value="all">គ្រប់ប្រេនទាំងអស់</option>
          {BRANDS.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>

        <select
          value={sortBy}
          onChange={(e) =>
            setSortBy(e.target.value as 'newest' | 'qty_asc' | 'price_asc' | 'price_desc')
          }
          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm shadow-xs focus:border-[#d4af37] focus:outline-none"
        >
          <option value="newest">តម្រៀប៖ ថ្មីបំផុត</option>
          <option value="qty_asc">ស្តុក៖ តិច ទៅ ច្រើន</option>
          <option value="price_asc">តម្លៃ៖ ទាប ទៅ ខ្ពស់</option>
          <option value="price_desc">តម្លៃ៖ ខ្ពស់ ទៅ ទាប</option>
        </select>
      </div>

      {/* List Container */}
      <div className="rounded-2xl bg-white border border-slate-200/80 shadow-sm overflow-hidden min-w-0">
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Headphones className="h-4 w-4 text-[#0b1322] shrink-0" />
            <h2 className="font-bold text-[#0b1322] text-sm">
              បញ្ជីទំនិញ ({filteredItems.length})
            </h2>
          </div>
          {lowStockOnly && (
            <button
              type="button"
              onClick={() => setLowStockOnly(false)}
              className="text-xs font-semibold text-amber-700 hover:underline"
            >
              បង្ហាញទាំងអស់វិញ
            </button>
          )}
        </div>

        {loading ? (
          <p className="p-10 text-center text-sm text-slate-400">
            កំពុងទាញយកទិន្នន័យ...
          </p>
        ) : filteredItems.length === 0 ? (
          <p className="p-10 text-center text-sm text-slate-400">
            មិនទាន់មានទំនិញត្រូវនឹងការស្វែងរកទេ
          </p>
        ) : (
          <>
            {/* Mobile Card View */}
            <div className="divide-y divide-slate-100 md:hidden">
              {filteredItems.map((item) => {
                const showImg = Boolean(item.image_url) && !brokenIds[item.id];
                const low = isLowStock(item);
                const isAppliance = isHomeApplianceCategory(item.category, item.name);
                return (
                  <div key={item.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="h-12 w-12 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                          {showImg ? (
                            <img
                              src={item.image_url!}
                              alt={item.name}
                              className="h-full w-full object-contain p-1"
                              onError={() =>
                                setBrokenIds((prev) => ({ ...prev, [item.id]: true }))
                              }
                            />
                          ) : isAppliance ? (
                            <Home className="h-5 w-5 text-slate-300" />
                          ) : (
                            <Headphones className="h-5 w-5 text-slate-300" />
                          )}
                        </div>

                        <div className="min-w-0 space-y-1.5">
                          <h3 className="text-sm font-bold text-[#0b1322] leading-snug">
                            {item.name}
                          </h3>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-medium text-slate-600">
                              {item.category}
                            </span>
                            {low && (
                              <span className="inline-block rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                                ជិតអស់ស្តុក
                              </span>
                            )}
                            {item.brand && (
                              <span className="inline-block rounded-full bg-amber-50 border border-[#d4af37]/40 px-2.5 py-0.5 text-[10px] font-semibold text-[#7a5410]">
                                {item.brand}
                              </span>
                            )}
                            {item.color && (
                              <span className="inline-block rounded-full bg-blue-50 border border-blue-200/70 px-2.5 py-0.5 text-[10px] font-medium text-blue-700">
                                {item.color}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          aria-label="កែប្រែ"
                          className="p-1.5 rounded-lg text-slate-400 hover:bg-amber-50 hover:text-[#b88b1e] transition"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          aria-label="លុប"
                          className="p-1.5 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-500 transition"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-0.5">
                      <span className="text-base font-bold text-[#b88b1e]">
                        ${Number(item.sell_price).toLocaleString()}
                      </span>

                      <div className="inline-flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-2 py-1">
                        <button
                          type="button"
                          onClick={() => handleUpdateQty(item, -1)}
                          disabled={item.quantity <= 0}
                          className="h-7 w-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-100 disabled:opacity-40 active:scale-95 transition"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-6 text-center text-sm font-bold text-[#0b1322]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleUpdateQty(item, 1)}
                          className="h-7 w-7 rounded-lg bg-[#0b1322] text-[#fceabb] flex items-center justify-center hover:bg-slate-800 active:scale-95 transition"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-100 text-xs font-semibold text-slate-500">
                    <th className="py-3 px-5">ទំនិញ</th>
                    <th className="py-3 px-4">ប្រភេទ</th>
                    <th className="py-3 px-4">ប្រេន</th>
                    <th className="py-3 px-4">ពណ៌</th>
                    <th className="py-3 px-4">តម្លៃលក់</th>
                    <th className="py-3 px-4 text-center">ចំនួនស្តុក</th>
                    <th className="py-3 px-5 text-right">សកម្មភាព</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredItems.map((item) => {
                    const showImg = Boolean(item.image_url) && !brokenIds[item.id];
                    const low = isLowStock(item);
                    const isAppliance = isHomeApplianceCategory(item.category, item.name);
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/60 transition">
                        <td className="py-3 px-5">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                              {showImg ? (
                                <img
                                  src={item.image_url!}
                                  alt={item.name}
                                  className="h-full w-full object-contain p-0.5"
                                  onError={() =>
                                    setBrokenIds((prev) => ({ ...prev, [item.id]: true }))
                                  }
                                />
                              ) : isAppliance ? (
                                <Home className="h-4 w-4 text-slate-300" />
                              ) : (
                                <Headphones className="h-4 w-4 text-slate-300" />
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-[#0b1322]">{item.name}</span>
                              {low && (
                                <span className="rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                                  ជិតអស់ស្តុក
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="inline-block rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                            {item.category}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          {item.brand ? (
                            <span className="inline-block rounded-full bg-amber-50 border border-[#d4af37]/40 px-2.5 py-0.5 text-xs font-semibold text-[#7a5410]">
                              {item.brand}
                            </span>
                          ) : (
                            <span className="text-xs text-slate-300">—</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          {item.color ? (
                            <span className="inline-block rounded-full bg-blue-50 border border-blue-200/70 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                              {item.color}
                            </span>
                          ) : (
                            <span className="text-xs text-slate-300">—</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-bold text-[#b88b1e]">
                          ${Number(item.sell_price).toLocaleString()}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-center gap-3">
                            <button
                              type="button"
                              onClick={() => handleUpdateQty(item, -1)}
                              disabled={item.quantity <= 0}
                              className="h-7 w-7 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:bg-slate-100 disabled:opacity-40 transition"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="min-w-8 text-center font-bold text-[#0b1322]">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleUpdateQty(item, 1)}
                              className="h-7 w-7 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:bg-slate-100 transition"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              className="p-1.5 rounded-lg text-slate-400 hover:bg-amber-50 hover:text-[#b88b1e] transition"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(item)}
                              className="p-1.5 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-500 transition"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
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

      {/* Modal បន្ថែម / កែប្រែ */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-[#0b1322] text-base">
                {editingItem ? 'កែប្រែទំនិញ' : 'បន្ថែមទំនិញថ្មី'}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ឈ្មោះទំនិញ *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="ឧ. ឆ្នាំងបំពងខ្យល់ Xiaomi ឬ ស្រោម iPhone"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#d4af37] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    ប្រភេទ
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-[#d4af37] focus:outline-none"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    ប្រេន / ម៉ាក (Brand)
                  </label>
                  <input
                    type="text"
                    list="accessory-brand-list"
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="ឧ. Apple, Xiaomi, Anker..."
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-[#d4af37] focus:outline-none"
                  />
                  <datalist id="accessory-brand-list">
                    {BRANDS.map((b) => (
                      <option key={b} value={b} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ពណ៌ (Color)
                </label>
                <select
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-[#d4af37] focus:outline-none"
                >
                  <option value="">-- ជ្រើសរើសពណ៌ --</option>
                  {COLORS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-3.5 space-y-2.5">
                <label className="flex items-center justify-between text-xs font-bold text-[#0b1322]">
                  <span className="flex items-center gap-1.5">
                    <ImageIcon className="h-3.5 w-3.5 text-[#b88b1e]" />
                    រូបភាពទំនិញ
                  </span>
                  <span className="text-[10px] font-medium text-slate-400">
                    Upload ឬដាក់ URL
                  </span>
                </label>

                <div className="flex items-center gap-3">
                  <label className="relative h-20 w-20 rounded-xl border-2 border-dashed border-slate-300 bg-white flex flex-col items-center justify-center overflow-hidden shrink-0 cursor-pointer hover:border-[#d4af37] transition group">
                    {imageUrl.trim() && !imageBroken ? (
                      <img
                        src={imageUrl.trim()}
                        alt={name || 'Preview'}
                        className="h-full w-full object-contain p-1.5"
                        onError={() => setImageBroken(true)}
                      />
                    ) : (
                      <>
                        <ImageIcon className="h-6 w-6 text-slate-300 group-hover:text-[#b88b1e] transition" />
                        <span className="text-[9px] text-slate-400 mt-1">ចុចដាក់រូប</span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      disabled={uploadingImage}
                      className="hidden"
                    />
                  </label>

                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex items-center gap-2">
                      <label className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0b1322] border border-[#d4af37]/50 px-3 py-1.5 text-[11px] font-semibold text-[#fceabb] hover:bg-slate-800 cursor-pointer transition shadow-xs">
                        <span>{uploadingImage ? 'កំពុង Upload...' : 'ជ្រើសរូបភាព'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageUpload}
                          disabled={uploadingImage}
                          className="hidden"
                        />
                      </label>

                      {imageUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            setImageUrl('');
                            setImageBroken(false);
                          }}
                          className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-red-500 hover:bg-red-50 transition"
                        >
                          លុបរូប
                        </button>
                      )}
                    </div>

                    <input
                      type="text"
                      value={imageUrl}
                      onChange={(e) => {
                        setImageUrl(e.target.value);
                        setImageBroken(false);
                      }}
                      placeholder="/accessories/case.png ឬ https://..."
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 placeholder:text-slate-400 focus:border-[#d4af37] focus:outline-none transition"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    ដើម ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={costPrice}
                    onChange={(e) => setCostPrice(e.target.value)}
                    placeholder="0"
                    className="w-full rounded-xl border border-slate-200 px-2.5 py-2.5 text-sm focus:border-[#d4af37] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    លក់ ($) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={sellPrice}
                    onChange={(e) => setSellPrice(e.target.value)}
                    placeholder="0"
                    className="w-full rounded-xl border border-[#d4af37]/60 bg-amber-50/20 px-2.5 py-2.5 text-sm font-semibold focus:border-[#d4af37] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    ស្តុក
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-2.5 py-2.5 text-sm focus:border-[#d4af37] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    ជិតអស់
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={minStock}
                    onChange={(e) => setMinStock(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-2.5 py-2.5 text-sm focus:border-[#d4af37] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  disabled={saving || uploadingImage}
                  className="flex-1 rounded-xl bg-[#0b1322] border border-[#d4af37]/50 py-2.5 text-sm font-bold text-[#fceabb] hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 transition"
                >
                  {saving ? 'កំពុងរក្សាទុក...' : 'រក្សាទុក'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition"
                >
                  បោះបង់
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Delete Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl border border-slate-200 space-y-4">
            <h3 className="font-bold text-[#0b1322] text-base">បញ្ជាក់ការលុប</h3>
            <p className="text-sm text-slate-600">
              តើបងពិតជាចង់លុប{' '}
              <span className="font-bold text-[#0b1322]">&quot;{deleteTarget.name}&quot;</span>{' '}
              ចេញពីស្តុកមែនទេ?
            </p>
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="flex-1 rounded-xl bg-red-600 py-2.5 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-50 transition"
              >
                {deleting ? 'កំពុងលុប...' : 'លុបចេញ'}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition"
              >
                បោះបង់
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}