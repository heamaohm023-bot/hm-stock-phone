'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Search, Smartphone } from 'lucide-react';

interface PhoneUnit {
  id: string;
  imei: string;
  color: string;
  storage: string;
  condition: string;
  cost_price: number;
  sell_price: number;
  status: string;
  created_at: string;
  models: {
    brand: string;
    name: string;
  } | null;
}

export default function StockPage() {
  const [phones, setPhones] = useState<PhoneUnit[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadStock() {
      const { data, error } = await supabase
        .from('phone_units')
        .select('*, models(brand, name)')
        .order('created_at', { ascending: false });

      if (!error && data) {
        setPhones(data as unknown as PhoneUnit[]);
      }
      setLoading(false);
    }

    loadStock();
  }, []);

  const filteredPhones = phones.filter((p) => {
    const q = search.toLowerCase();
    return (
      p.imei?.toLowerCase().includes(q) ||
      p.models?.brand?.toLowerCase().includes(q) ||
      p.models?.name?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">ស្តុកទូរស័ព្ទ (Phone Stock)</h1>
          <p className="text-sm text-slate-500">ស្វែងរក និងពិនិត្យស្ថានភាពទូរស័ព្ទទាំងអស់</p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ស្វែងរក IMEI ឬម៉ូដែល..."
            className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
          />
        </div>
      </div>

      <div className="rounded-xl bg-white shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-medium">ម៉ូដែល</th>
                <th className="px-4 py-3 font-medium">IMEI</th>
                <th className="px-4 py-3 font-medium">ទំហំ / ពណ៌</th>
                <th className="px-4 py-3 font-medium">ស្ថានភាពម៉ាស៊ីន</th>
                <th className="px-4 py-3 font-medium">តម្លៃដើម</th>
                <th className="px-4 py-3 font-medium">តម្លៃលក់</th>
                <th className="px-4 py-3 font-medium">ស្ថានភាពស្តុក</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    កំពុងទាញយកទិន្នន័យ...
                  </td>
                </tr>
              ) : filteredPhones.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    <Smartphone className="h-8 w-8 mx-auto mb-2 text-slate-300" />
                    មិនទាន់មានទូរស័ព្ទក្នុងស្តុកទេ
                  </td>
                </tr>
              ) : (
                filteredPhones.map((phone) => (
                  <tr key={phone.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {phone.models ? `${phone.models.brand} ${phone.models.name}` : '-'}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{phone.imei}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {phone.storage} {phone.color ? `• ${phone.color}` : ''}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {phone.condition === 'new'
                        ? 'ថ្មី (New)'
                        : phone.condition === 'used_99'
                        ? 'មួយទឹក 99%'
                        : 'មួយទឹក'}
                    </td>
                    <td className="px-4 py-3 text-slate-500">${Number(phone.cost_price).toLocaleString()}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      ${Number(phone.sell_price).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          phone.status === 'in_stock'
                            ? 'bg-emerald-50 text-emerald-700'
                            : phone.status === 'sold'
                            ? 'bg-slate-100 text-slate-600'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {phone.status === 'in_stock'
                          ? 'នៅសល់'
                          : phone.status === 'sold'
                          ? 'លក់រួច'
                          : 'ធានា/ជួសជុល'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}