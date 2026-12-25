'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import {
  ShieldCheck,
  ShieldAlert,
  Search,
  Smartphone,
  Calendar,
  User,
  Receipt,
} from 'lucide-react';

interface WarrantyResult {
  id: string;
  imei: string;
  storage: string;
  color: string;
  warranty_months: number;
  status: string;
  models: {
    brand: string;
    name: string;
  } | null;
  sale_date?: string;
  invoice_no?: string;
  customer_name?: string;
  customer_phone?: string;
}

export default function WarrantyPage() {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<WarrantyResult | null>(null);
  const [error, setError] = useState('');

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;

    setLoading(true);
    setError('');
    setResult(null);

    // 1. ស្វែងរកតាមលេខ IMEI ជាមុន
    const { data: phoneData } = await supabase
      .from('phone_units')
      .select('*, models(brand, name)')
      .eq('imei', q)
      .maybeSingle();

    if (phoneData) {
      let saleInfo: Partial<WarrantyResult> = {};

      // ស្វែងរកព័ត៌មានវិក្កយបត្រ បើទូរស័ព្ទនេះបានលក់រួច
      const { data: saleItem } = await supabase
        .from('sale_items')
        .select('sales(invoice_no, customer_name, customer_phone, created_at)')
        .eq('phone_unit_id', phoneData.id)
        .order('id', { ascending: false })
        .limit(1)
        .maybeSingle();

      const sale = (saleItem as { sales?: { invoice_no?: string; customer_name?: string; customer_phone?: string; created_at?: string } } | null)?.sales;
      if (sale) {
        saleInfo = {
          invoice_no: sale.invoice_no,
          customer_name: sale.customer_name,
          customer_phone: sale.customer_phone,
          sale_date: sale.created_at,
        };
      }

      setResult({
        ...(phoneData as unknown as WarrantyResult),
        ...saleInfo,
      });
      setLoading(false);
      return;
    }

    // 2. បើរកតាម IMEI មិនឃើញ ស្វែងរកតាមលេខទូរស័ព្ទអតិថិជន
    const { data: saleByPhone } = await supabase
      .from('sales')
      .select('invoice_no, customer_name, customer_phone, created_at, sale_items(phone_units(*, models(brand, name)))')
      .eq('customer_phone', q)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (saleByPhone) {
      const items = (saleByPhone as { sale_items?: Array<{ phone_units?: WarrantyResult }> }).sale_items;
      const unit = items?.[0]?.phone_units;
      if (unit) {
        setResult({
          ...unit,
          invoice_no: saleByPhone.invoice_no,
          customer_name: saleByPhone.customer_name,
          customer_phone: saleByPhone.customer_phone,
          sale_date: saleByPhone.created_at,
        });
        setLoading(false);
        return;
      }
    }

    setError('រកមិនឃើញព័ត៌មានទូរស័ព្ទ ឬលេខទូរស័ព្ទអតិថិជននេះទេ!');
    setLoading(false);
  }

  function getWarrantyStatus(item: WarrantyResult) {
    if (!item.sale_date) {
      return {
        isValid: true,
        label: item.status === 'in_stock' ? 'មិនទាន់លក់ (នៅក្នុងស្តុក)' : 'គ្មានកាលបរិច្ឆេទលក់',
        expiryText: `ធានារយៈពេល ${item.warranty_months || 12} ខែ ចាប់ពីថ្ងៃលក់`,
        daysLeft: null as number | null,
      };
    }

    const soldDate = new Date(item.sale_date);
    const months = Number(item.warranty_months || 12);
    const expiryDate = new Date(soldDate);
    expiryDate.setMonth(expiryDate.getMonth() + months);

    const now = new Date();
    const diffMs = expiryDate.getTime() - now.getTime();
    const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

    return {
      isValid: daysLeft > 0,
      label: daysLeft > 0 ? 'នៅមានការធានា (Valid)' : 'ផុតការធានាហើយ (Expired)',
      expiryText: expiryDate.toLocaleDateString('km-KH'),
      daysLeft,
    };
  }

  const warranty = result ? getWarrantyStatus(result) : null;

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">ឆែកការធានា (Warranty)</h1>
        <p className="text-sm text-slate-500">
          វាយលេខ IMEI ឬលេខទូរស័ព្ទអតិថិជន ដើម្បីពិនិត្យសុពលភាពធានា
        </p>
      </div>

      {/* Search Form */}
      <form onSubmit={handleSearch} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="បញ្ចូលលេខ IMEI ឬលេខទូរស័ព្ទភ្ញៀវ..."
            className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50 transition"
        >
          {loading ? 'កំពុងឆែក...' : 'ឆែកមើល'}
        </button>
      </form>

      {/* Error Message */}
      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Result Card */}
      {result && warranty && (
        <div className="rounded-2xl bg-white shadow-sm border border-slate-200 overflow-hidden">
          <div
            className={`p-5 flex items-center gap-3 ${
              warranty.isValid
                ? 'bg-emerald-50 text-emerald-800 border-b border-emerald-100'
                : 'bg-red-50 text-red-800 border-b border-red-100'
            }`}
          >
            {warranty.isValid ? (
              <ShieldCheck className="h-8 w-8 text-emerald-600 shrink-0" />
            ) : (
              <ShieldAlert className="h-8 w-8 text-red-600 shrink-0" />
            )}
            <div>
              <h2 className="text-lg font-bold">{warranty.label}</h2>
              <p className="text-xs opacity-90">
                {warranty.daysLeft !== null
                  ? warranty.daysLeft > 0
                    ? `នៅសល់ ${warranty.daysLeft} ថ្ងៃទៀត (ផុតកំណត់: ${warranty.expiryText})`
                    : `ផុតកំណត់កាលពីថ្ងៃទី ${warranty.expiryText}`
                  : warranty.expiryText}
              </p>
            </div>
          </div>

          <div className="p-6 space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <Smartphone className="h-5 w-5 text-slate-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-slate-500">ម៉ូដែលទូរស័ព្ទ</p>
                <p className="font-bold text-slate-900">
                  {result.models ? `${result.models.brand} ${result.models.name}` : '-'} ({result.storage}
                  {result.color ? ` • ${result.color}` : ''})
                </p>
                <p className="font-mono text-xs text-slate-500 mt-0.5">IMEI: {result.imei}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
              <div className="flex items-start gap-3">
                <User className="h-5 w-5 text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-slate-500">អតិថិជន</p>
                  <p className="font-medium text-slate-900">
                    {result.customer_name || '-'}
                  </p>
                  <p className="text-xs text-slate-500">{result.customer_phone || '-'}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Receipt className="h-5 w-5 text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-slate-500">វិក្កយបត្រ &amp; ថ្ងៃទិញ</p>
                  <p className="font-medium text-slate-900">{result.invoice_no || '-'}</p>
                  <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                    <Calendar className="h-3.5 w-3.5" />
                    {result.sale_date
                      ? new Date(result.sale_date).toLocaleDateString('km-KH')
                      : '-'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}