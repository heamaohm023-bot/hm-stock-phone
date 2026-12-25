'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Smartphone, CheckCircle2, DollarSign } from 'lucide-react';

export default function DashboardPage() {
  const [inStock, setInStock] = useState(0);
  const [soldCount, setSoldCount] = useState(0);
  const [stockValue, setStockValue] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadSummary() {
      const { data, error } = await supabase
        .from('phone_units')
        .select('status, sell_price');

      if (!error && data) {
        const available = data.filter((item) => item.status === 'in_stock');
        const sold = data.filter((item) => item.status === 'sold');
        setInStock(available.length);
        setSoldCount(sold.length);
        setStockValue(
          available.reduce((sum, item) => sum + Number(item.sell_price || 0), 0)
        );
      }
      setLoading(false);
    }

    loadSummary();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">ផ្ទាំងគ្រប់គ្រង (Dashboard)</h1>
        <p className="text-sm text-slate-500">សង្ខេបស្តុកទូរស័ព្ទបច្ចុប្បន្នរបស់ KH Store</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-xl bg-white p-6 shadow-sm border border-slate-200 flex items-center gap-4">
          <div className="p-3 rounded-lg bg-blue-50 text-blue-600">
            <Smartphone className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm text-slate-500">នៅក្នុងស្តុក (In Stock)</p>
            <p className="text-2xl font-bold">{loading ? '...' : `${inStock} គ្រឿង`}</p>
          </div>
        </div>

        <div className="rounded-xl bg-white p-6 shadow-sm border border-slate-200 flex items-center gap-4">
          <div className="p-3 rounded-lg bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm text-slate-500">លក់រួច (Sold)</p>
            <p className="text-2xl font-bold">{loading ? '...' : `${soldCount} គ្រឿង`}</p>
          </div>
        </div>

        <div className="rounded-xl bg-white p-6 shadow-sm border border-slate-200 flex items-center gap-4">
          <div className="p-3 rounded-lg bg-amber-50 text-amber-600">
            <DollarSign className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm text-slate-500">តម្លៃស្តុកសរុប (តម្លៃលក់)</p>
            <p className="text-2xl font-bold">
              {loading ? '...' : `$${stockValue.toLocaleString()}`}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}