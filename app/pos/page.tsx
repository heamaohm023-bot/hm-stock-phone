'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { ShoppingCart, Search, CheckCircle2, AlertCircle } from 'lucide-react';

interface FoundPhone {
  id: string;
  imei: string;
  color: string;
  storage: string;
  sell_price: number;
  status: string;
  models: {
    brand: string;
    name: string;
  } | null;
}

export default function POSPage() {
  const [imeiInput, setImeiInput] = useState('');
  const [phone, setPhone] = useState<FoundPhone | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'khqr' | 'installment'>('khqr');

  const [searching, setSearching] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  async function handleSearchIMEI(e: React.FormEvent) {
    e.preventDefault();
    if (!imeiInput.trim()) return;
    setSearching(true);
    setMessage(null);
    setPhone(null);

    const { data, error } = await supabase
      .from('phone_units')
      .select('*, models(brand, name)')
      .eq('imei', imeiInput.trim())
      .single();

    setSearching(false);

    if (error || !data) {
      setMessage({ type: 'error', text: 'រកមិនឃើញលេខ IMEI នេះនៅក្នុងស្តុកទេ!' });
      return;
    }

    if (data.status !== 'in_stock') {
      setMessage({
        type: 'error',
        text: `ទូរស័ព្ទនេះ${data.status === 'sold' ? 'បានលក់រួចហើយ' : 'កំពុងជួសជុល/ធានា'}!`,
      });
      return;
    }

    setPhone(data as unknown as FoundPhone);
  }

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (!phone) return;
    setSubmitting(true);
    setMessage(null);

    const invoiceNo = `HM-${Date.now().toString().slice(-6)}`;

    // 1. បង្កើតវិក្កយបត្រក្នុងតារាង sales
    const { data: saleData, error: saleError } = await supabase
      .from('sales')
      .insert([
        {
          invoice_no: invoiceNo,
          customer_name: customerName.trim() || 'អតិថិជនទូទៅ',
          customer_phone: customerPhone.trim(),
          total_amount: phone.sell_price,
          payment_method: paymentMethod,
        },
      ])
      .select()
      .single();

    if (saleError || !saleData) {
      setSubmitting(false);
      setMessage({ type: 'error', text: `មិនអាចបង្កើតវិក្កយបត្របានទេ: ${saleError?.message}` });
      return;
    }

    // 2. កត់ត្រាមុខទំនិញក្នុង sale_items
    await supabase.from('sale_items').insert([
      {
        sale_id: saleData.id,
        item_type: 'phone',
        phone_unit_id: phone.id,
        qty: 1,
        unit_price: phone.sell_price,
      },
    ]);

    // 3. កាត់ស្តុកទូរស័ព្ទទៅជា sold
    await supabase
      .from('phone_units')
      .update({ status: 'sold' })
      .eq('id', phone.id);

    // 4. ផ្ញើដំណឹងចូល Telegram Bot (បើបានដាក់ Token ក្នុង .env.local)
    fetch('/api/telegram', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        invoiceNo,
        model: phone.models ? `${phone.models.brand} ${phone.models.name}` : 'Unknown',
        storage: phone.storage,
        color: phone.color,
        imei: phone.imei,
        price: phone.sell_price,
        paymentMethod,
        customerName: customerName.trim() || 'អតិថិជនទូទៅ',
        customerPhone: customerPhone.trim() || '-',
      }),
    }).catch(() => {});

    setSubmitting(false);
    setMessage({
      type: 'success',
      text: `លក់ចេញជោគជ័យ! វិក្កយបត្រ: ${invoiceNo}`,
    });
    setPhone(null);
    setImeiInput('');
    setCustomerName('');
    setCustomerPhone('');
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">លក់ចេញ (POS)</h1>
        <p className="text-sm text-slate-500">ស្កេន IMEI ដើម្បីទាញយកតម្លៃ និងកាត់ស្តុកស្វ័យប្រវត្តិ</p>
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

      {/* ស្វែងរក IMEI */}
      <form onSubmit={handleSearchIMEI} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={imeiInput}
            onChange={(e) => setImeiInput(e.target.value)}
            placeholder="ស្កេន ឬវាយលេខ IMEI ទូរស័ព្ទ..."
            className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={searching}
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {searching ? 'កំពុងរក...' : 'ឆែក IMEI'}
        </button>
      </form>

      {/* បង្ហាញព័ត៌មានទូរស័ព្ទ និងទម្រង់លក់ */}
      {phone && (
        <form
          onSubmit={handleCheckout}
          className="rounded-xl bg-white p-6 shadow-sm border border-slate-200 space-y-4"
        >
          <div className="rounded-lg bg-slate-50 p-4 border border-slate-200 flex justify-between items-center">
            <div>
              <p className="font-bold text-slate-900">
                {phone.models ? `${phone.models.brand} ${phone.models.name}` : '-'}
              </p>
              <p className="text-xs text-slate-500">
                {phone.storage} {phone.color ? `• ${phone.color}` : ''} • IMEI: {phone.imei}
              </p>
            </div>
            <p className="text-xl font-bold text-emerald-600">
              ${Number(phone.sell_price).toLocaleString()}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">ឈ្មោះអតិថិជន</label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="ឧ. លោក សុខា"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                លេខទូរស័ព្ទអតិថិជន
              </label>
              <input
                type="text"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="012 345 678"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">
                វិធីសាស្ត្រទូទាត់
              </label>
              <select
                value={paymentMethod}
                onChange={(e) =>
                  setPaymentMethod(e.target.value as 'cash' | 'khqr' | 'installment')
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              >
                <option value="khqr">KHQR (ACLEDA / Wing / ABA)</option>
                <option value="cash">សាច់ប្រាក់ (Cash)</option>
                <option value="installment">បង់រំលស់ (Installment)</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50 transition"
          >
            <ShoppingCart className="h-5 w-5" />
            <span>{submitting ? 'កំពុងកត់ត្រា...' : 'បញ្ជាក់ការលក់ & កាត់ស្តុក'}</span>
          </button>
        </form>
      )}
    </div>
  );
}