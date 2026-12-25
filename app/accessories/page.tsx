'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import {
  Headphones,
  Plus,
  Minus,
  Search,
  Package,
  AlertTriangle,
  Trash2,
  X,
} from 'lucide-react';

interface AccessoryItem {
  id: string;
  name: string;
  category: string;
  cost_price: number;
  sell_price: number;
  stock_qty: number;
  min_alert: number;
  created_at?: string;
}

const CATEGORIES = [
  'ទាំងអស់',
  'ស្រោមទូរស័ព្ទ',
  'កញ្ចក់ការពារ',
  'ខ្សែសាក',
  'ក្បាលសាក',
  'កាស (Earphones)',
  'Power Bank',
  'ផ្សេងៗ',
];

export default function AccessoriesPage() {
  const [items, setItems] = useState<AccessoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ទាំងអស់');
  const [showAddModal, setShowAddModal] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form states
  const [name, setName] = useState('');
  const [category, setCategory] = useState('ស្រោមទូរស័ព្ទ');
  const [costPrice, setCostPrice] = useState('');
  const [sellPrice, setSellPrice] = useState('');
  const [stockQty, setStockQty] = useState('10');
  const [minAlert, setMinAlert] = useState('3');

  async function loadAccessories() {
    setLoading(true);
    const { data, error } = await supabase
      .from('accessories')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setItems(data as AccessoryItem[]);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadAccessories();
  }, []);

  async function handleAddAccessory(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);

    const { error } = await supabase.from('accessories').insert([
      {
        name: name.trim(),
        category,
        cost_price: Number(costPrice) || 0,
        sell_price: Number(sellPrice) || 0,
        stock_qty: Number(stockQty) || 0,
        min_alert: Number(minAlert) || 3,
      },
    ]);

    setSaving(false);

    if (!error) {
      setName('');
      setCostPrice('');
      setSellPrice('');
      setStockQty('10');
      setShowAddModal(false);
      loadAccessories();
    } else {
      alert(`មានបញ្ហា: ${error.message}`);
    }
  }

  async function updateQty(id: string, currentQty: number, delta: number) {
    const newQty = Math.max(0, currentQty + delta);
    // Update UI immediately for smooth UX
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, stock_qty: newQty } : item))
    );

    const { error } = await supabase
      .from('accessories')
      .update({ stock_qty: newQty })
      .eq('id', id);

    if (error) {
      // Revert if failed
      loadAccessories();
    }
  }

  async function handleDelete(id: string, itemName: string) {
    if (!confirm(`តើបងពិតជាចង់លុប "${itemName}" មែនទេ?`)) return;
    const { error } = await supabase.from('accessories').delete().eq('id', id);
    if (!error) {
      setItems((prev) => prev.filter((item) => item.id !== id));
    }
  }

  const filteredItems = items.filter((item) => {
    const matchesSearch =
      item.name?.toLowerCase().includes(search.toLowerCase()) ||
      item.category?.toLowerCase().includes(search.toLowerCase());
    const matchesCategory =
      selectedCategory === 'ទាំងអស់' || item.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const totalProducts = items.length;
  const totalQty = items.reduce((sum, item) => sum + Number(item.stock_qty || 0), 0);
  const lowStockCount = items.filter(
    (item) => Number(item.stock_qty || 0) <= Number(item.min_alert || 3)
  ).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            ស្តុកគ្រឿងបន្លាស់ (Accessories)
          </h1>
          <p className="text-sm text-slate-500">
            គ្រប់គ្រងស្រោមទូរស័ព្ទ កញ្ចក់ ខ្សែសាក ក្បាលសាក និងកាស
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 transition shadow-sm"
        >
          <Plus className="h-4 w-4" />
          <span>បន្ថែមគ្រឿងបន្លាស់ថ្មី</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl bg-white p-5 shadow-sm border border-slate-200 flex items-center gap-4">
          <div className="p-3 rounded-lg bg-blue-50 text-blue-600">
            <Headphones className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs text-slate-500">មុខទំនិញសរុប</p>
            <p className="text-xl font-bold text-slate-900">{totalProducts} មុខ</p>
          </div>
        </div>

        <div className="rounded-xl bg-white p-5 shadow-sm border border-slate-200 flex items-center gap-4">
          <div className="p-3 rounded-lg bg-emerald-50 text-emerald-600">
            <Package className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs text-slate-500">ចំនួនស្តុកសរុប</p>
            <p className="text-xl font-bold text-slate-900">{totalQty} គ្រឿង</p>
          </div>
        </div>

        <div className="rounded-xl bg-white p-5 shadow-sm border border-slate-200 flex items-center gap-4">
          <div className="p-3 rounded-lg bg-amber-50 text-amber-600">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs text-slate-500">ទំនិញជិតអស់ស្តុក</p>
            <p className="text-xl font-bold text-amber-600">{lowStockCount} មុខ</p>
          </div>
        </div>
      </div>

      {/* Search & Category Filter */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ស្វែងរកឈ្មោះគ្រឿងបន្លាស់..."
            className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
          />
        </div>
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
        >
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* List / Grid */}
      {loading ? (
        <div className="rounded-xl bg-white p-10 text-center text-sm text-slate-500 border border-slate-200">
          កំពុងទាញយកទិន្នន័យ...
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-xl bg-white p-12 text-center border border-slate-200">
          <Headphones className="h-10 w-10 mx-auto mb-3 text-slate-300" />
          <p className="text-sm font-medium text-slate-600">មិនទាន់មានគ្រឿងបន្លាស់ទេ</p>
          <p className="text-xs text-slate-400 mt-1">
            ចុចប៊ូតុង «បន្ថែមគ្រឿងបន្លាស់ថ្មី» ដើម្បីចាប់ផ្ដើមបញ្ចូលស្តុក
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredItems.map((item) => {
            const isLow = Number(item.stock_qty) <= Number(item.min_alert || 3);
            return (
              <div
                key={item.id}
                className="rounded-xl bg-white p-5 shadow-sm border border-slate-200 flex flex-col justify-between gap-4 hover:border-slate-300 transition"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 mb-2">
                      {item.category}
                    </span>
                    <h3 className="font-bold text-slate-900 leading-snug">
                      {item.name}
                    </h3>
                    <div className="mt-1 flex items-center gap-3 text-xs text-slate-500">
                      <span>ដើម: ${Number(item.cost_price).toLocaleString()}</span>
                      <span className="font-semibold text-emerald-600">
                        លក់: ${Number(item.sell_price).toLocaleString()}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDelete(item.id, item.name)}
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                    title="លុប"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {/* Stock Controls */}
                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                  <div>
                    <p className="text-[11px] text-slate-400">ស្តុកនៅសល់</p>
                    <p
                      className={`text-lg font-bold ${
                        isLow ? 'text-amber-600' : 'text-slate-900'
                      }`}
                    >
                      {item.stock_qty}
                      {isLow && (
                        <span className="ml-2 text-[10px] font-medium bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full">
                          ជិតអស់
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => updateQty(item.id, item.stock_qty, -1)}
                      className="h-9 w-9 flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-200 active:scale-95 transition"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => updateQty(item.id, item.stock_qty, 1)}
                      className="h-9 w-9 flex items-center justify-center rounded-lg bg-slate-900 text-white hover:bg-slate-800 active:scale-95 transition"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Accessory Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                បន្ថែមគ្រឿងបន្លាស់ថ្មី
              </h2>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddAccessory} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  ឈ្មោះទំនិញ
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="ឧ. ខ្សែសាក iPhone Type-C 20W"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  ប្រភេទ (Category)
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                >
                  {CATEGORIES.filter((c) => c !== 'ទាំងអស់').map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    តម្លៃដើម ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={costPrice}
                    onChange={(e) => setCostPrice(e.target.value)}
                    placeholder="0.00"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    តម្លៃលក់ ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={sellPrice}
                    onChange={(e) => setSellPrice(e.target.value)}
                    placeholder="0.00"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    ចំនួនស្តុកដំបូង
                  </label>
                  <input
                    type="number"
                    required
                    value={stockQty}
                    onChange={(e) => setStockQty(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    ដាស់តឿនពេលនៅសល់
                  </label>
                  <input
                    type="number"
                    required
                    value={minAlert}
                    onChange={(e) => setMinAlert(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  បោះបង់
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  {saving ? 'កំពុងរក្សាទុក...' : 'រក្សាទុក'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}