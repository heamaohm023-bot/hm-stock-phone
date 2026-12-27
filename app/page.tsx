'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useAuthRole } from '@/lib/useAuthRole';
import {
  Smartphone,
  ShoppingCart,
  DollarSign,
  PlusCircle,
  TrendingUp,
  ArrowRight,
  Package,
  Headphones,
  ShieldCheck,
  RefreshCw,
  AlertTriangle,
  Send,
  CheckCircle2,
} from 'lucide-react';

interface RecentSale {
  id: string;
  invoice_no: string;
  customer_name: string;
  total_amount: number;
  payment_method: string;
  created_at: string;
}

interface AccessorySummaryRow {
  quantity: number | null;
  sell_price: number | null;
  min_stock?: number | null;
}

export default function DashboardPage() {
  const { isAdmin } = useAuthRole();
  const [loading, setLoading] = useState(true);
  const [inStockCount, setInStockCount] = useState(0);
  const [stockValue, setStockValue] = useState(0);
  const [accTotalQty, setAccTotalQty] = useState(0);
  const [accStockValue, setAccStockValue] = useState(0);
  const [accLowStockCount, setAccLowStockCount] = useState(0);
  const [todaySalesCount, setTodaySalesCount] = useState(0);
  const [todayRevenue, setTodayRevenue] = useState(0);
  const [recentSales, setRecentSales] = useState<RecentSale[]>([]);
  const [sendingReport, setSendingReport] = useState(false);
  const [reportMsg, setReportMsg] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  async function loadDashboard() {
    setLoading(true);
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const [stockRes, accRes, todaySalesRes, latestRes] = await Promise.all([
        supabase.from('phone_units').select('sell_price').eq('status', 'in_stock'),
        supabase.from('accessories').select('quantity, sell_price, min_stock'),
        supabase
          .from('sales')
          .select('total_amount')
          .gte('created_at', today.toISOString()),
        supabase
          .from('sales')
          .select('id, invoice_no, customer_name, total_amount, payment_method, created_at')
          .order('created_at', { ascending: false })
          .limit(5),
      ]);

      if (stockRes.data) {
        setInStockCount(stockRes.data.length);
        const totalVal = stockRes.data.reduce(
          (sum, item) => sum + Number(item.sell_price || 0),
          0
        );
        setStockValue(totalVal);
      }

      let accData = accRes.data as AccessorySummaryRow[] | null;
      if (accRes.error && accRes.error.message.includes('min_stock')) {
        const fallbackAcc = await supabase
          .from('accessories')
          .select('quantity, sell_price');
        accData = (fallbackAcc.data as AccessorySummaryRow[] | null) ?? null;
      }

      if (accData) {
        const totalQty = accData.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
        const totalVal = accData.reduce(
          (sum, item) => sum + Number(item.quantity || 0) * Number(item.sell_price || 0),
          0
        );
        const lowCount = accData.filter(
          (item) => Number(item.quantity || 0) <= Number(item.min_stock ?? 3)
        ).length;
        setAccTotalQty(totalQty);
        setAccStockValue(totalVal);
        setAccLowStockCount(lowCount);
      }

      if (todaySalesRes.data) {
        setTodaySalesCount(todaySalesRes.data.length);
        const rev = todaySalesRes.data.reduce(
          (sum, item) => sum + Number(item.total_amount || 0),
          0
        );
        setTodayRevenue(rev);
      }

      if (latestRes.data) {
        setRecentSales(latestRes.data as RecentSale[]);
      }
    } catch {
      // ទុកស្ងៀមបើតារាងមិនទាន់មានទិន្នន័យ
    } finally {
      setLoading(false);
    }
  }

  async function handleSendDailyReport() {
    if (!isAdmin) return;
    setSendingReport(true);
    setReportMsg(null);
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      const res = await fetch('/api/telegram/daily-report', {
        method: 'GET',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        cache: 'no-store',
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error || `HTTP ${res.status}`);
      }
      setReportMsg({
        type: 'success',
        text: `បានផ្ញើ Daily Report ថ្ងៃទី ${json.date} ចូល Telegram រួចរាល់!`,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'មិនអាចផ្ញើ Daily Report បានទេ';
      setReportMsg({ type: 'error', text: msg });
    } finally {
      setSendingReport(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  const paymentLabel = (method: string) => {
    switch (method) {
      case 'cash':
        return 'សាច់ប្រាក់';
      case 'aba':
        return 'ABA / KHQR';
      case 'installment':
        return 'បង់រំលស់';
      default:
        return method || 'ផ្សេងៗ';
    }
  };

  const combinedStockValue = stockValue + accStockValue;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0b1322]">ទំព័រដើម (Dashboard)</h1>
          <p className="text-sm text-slate-500">
            សង្ខេបទិន្នន័យស្តុកទូរស័ព្ទ គ្រឿងបន្លាស់ និងការលក់ប្រចាំថ្ងៃរបស់ ហាង ហ៊ា ម៉ៅ
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <button
              type="button"
              onClick={handleSendDailyReport}
              disabled={sendingReport}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50 transition shadow-sm"
            >
              <Send className={`h-3.5 w-3.5 ${sendingReport ? 'animate-pulse' : ''}`} />
              <span>{sendingReport ? 'កំពុងផ្ញើ...' : 'ផ្ញើ Daily Report'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={loadDashboard}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-sm"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>ធ្វើបច្ចុប្បន្នភាព</span>
          </button>
          <Link
            href="/pos"
            className="inline-flex items-center gap-2 rounded-xl bg-[#0b1322] border border-[#d4af37]/50 px-5 py-2.5 text-xs font-bold text-[#fceabb] hover:bg-slate-800 transition shadow-sm"
          >
            <ShoppingCart className="h-4 w-4 text-[#d4af37]" />
            <span>ចូលលក់ចេញ (POS)</span>
          </Link>
        </div>
      </div>

      {/* Report Feedback */}
      {reportMsg && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-xs sm:text-sm font-medium ${
            reportMsg.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {reportMsg.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0" />
          )}
          <span>{reportMsg.text}</span>
        </div>
      )}

      {/* កាតសង្ខេប ៥ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-sm flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0b1322] text-[#d4af37] shrink-0">
            <Smartphone className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">ទូរស័ព្ទក្នុងស្តុក</p>
            <p className="text-2xl font-bold text-[#0b1322]">
              {loading ? '...' : inStockCount}{' '}
              <span className="text-sm font-normal text-slate-400">គ្រឿង</span>
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-sm flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 border border-[#d4af37]/30 text-[#9a6f1d] shrink-0">
            <Headphones className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">គ្រឿងបន្លាស់</p>
            <p className="text-2xl font-bold text-[#0b1322]">
              {loading ? '...' : accTotalQty}{' '}
              <span className="text-sm font-normal text-slate-400">ដុំ</span>
            </p>
            {!loading && accLowStockCount > 0 && (
              <Link
                href="/accessories"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 hover:underline mt-0.5"
              >
                <AlertTriangle className="h-3 w-3" />
                <span>ជិតអស់ {accLowStockCount} មុខ</span>
              </Link>
            )}
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-sm flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#d4af37]/15 text-[#9a6f1d] shrink-0">
            <Package className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">តម្លៃស្តុកសរុប</p>
            <p className="text-2xl font-bold text-[#b88b1e]">
              {loading ? '...' : `$${combinedStockValue.toLocaleString()}`}
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-sm flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600 shrink-0">
            <TrendingUp className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">លក់បានថ្ងៃនេះ</p>
            <p className="text-2xl font-bold text-[#0b1322]">
              {loading ? '...' : todaySalesCount}{' '}
              <span className="text-sm font-normal text-slate-400">វិក្កយបត្រ</span>
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-[#0b1322] border border-[#d4af37]/40 p-5 shadow-sm flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#d4af37]/20 text-[#fceabb] shrink-0">
            <DollarSign className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-300">ចំណូលថ្ងៃនេះ</p>
            <p className="text-2xl font-bold text-[#fceabb]">
              {loading ? '...' : `$${todayRevenue.toLocaleString()}`}
            </p>
          </div>
        </div>
      </div>

      {/* ប៊ូតុងផ្លូវកាត់ (Quick Actions) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Link
          href="/stock-in"
          className="rounded-2xl bg-white border border-slate-200/80 p-4 shadow-sm hover:border-[#d4af37] hover:shadow-md transition flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <PlusCircle className="h-5 w-5 text-[#b88b1e]" />
            <span className="text-sm font-bold text-[#0b1322]">ទិញចូល</span>
          </div>
          <ArrowRight className="h-4 w-4 text-slate-400" />
        </Link>

        <Link
          href="/stock"
          className="rounded-2xl bg-white border border-slate-200/80 p-4 shadow-sm hover:border-[#d4af37] hover:shadow-md transition flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <Smartphone className="h-5 w-5 text-[#0b1322]" />
            <span className="text-sm font-bold text-[#0b1322]">មើលស្តុក</span>
          </div>
          <ArrowRight className="h-4 w-4 text-slate-400" />
        </Link>

        <Link
          href="/accessories"
          className="rounded-2xl bg-white border border-slate-200/80 p-4 shadow-sm hover:border-[#d4af37] hover:shadow-md transition flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <Headphones className="h-5 w-5 text-slate-600" />
            <span className="text-sm font-bold text-[#0b1322]">គ្រឿងបន្លាស់</span>
          </div>
          <ArrowRight className="h-4 w-4 text-slate-400" />
        </Link>

        <Link
          href="/warranty"
          className="rounded-2xl bg-white border border-slate-200/80 p-4 shadow-sm hover:border-[#d4af37] hover:shadow-md transition flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-5 w-5 text-emerald-600" />
            <span className="text-sm font-bold text-[#0b1322]">ឆែកធានា</span>
          </div>
          <ArrowRight className="h-4 w-4 text-slate-400" />
        </Link>
      </div>

      {/* តារាងការលក់ថ្មីៗ */}
      <div className="rounded-2xl bg-white border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <h2 className="font-bold text-[#0b1322] text-sm">ការលក់ថ្មីៗ (5 ចុងក្រោយ)</h2>
          <Link href="/pos" className="text-xs font-semibold text-[#9a6f1d] hover:underline">
            ទៅទំព័រលក់ចេញ →
          </Link>
        </div>

        {loading ? (
          <p className="p-8 text-center text-sm text-slate-400">កំពុងទាញទិន្នន័យ...</p>
        ) : recentSales.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-400">មិនទាន់មានការលក់នៅឡើយទេ</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="px-5 py-3 font-semibold">លេខវិក្កយបត្រ</th>
                  <th className="px-5 py-3 font-semibold">អតិថិជន</th>
                  <th className="px-5 py-3 font-semibold">វិធីទូទាត់</th>
                  <th className="px-5 py-3 font-semibold text-right">សរុប</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentSales.map((sale) => (
                  <tr key={sale.id} className="hover:bg-slate-50/80 transition">
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#0b1322]">
                      {sale.invoice_no}
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">{sale.customer_name}</td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
                        {paymentLabel(sale.payment_method)}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right font-bold text-[#b88b1e]">
                      ${Number(sale.total_amount || 0).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}