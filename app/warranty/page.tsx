'use client';

import { useEffect, useState, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import {
  Search,
  ShieldCheck,
  RefreshCw,
  Smartphone,
  User,
  Phone,
  Calendar,
  FileText,
  CheckCircle2,
  Send,
  X,
} from 'lucide-react';

interface WarrantyItem {
  id: string;
  sell_price: number;
  created_at: string;
  sales: {
    invoice_no: string;
    customer_name: string;
    customer_phone: string | null;
    payment_method: string;
    created_at: string;
  } | null;
  phone_units: {
    imei: string;
    storage: string;
    color: string;
    models: {
      brand: string;
      name: string;
    } | null;
  } | null;
}

export default function WarrantyPage() {
  const [records, setRecords] = useState<WarrantyItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifyingId, setNotifyingId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  async function loadWarrantyRecords() {
    setLoading(true);
    const { data, error } = await supabase
      .from('sale_items')
      .select(
        `
        id,
        sell_price,
        created_at,
        sales (
          invoice_no,
          customer_name,
          customer_phone,
          payment_method,
          created_at
        ),
        phone_units (
          imei,
          storage,
          color,
          models (
            brand,
            name
          )
        )
      `
      )
      .order('created_at', { ascending: false });

    if (!error && data) {
      setRecords(data as unknown as WarrantyItem[]);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadWarrantyRecords();
  }, []);

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(null), 4000);
    return () => clearTimeout(t);
  }, [message]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return records;
    return records.filter((r) => {
      const imei = r.phone_units?.imei?.toLowerCase() || '';
      const model = r.phone_units?.models
        ? `${r.phone_units.models.brand} ${r.phone_units.models.name}`.toLowerCase()
        : '';
      const customer = r.sales?.customer_name?.toLowerCase() || '';
      const phone = r.sales?.customer_phone?.toLowerCase() || '';
      const invoice = r.sales?.invoice_no?.toLowerCase() || '';
      return (
        imei.includes(q) ||
        model.includes(q) ||
        customer.includes(q) ||
        phone.includes(q) ||
        invoice.includes(q)
      );
    });
  }, [records, searchQuery]);

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('km-KH', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  async function handleSendWarrantyNotice(item: WarrantyItem) {
    setNotifyingId(item.id);
    setMessage(null);

    try {
      const modelName = item.phone_units?.models
        ? `${item.phone_units.models.brand} ${item.phone_units.models.name}`
        : 'ទូរស័ព្ទ';
      const invoiceNo = item.sales?.invoice_no || '-';
      const customerName = item.sales?.customer_name || 'អតិថិជនទូទៅ';
      const customerPhone = item.sales?.customer_phone || '-';
      const purchaseDate = formatDate(item.sales?.created_at || item.created_at);

      const notes = [
        '━━━━━━━━━━━━━━',
        `🧾 វិក្កយបត្រ: ${invoiceNo}`,
        `👤 អតិថិជន: ${customerName} (${customerPhone})`,
        `📅 កាលបរិច្ឆេទទិញ: ${purchaseDate}`,
        `🛡️ ស្ថានភាព: បានផ្ទៀងផ្ទាត់ការធានា`,
      ].join('\n');

      const res = await fetch('/api/telegram/notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event: 'sale',
          title: `🛡️ ឆែកការធានា | ${modelName}`,
          imei: item.phone_units?.imei || undefined,
          storage: item.phone_units?.storage || undefined,
          color: item.phone_units?.color || undefined,
          sellPrice: Number(item.sell_price || 0),
          notes,
        }),
      });

      const data = await res.json();
      if (data?.ok) {
        setMessage({
          type: 'success',
          text: `បានផ្ញើព័ត៌មានធានា (${invoiceNo}) ចូល Telegram រួចរាល់!`,
        });
      } else {
        setMessage({
          type: 'error',
          text: data?.error || 'មិនអាចផ្ញើដំណឹងធានាបានទេ',
        });
      }
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'មានបញ្ហាក្នុងការផ្ញើដំណឹង';
      setMessage({ type: 'error', text: errMsg });
    } finally {
      setNotifyingId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0b1322]">ឆែកការធានា (Warranty)</h1>
          <p className="text-sm text-slate-500">
            ស្វែងរកប្រវត្តិលក់ និងការធានាតាមលេខ IMEI លេខទូរស័ព្ទ ឬលេខវិក្កយបត្រ
          </p>
        </div>
        <button
          type="button"
          onClick={loadWarrantyRecords}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-sm w-fit"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>ធ្វើបច្ចុប្បន្នភាព</span>
        </button>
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

      {/* កាតសង្ខេប */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-[#0b1322] border border-[#d4af37]/40 p-5 shadow-sm flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#d4af37]/20 text-[#fceabb] shrink-0">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-300">ទូរស័ព្ទលក់ចេញសរុប</p>
            <p className="text-2xl font-bold text-[#fceabb]">
              {loading ? '...' : records.length}{' '}
              <span className="text-sm font-normal text-slate-400">គ្រឿង</span>
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-sm flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 shrink-0">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">លទ្ធផលស្វែងរក</p>
            <p className="text-2xl font-bold text-[#0b1322]">
              {loading ? '...' : filteredRecords.length}{' '}
              <span className="text-sm font-normal text-slate-400">កំណត់ត្រា</span>
            </p>
          </div>
        </div>
      </div>

      {/* ប្រអប់ស្វែងរក */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="វាយ ឬស្កេន IMEI, លេខវិក្កយបត្រ, ឈ្មោះ ឬលេខទូរស័ព្ទភ្ញៀវ..."
          className="w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 py-3 text-sm shadow-sm focus:border-[#d4af37] focus:ring-2 focus:ring-[#d4af37]/20 focus:outline-none transition"
        />
      </div>

      {/* តារាងប្រវត្តិលក់ & ធានា */}
      <div className="rounded-2xl bg-white border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center gap-2 bg-slate-50/50">
          <FileText className="h-4 w-4 text-[#0b1322]" />
          <h2 className="font-bold text-[#0b1322] text-sm">
            បញ្ជីប្រវត្តិការធានា ({filteredRecords.length})
          </h2>
        </div>

        {loading ? (
          <p className="p-10 text-center text-sm text-slate-400">កំពុងទាញទិន្នន័យ...</p>
        ) : filteredRecords.length === 0 ? (
          <p className="p-10 text-center text-sm text-slate-400">
            {searchQuery ? 'រកមិនឃើញទិន្នន័យត្រូវនឹងការស្វែងរកទេ' : 'មិនទាន់មានប្រវត្តិលក់នៅឡើយទេ'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="px-5 py-3 font-semibold">វិក្កយបត្រ</th>
                  <th className="px-5 py-3 font-semibold">ម៉ូដែល / IMEI</th>
                  <th className="px-5 py-3 font-semibold">អតិថិជន</th>
                  <th className="px-5 py-3 font-semibold">កាលបរិច្ឆេទទិញ</th>
                  <th className="px-5 py-3 font-semibold text-right">តម្លៃលក់</th>
                  <th className="px-5 py-3 font-semibold text-right">Telegram</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRecords.map((item) => {
                  const modelName = item.phone_units?.models
                    ? `${item.phone_units.models.brand} ${item.phone_units.models.name}`
                    : 'ទូរស័ព្ទ';
                  const isSending = notifyingId === item.id;
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition">
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#0b1322]">
                        {item.sales?.invoice_no || '-'}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <Smartphone className="h-4 w-4 text-[#b88b1e] shrink-0" />
                          <div>
                            <p className="font-bold text-[#0b1322] text-xs">{modelName}</p>
                            <p className="text-[11px] font-mono text-slate-500">
                              {item.phone_units?.imei || '-'}
                              {item.phone_units?.storage ? ` • ${item.phone_units.storage}` : ''}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-xs">
                        <div className="flex items-center gap-1.5 text-slate-800 font-medium">
                          <User className="h-3.5 w-3.5 text-slate-400" />
                          <span>{item.sales?.customer_name || 'អតិថិជនទូទៅ'}</span>
                        </div>
                        {item.sales?.customer_phone && (
                          <div className="flex items-center gap-1.5 text-slate-500 mt-0.5">
                            <Phone className="h-3 w-3 text-slate-400" />
                            <span>{item.sales.customer_phone}</span>
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-slate-400" />
                          <span>{formatDate(item.sales?.created_at || item.created_at)}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-right font-bold text-[#b88b1e]">
                        ${Number(item.sell_price || 0).toLocaleString()}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          disabled={isSending}
                          onClick={() => handleSendWarrantyNotice(item)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0b1322] border border-[#d4af37]/40 px-3 py-1.5 text-[11px] font-semibold text-[#fceabb] hover:bg-slate-800 disabled:opacity-50 transition"
                        >
                          <Send className="h-3 w-3 text-[#d4af37]" />
                          <span>{isSending ? 'កំពុងផ្ញើ...' : 'ផ្ញើធានា'}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}