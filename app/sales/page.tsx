'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import {
  ArrowLeft,
  Search,
  TrendingUp,
  DollarSign,
  Receipt,
  Send,
  CheckCircle2,
  X,
} from 'lucide-react';

interface SoldUnitRow {
  id: string;
  imei: string;
  storage: string | null;
  color: string | null;
  condition: string | null;
  cost_price: number | null;
  sell_price: number | null;
  sold_at?: string | null;
  created_at?: string | null;
  notes?: string | null;
  models?: { brand?: string; name?: string } | null;
}

export default function SalesHistoryPage() {
  const [rows, setRows] = useState<SoldUnitRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [sendingReport, setSendingReport] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    async function loadSales() {
      setLoading(true);
      const { data } = await supabase
        .from('phone_units')
        .select(
          'id, imei, storage, color, condition, cost_price, sell_price, created_at, notes, models(brand, name)'
        )
        .eq('status', 'sold')
        .order('created_at', { ascending: false });

      setRows((data as SoldUnitRow[]) || []);
      setLoading(false);
    }
    loadSales();
  }, []);

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(null), 4000);
    return () => clearTimeout(t);
  }, [message]);

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      const q = query.trim().toLowerCase();
      const modelText = `${r.models?.brand ?? ''} ${r.models?.name ?? ''} ${r.imei ?? ''} ${
        r.color ?? ''
      }`.toLowerCase();
      const matchesQuery = !q || modelText.includes(q);
      const rowDate = (r.sold_at || r.created_at || '').slice(0, 10);
      const matchesDate = !dateFilter || rowDate === dateFilter;
      return matchesQuery && matchesDate;
    });
  }, [rows, query, dateFilter]);

  const summary = useMemo(() => {
    let revenue = 0;
    let cost = 0;
    for (const r of filtered) {
      revenue += Number(r.sell_price || 0);
      cost += Number(r.cost_price || 0);
    }
    return { count: filtered.length, revenue, cost, profit: revenue - cost };
  }, [filtered]);

  async function handleSendDailyReport() {
    setSendingReport(true);
    setMessage(null);
    try {
      const res = await fetch('/api/telegram/daily-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: 'sales' }),
      });
      const data = await res.json();
      if (data?.ok) {
        setMessage({
          type: 'success',
          text: 'បានផ្ញើរបាយការណ៍ប្រចាំថ្ងៃចូល Telegram រួចរាល់!',
        });
      } else {
        setMessage({
          type: 'error',
          text: data?.error || 'មិនអាចផ្ញើរបាយការណ៍បានទេ',
        });
      }
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'មានបញ្ហាក្នុងការផ្ញើរបាយការណ៍';
      setMessage({ type: 'error', text: errMsg });
    } finally {
      setSendingReport(false);
    }
  }

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0b1322]">របាយការណ៍លក់ (Sales History)</h1>
          <p className="text-sm text-slate-500">
            ប្រវត្តិលក់តាម IMEI តម្លៃដើម និងប្រាក់ចំណេញរបស់ ហាង ហ៊ា ម៉ៅ
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSendDailyReport}
            disabled={sendingReport}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0b1322] border border-[#d4af37]/50 px-4 py-2.5 text-xs font-bold text-[#fceabb] hover:bg-slate-800 disabled:opacity-50 transition shadow-xs"
          >
            <Send className="h-3.5 w-3.5 text-[#d4af37]" />
            <span>{sendingReport ? 'កំពុងផ្ញើ...' : 'ផ្ញើរបាយការណ៍ថ្ងៃនេះ'}</span>
          </button>

          <Link
            href="/stock"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>ត្រឡប់ទៅស្តុក</span>
          </Link>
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
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>គ្រឿងដែលបានលក់</span>
            <Receipt className="h-4 w-4 text-[#b88b1e]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#0b1322]">{summary.count}</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>ចំណូលសរុប (Revenue)</span>
            <DollarSign className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-600">
            ${summary.revenue.toLocaleString()}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>ប្រាក់ចំណេញសុទ្ធ (Profit)</span>
            <TrendingUp className="h-4 w-4 text-[#b88b1e]" />
          </div>
          <p
            className={`mt-2 text-2xl font-bold ${
              summary.profit >= 0 ? 'text-[#0b1322]' : 'text-red-600'
            }`}
          >
            {summary.profit >= 0 ? '+' : ''}${summary.profit.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ស្វែងរកម៉ូដែល, ពណ៌ ឬលេខ IMEI..."
            className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-sm focus:border-[#d4af37] focus:outline-none"
          />
        </div>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-[#d4af37] focus:outline-none"
        />
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-bold text-slate-600">
            <tr>
              <th className="px-4 py-3">ម៉ូដែល</th>
              <th className="px-4 py-3">IMEI</th>
              <th className="px-4 py-3">ទំហំ / ពណ៌</th>
              <th className="px-4 py-3 text-right">ដើម</th>
              <th className="px-4 py-3 text-right">លក់</th>
              <th className="px-4 py-3 text-right">ចំណេញ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                  កំពុងទាញទិន្នន័យ...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                  មិនមានទិន្នន័យលក់ទេ
                </td>
              </tr>
            ) : (
              filtered.map((r) => {
                const cost = Number(r.cost_price || 0);
                const sell = Number(r.sell_price || 0);
                const profit = sell - cost;
                return (
                  <tr key={r.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3 font-semibold text-[#0b1322]">
                      {r.models?.brand ?? ''} {r.models?.name ?? '-'}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{r.imei}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {r.storage || '-'} • {r.color || '-'}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-600">${cost.toLocaleString()}</td>
                    <td className="px-4 py-3 text-right font-semibold text-emerald-600">
                      ${sell.toLocaleString()}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-bold ${
                        profit >= 0 ? 'text-[#b88b1e]' : 'text-red-600'
                      }`}
                    >
                      {profit >= 0 ? '+' : ''}${profit.toLocaleString()}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}