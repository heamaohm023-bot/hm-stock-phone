'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import {
  Plus,
  Search,
  Wrench,
  Smartphone,
  Headphones,
  Plug,
  Clock,
  CheckCircle2,
  Package,
  RefreshCw,
  ArrowRight,
} from 'lucide-react';

type RepairStatus =
  | 'received'
  | 'checking'
  | 'waiting_parts'
  | 'repairing'
  | 'ready'
  | 'picked_up'
  | 'cancelled';

type DeviceType = 'phone' | 'accessory' | 'appliance';

interface RepairTicket {
  id: string;
  ticket_no: string;
  customer_name: string;
  customer_phone: string;
  device_type: DeviceType;
  brand: string | null;
  model_name: string;
  imei_or_serial: string | null;
  issue_summary: string;
  technician_name: string | null;
  status: RepairStatus;
  deposit_amount: number;
  labor_fee: number;
  total_price: number;
  promised_at: string | null;
  created_at: string;
}

const STATUS_META: Record<
  RepairStatus,
  { label: string; badgeClass: string; cardClass: string }
> = {
  received: {
    label: 'ទទួលថ្មី',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    cardClass: 'border-sky-200/70 bg-sky-50/40',
  },
  checking: {
    label: 'កំពុងត្រួតពិនិត្យ',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    cardClass: 'border-indigo-200/70 bg-indigo-50/40',
  },
  waiting_parts: {
    label: 'រង់ចាំគ្រឿង',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    cardClass: 'border-amber-200/70 bg-amber-50/40',
  },
  repairing: {
    label: 'កំពុងជួសជុល',
    badgeClass: 'bg-violet-50 text-violet-700 border-violet-200',
    cardClass: 'border-violet-200/70 bg-violet-50/40',
  },
  ready: {
    label: 'ជួសជុលរួចរាល់',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    cardClass: 'border-emerald-200/70 bg-emerald-50/40',
  },
  picked_up: {
    label: 'ប្រគល់រួច',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    cardClass: 'border-slate-200 bg-slate-50',
  },
  cancelled: {
    label: 'បោះបង់',
    badgeClass: 'bg-red-50 text-red-700 border-red-200',
    cardClass: 'border-red-200/70 bg-red-50/40',
  },
};

const SUMMARY_KEYS: RepairStatus[] = [
  'received',
  'waiting_parts',
  'repairing',
  'ready',
  'picked_up',
];

function DeviceIcon({ type }: { type: DeviceType }) {
  if (type === 'accessory') return <Headphones className="h-4 w-4 text-slate-500" />;
  if (type === 'appliance') return <Plug className="h-4 w-4 text-slate-500" />;
  return <Smartphone className="h-4 w-4 text-slate-500" />;
}

export default function RepairsPage() {
  const [tickets, setTickets] = useState<RepairTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | RepairStatus>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | DeviceType>('all');

  async function loadTickets() {
    setLoading(true);
    const { data, error } = await supabase
      .from('repair_tickets')
      .select(
        'id, ticket_no, customer_name, customer_phone, device_type, brand, model_name, imei_or_serial, issue_summary, technician_name, status, deposit_amount, labor_fee, total_price, promised_at, created_at'
      )
      .order('created_at', { ascending: false });

    if (!error && data) {
      setTickets(data as RepairTicket[]);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadTickets();
  }, []);

  const counts = useMemo(() => {
    const map: Record<RepairStatus, number> = {
      received: 0,
      checking: 0,
      waiting_parts: 0,
      repairing: 0,
      ready: 0,
      picked_up: 0,
      cancelled: 0,
    };
    for (const t of tickets) {
      if (map[t.status] !== undefined) map[t.status] += 1;
    }
    return map;
  }, [tickets]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickets.filter((t) => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (typeFilter !== 'all' && t.device_type !== typeFilter) return false;
      if (!q) return true;
      const hay = [
        t.ticket_no,
        t.customer_name,
        t.customer_phone,
        t.brand || '',
        t.model_name,
        t.imei_or_serial || '',
        t.issue_summary,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [tickets, search, statusFilter, typeFilter]);

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0b1322]">បញ្ជីជួសជុល (Repairs)</h1>
          <p className="text-sm text-slate-500">
            តាមដានស្ថានភាពសំបុត្រជួសជុល ទូរស័ព្ទ គ្រឿងបន្លាស់ និងគ្រឿងបរិក្ខារផ្ទះ
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadTickets}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>ផ្ទុកឡើងវិញ</span>
          </button>
          <Link
            href="/repairs/new"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b1322] border border-[#d4af37]/50 px-4 py-2.5 text-xs font-bold text-[#fceabb] hover:bg-slate-800 transition shadow-sm"
          >
            <Plus className="h-4 w-4 text-[#d4af37]" />
            <span>ទទួលគ្រឿងជួសជុលថ្មី</span>
          </Link>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {SUMMARY_KEYS.map((key) => {
          const meta = STATUS_META[key];
          const active = statusFilter === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setStatusFilter(active ? 'all' : key)}
              className={`rounded-2xl border p-4 text-left transition ${meta.cardClass} ${
                active ? 'ring-2 ring-[#d4af37]' : 'hover:shadow-sm'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>{meta.label}</span>
                {key === 'ready' ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                ) : key === 'waiting_parts' ? (
                  <Package className="h-4 w-4 text-amber-600" />
                ) : key === 'repairing' ? (
                  <Wrench className="h-4 w-4 text-violet-600" />
                ) : (
                  <Clock className="h-4 w-4 text-slate-500" />
                )}
              </div>
              <p className="mt-2 text-2xl font-bold text-[#0b1322]">{counts[key]}</p>
            </button>
          );
        })}
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ស្វែងរកតាមលេខសំបុត្រ, ឈ្មោះភ្ញៀវ, លេខទូរស័ព្ទ, ម៉ូដែល ឬ IMEI..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-10 pr-3.5 py-2.5 text-sm focus:bg-white focus:border-[#d4af37] focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | RepairStatus)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-[#d4af37] focus:outline-none"
        >
          <option value="all">គ្រប់ស្ថានភាព</option>
          {Object.entries(STATUS_META).map(([k, v]) => (
            <option key={k} value={k}>
              {v.label} ({counts[k as RepairStatus]})
            </option>
          ))}
        </select>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as 'all' | DeviceType)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-[#d4af37] focus:outline-none"
        >
          <option value="all">គ្រប់ប្រភេទឧបករណ៍</option>
          <option value="phone">ទូរស័ព្ទ</option>
          <option value="accessory">គ្រឿងបន្លាស់</option>
          <option value="appliance">គ្រឿងបរិក្ខារផ្ទះ</option>
        </select>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        {loading ? (
          <div className="p-12 text-center text-sm text-slate-500">កំពុងទាញបញ្ជីជួសជុល...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Wrench className="mx-auto h-8 w-8 text-slate-300" />
            <p className="text-sm font-medium text-slate-600">មិនទាន់មានសំបុត្រជួសជុលត្រូវគ្នាទេ</p>
            <Link
              href="/repairs/new"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b1322] px-4 py-2 text-xs font-bold text-[#fceabb]"
            >
              <Plus className="h-3.5 w-3.5 text-[#d4af37]" />
              <span>បង្កើតសំបុត្រដំបូង</span>
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/80 text-xs font-bold text-slate-600">
                <tr>
                  <th className="px-4 py-3">លេខសំបុត្រ</th>
                  <th className="px-4 py-3">អតិថិជន</th>
                  <th className="px-4 py-3">ឧបករណ៍ និងបញ្ហា</th>
                  <th className="px-4 py-3">ស្ថានភាព</th>
                  <th className="px-4 py-3 text-right">តម្លៃ / កក់</th>
                  <th className="px-4 py-3">កំណត់ប្រគល់</th>
                  <th className="px-4 py-3 text-right">សកម្មភាព</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((t) => {
                  const meta = STATUS_META[t.status] || STATUS_META.received;
                  return (
                    <tr key={t.id} className="hover:bg-slate-50/70 transition">
                      <td className="px-4 py-3 font-mono text-xs font-bold text-[#0b1322] whitespace-nowrap">
                        {t.ticket_no}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-800">{t.customer_name}</p>
                        <p className="text-xs text-slate-500">{t.customer_phone}</p>
                      </td>
                      <td className="px-4 py-3 max-w-xs">
                        <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                          <DeviceIcon type={t.device_type} />
                          <span className="truncate">
                            {t.brand ? `${t.brand} ` : ''}
                            {t.model_name}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 truncate">{t.issue_summary}</p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <p className="font-bold text-[#0b1322]">
                          ${Number(t.total_price || 0).toLocaleString()}
                        </p>
                        <p className="text-[11px] text-emerald-600">
                          កក់: ${Number(t.deposit_amount || 0).toLocaleString()}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                        {t.promised_at || '—'}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <Link
                          href={`/repairs/${t.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0b1322] hover:border-[#d4af37] hover:bg-amber-50/40 transition"
                        >
                          <span>លម្អិត</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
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