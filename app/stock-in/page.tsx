'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { PlusCircle, CheckCircle2, AlertCircle } from 'lucide-react';

interface ModelItem {
  id: string;
  brand: string;
  name: string;
}

export default function StockInPage() {
  const [models, setModels] = useState<ModelItem[]>([]);
  const [modelId, setModelId] = useState('');
  const [imei, setImei] = useState('');
  const [color, setColor] = useState('');
  const [storage, setStorage] = useState('256GB');
  const [condition, setCondition] = useState<'new' | 'used_99' | 'used'>('new');
  const [costPrice, setCostPrice] = useState('');
  const [sellPrice, setSellPrice] = useState('');
  const [supplier, setSupplier] = useState('');
  const [warrantyMonths, setWarrantyMonths] = useState('12');

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    async function loadModels() {
      const { data } = await supabase
        .from('models')
        .select('id, brand, name')
        .eq('category', 'phone')
        .order('brand');
      if (data && data.length > 0) {
        setModels(data);
        setModelId(data[0].id);
      }
    }
    loadModels();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    const { error } = await supabase.from('phone_units').insert([
      {
        model_id: modelId,
        imei: imei.trim(),
        color: color.trim(),
        storage,
        condition,
        cost_price: Number(costPrice) || 0,
        sell_price: Number(sellPrice) || 0,
        supplier: supplier.trim(),
        warranty_months: Number(warrantyMonths) || 12,
        status: 'in_stock',
      },
    ]);

    setLoading(false);

    if (error) {
      setMessage({
        type: 'error',
        text: error.message.includes('duplicate')
          ? 'លេខ IMEI នេះមាននៅក្នុងស្តុករួចហើយ!'
          : `មានបញ្ហា: ${error.message}`,
      });
    } else {
      setMessage({ type: 'success', text: 'បញ្ចូលស្តុកទូរស័ព្ទបានជោគជ័យ!' });
      setImei('');
      setCostPrice('');
      setSellPrice('');
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">ទិញចូល (Stock In)</h1>
        <p className="text-sm text-slate-500">បញ្ចូលទូរស័ព្ទថ្មី និងស្កេនលេខ IMEI ចូលស្តុក</p>
      </div>

      {message && (
        <div
          className={`flex items-center gap-2 rounded-lg p-4 text-sm ${
            message.type === 'success'
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              : 'bg-red-50 text-red-700 border border-red-200'
          }`}
        >
          {message.type === 'success' ? (
            <CheckCircle2 className="h-5 w-5 shrink-0" />
          ) : (
            <AlertCircle className="h-5 w-5 shrink-0" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-xl bg-white p-6 shadow-sm border border-slate-200 space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-1">ម៉ូដែលទូរស័ព្ទ</label>
            <select
              value={modelId}
              onChange={(e) => setModelId(e.target.value)}
              required
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            >
              {models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.brand} - {m.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-1">លេខ IMEI / Serial</label>
            <input
              type="text"
              value={imei}
              onChange={(e) => setImei(e.target.value)}
              placeholder="ស្កេន ឬវាយលេខ IMEI (ឧ. 359482716492018)"
              required
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">ទំហំ (Storage)</label>
            <select
              value={storage}
              onChange={(e) => setStorage(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            >
              <option value="64GB">64GB</option>
              <option value="128GB">128GB</option>
              <option value="256GB">256GB</option>
              <option value="512GB">512GB</option>
              <option value="1TB">1TB</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">ពណ៌ (Color)</label>
            <input
              type="text"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              placeholder="ឧ. Black, Desert Titanium"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">ស្ថានភាព (Condition)</label>
            <select
              value={condition}
              onChange={(e) => setCondition(e.target.value as 'new' | 'used_99' | 'used')}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            >
              <option value="new">ថ្មី (New Seal)</option>
              <option value="used_99">មួយទឹក (99%)</option>
              <option value="used">មួយទឹកធម្មតា (Used)</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">រយៈពេលធានា (ខែ)</label>
            <input
              type="number"
              value={warrantyMonths}
              onChange={(e) => setWarrantyMonths(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">តម្លៃដើម ($)</label>
            <input
              type="number"
              step="0.01"
              value={costPrice}
              onChange={(e) => setCostPrice(e.target.value)}
              placeholder="0.00"
              required
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">តម្លៃលក់ ($)</label>
            <input
              type="number"
              step="0.01"
              value={sellPrice}
              onChange={(e) => setSellPrice(e.target.value)}
              placeholder="0.00"
              required
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-1">អ្នកផ្គត់ផ្គង់ (Supplier)</label>
            <input
              type="text"
              value={supplier}
              onChange={(e) => setSupplier(e.target.value)}
              placeholder="ឈ្មោះហាង ឬក្រុមហ៊ុនទិញចូល"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50 transition"
        >
          <PlusCircle className="h-5 w-5" />
          <span>{loading ? 'កំពុងរក្សាទុក...' : 'រក្សាទុកចូលស្តុក'}</span>
        </button>
      </form>
    </div>
  );
}