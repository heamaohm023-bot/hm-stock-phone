'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import {
  ArrowLeft,
  Wrench,
  User,
  Smartphone,
  Headphones,
  Plug,
  CheckCircle2,
  X,
  Plus,
  Trash2,
  Clock,
  ShieldCheck,
  Calendar,
  Save,
  Package,
  Printer,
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
  color: string | null;
  imei_or_serial: string | null;
  passcode_note: string | null;
  issue_summary: string;
  intake_checklist: string[] | null;
  technician_name: string | null;
  status: RepairStatus;
  deposit_amount: number;
  labor_fee: number;
  parts_cost: number;
  total_price: number;
  warranty_days: number;
  promised_at: string | null;
  completed_at: string | null;
  picked_up_at: string | null;
  notes: string | null;
  created_at: string;
}

interface RepairPart {
  id: string;
  ticket_id: string;
  accessory_id: string | null;
  part_name: string;
  qty: number;
  unit_cost: number;
  unit_price: number;
  stock_deducted?: boolean | null;
  created_at: string;
}

interface RepairLog {
  id: string;
  ticket_id: string;
  status: string;
  message: string | null;
  created_by: string | null;
  created_at: string;
}

interface AccessoryOption {
  id: string;
  name: string;
  sku: string | null;
  cost_price: number;
  sell_price: number;
  stock_qty: number;
}

interface SelectedPartDraft {
  accessory_id: string;
  part_name: string;
  qty: number;
  unit_cost: number;
  unit_price: number;
  stock_qty: number;
}

const STATUS_META: Record<RepairStatus, { label: string; badgeClass: string }> = {
  received: { label: 'ទទួលថ្មី', badgeClass: 'bg-sky-50 text-sky-700 border-sky-200' },
  checking: {
    label: 'កំពុងត្រួតពិនិត្យ',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  waiting_parts: {
    label: 'រង់ចាំគ្រឿង',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  repairing: {
    label: 'កំពុងជួសជុល',
    badgeClass: 'bg-violet-50 text-violet-700 border-violet-200',
  },
  ready: {
    label: 'ជួសជុលរួចរាល់',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  picked_up: { label: 'ប្រគល់រួច', badgeClass: 'bg-slate-100 text-slate-700 border-slate-200' },
  cancelled: { label: 'បោះបង់', badgeClass: 'bg-red-50 text-red-700 border-red-200' },
};

const STATUS_ORDER: RepairStatus[] = [
  'received',
  'checking',
  'waiting_parts',
  'repairing',
  'ready',
  'picked_up',
  'cancelled',
];

function formatDeviceTitle(brand?: string | null, modelName?: string | null) {
  const b = (brand || '').trim();
  const m = (modelName || '').trim();
  if (!b) return m;
  if (m.toLowerCase().startsWith(b.toLowerCase() + ' ')) return m;
  return `${b} ${m}`;
}

function DeviceIcon({ type }: { type: DeviceType }) {
  if (type === 'accessory') return <Headphones className="h-4 w-4 text-[#b88b1e]" />;
  if (type === 'appliance') return <Plug className="h-4 w-4 text-[#b88b1e]" />;
  return <Smartphone className="h-4 w-4 text-[#b88b1e]" />;
}

async function getStaffAuthHeaders(): Promise<HeadersInit> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function RepairDetailContent() {
  const params = useParams();
  const ticketId = String(params?.id || '');

  const [ticket, setTicket] = useState<RepairTicket | null>(null);
  const [parts, setParts] = useState<RepairPart[]>([]);
  const [logs, setLogs] = useState<RepairLog[]>([]);
  const [accessories, setAccessories] = useState<AccessoryOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [laborInput, setLaborInput] = useState('0');
  const [depositInput, setDepositInput] = useState('0');
  const [techInput, setTechInput] = useState('');
  const [statusNote, setStatusNote] = useState('');

  // Multi-select accessories state
  const [accSearch, setAccSearch] = useState('');
  const [selectedParts, setSelectedParts] = useState<SelectedPartDraft[]>([]);
  const [partName, setPartName] = useState('');
  const [partQty, setPartQty] = useState('1');
  const [partCost, setPartCost] = useState('');
  const [partPrice, setPartPrice] = useState('');
  const [deductStock, setDeductStock] = useState(true);

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  async function loadAll() {
    if (!ticketId) return;
    setLoading(true);
    try {
      const [tRes, pRes, lRes, aRes] = await Promise.all([
        supabase.from('repair_tickets').select('*').eq('id', ticketId).single(),
        supabase
          .from('repair_parts_used')
          .select('*')
          .eq('ticket_id', ticketId)
          .order('created_at', { ascending: true }),
        supabase
          .from('repair_logs')
          .select('*')
          .eq('ticket_id', ticketId)
          .order('created_at', { ascending: false }),
        supabase
          .from('accessories')
          .select('id, name, sku, cost_price, sell_price, stock_qty')
          .gt('stock_qty', 0)
          .not('name', 'ilike', '%ស្រោម%')
          .order('name', { ascending: true }),
      ]);

      if (tRes.data) {
        const loaded = tRes.data as RepairTicket;
        setTicket(loaded);
        setLaborInput(String(loaded.labor_fee || 0));
        setDepositInput(String(loaded.deposit_amount || 0));
        setTechInput(loaded.technician_name || '');
      }
      if (pRes.data) setParts(pRes.data as RepairPart[]);
      if (lRes.data) setLogs(lRes.data as RepairLog[]);
      if (aRes.data) setAccessories(aRes.data as AccessoryOption[]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, [ticketId]);

  useEffect(() => {
    if (!feedback) return;
    const t = setTimeout(() => setFeedback(null), 4000);
    return () => clearTimeout(t);
  }, [feedback]);

  const filteredAccessories = useMemo(() => {
    const q = accSearch.trim().toLowerCase();
    if (!q) return accessories;
    return accessories.filter((a) => a.name.toLowerCase().includes(q));
  }, [accessories, accSearch]);

  function toggleSelectAccessory(acc: AccessoryOption) {
    setSelectedParts((prev) => {
      const exists = prev.find((p) => p.accessory_id === acc.id);
      if (exists) return prev.filter((p) => p.accessory_id !== acc.id);
      return [
        ...prev,
        {
          accessory_id: acc.id,
          part_name: acc.name,
          qty: 1,
          unit_cost: Number(acc.cost_price || 0),
          unit_price: Number(acc.sell_price || 0),
          stock_qty: Number(acc.stock_qty || 0),
        },
      ];
    });
  }

  function updateSelectedPartQty(id: string, qty: number) {
    setSelectedParts((prev) =>
      prev.map((p) => (p.accessory_id === id ? { ...p, qty: Math.max(1, qty) } : p))
    );
  }

  const partsTotalPrice = useMemo(
    () => parts.reduce((sum, p) => sum + Number(p.unit_price || 0) * Number(p.qty || 1), 0),
    [parts]
  );

  const partsTotalCost = useMemo(
    () => parts.reduce((sum, p) => sum + Number(p.unit_cost || 0) * Number(p.qty || 1), 0),
    [parts]
  );

  const laborNum = Number(laborInput || 0);
  const depositNum = Number(depositInput || 0);
  const grandTotal = laborNum + partsTotalPrice;
  const balanceDue = Math.max(0, grandTotal - depositNum);
  const profitEstimate = grandTotal - partsTotalCost;

  async function syncTotals(
    nextPartsCost: number,
    nextPartsPrice: number,
    nextLabor = laborNum,
    nextDeposit = depositNum
  ) {
    if (!ticket) return;
    const nextTotal = nextLabor + nextPartsPrice;
    const { error } = await supabase
      .from('repair_tickets')
      .update({
        labor_fee: nextLabor,
        deposit_amount: nextDeposit,
        parts_cost: nextPartsCost,
        total_price: nextTotal,
        technician_name: techInput.trim() || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', ticket.id);

    if (error) throw new Error(error.message);
  }

  async function handleSavePricing() {
    if (!ticket) return;
    setSaving(true);
    try {
      await syncTotals(partsTotalCost, partsTotalPrice, laborNum, depositNum);
      await loadAll();
      setFeedback({ type: 'success', text: 'រក្សាទុកតម្លៃ និងជាងទទួលរួចរាល់!' });
    } catch {
      setFeedback({ type: 'error', text: 'មិនអាចរក្សាទុកតម្លៃបានទេ' });
    } finally {
      setSaving(false);
    }
  }

  async function handleChangeStatus(nextStatus: RepairStatus) {
    if (!ticket) return;
    setSaving(true);
    try {
      const now = new Date().toISOString();
      const updatePayload: Record<string, string | null> = {
        status: nextStatus,
        updated_at: now,
      };
      if (nextStatus === 'ready') updatePayload.completed_at = now;
      if (nextStatus === 'picked_up') updatePayload.picked_up_at = now;

      const { error } = await supabase
        .from('repair_tickets')
        .update(updatePayload)
        .eq('id', ticket.id);

      if (error) throw new Error(error.message);

      const label = STATUS_META[nextStatus].label;
      await supabase.from('repair_logs').insert({
        ticket_id: ticket.id,
        status: nextStatus,
        message: statusNote.trim() || `ប្តូរស្ថានភាពទៅ «${label}»`,
        created_by: techInput.trim() || 'Staff',
      });

      if (nextStatus === 'ready' || nextStatus === 'picked_up') {
        try {
          const authHeaders = await getStaffAuthHeaders();
          await fetch('/api/telegram/notify', {
            method: 'POST',
            headers: authHeaders,
            body: JSON.stringify({
              event: nextStatus === 'ready' ? 'repair_ready' : 'repair_picked_up',
              title: `${ticket.ticket_no} — ${formatDeviceTitle(ticket.brand, ticket.model_name)}`.trim(),
              customer: `${ticket.customer_name} (${ticket.customer_phone})`,
              status: label,
              totalPrice: grandTotal,
              balanceDue,
            }),
          });
        } catch {
          // ignore telegram failure
        }
      }

      setStatusNote('');
      await loadAll();
      setFeedback({ type: 'success', text: `បានប្តូរស្ថានភាពទៅ «${label}»!` });
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'មានបញ្ហាក្នុងការប្តូរស្ថានភាព',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleAddPart(e: React.FormEvent) {
    e.preventDefault();
    if (!ticket) return;

    // ករណីជ្រើសពីបញ្ជី checkbox បានច្រើនមុខ
    if (selectedParts.length > 0) {
      setSaving(true);
      try {
        const shouldDeduct = deductStock;
        const rows = selectedParts.map((p) => ({
          ticket_id: ticket.id,
          accessory_id: p.accessory_id,
          part_name: p.part_name,
          qty: p.qty,
          unit_cost: p.unit_cost,
          unit_price: p.unit_price,
          stock_deducted: shouldDeduct,
        }));

        const { error } = await supabase.from('repair_parts_used').insert(rows);
        if (error) throw new Error(error.message);

        if (shouldDeduct) {
          for (const p of selectedParts) {
            const nextQty = Math.max(0, p.stock_qty - p.qty);
            await supabase
              .from('accessories')
              .update({ stock_qty: nextQty })
              .eq('id', p.accessory_id);
          }
        }

        const addedCost = selectedParts.reduce((s, p) => s + p.unit_cost * p.qty, 0);
        const addedPrice = selectedParts.reduce((s, p) => s + p.unit_price * p.qty, 0);
        await syncTotals(partsTotalCost + addedCost, partsTotalPrice + addedPrice);

        const summary = selectedParts.map((p) => `${p.part_name} x${p.qty}`).join(', ');
        await supabase.from('repair_logs').insert({
          ticket_id: ticket.id,
          status: ticket.status,
          message: `បន្ថែមគ្រឿងបន្លាស់ (${selectedParts.length} មុខ): ${summary}`,
          created_by: techInput.trim() || 'Staff',
        });

        setSelectedParts([]);
        setAccSearch('');
        await loadAll();
        setFeedback({
          type: 'success',
          text: `បានបន្ថែមគ្រឿងបន្លាស់ ${selectedParts.length} មុខរួចរាល់!`,
        });
      } catch (err: unknown) {
        setFeedback({
          type: 'error',
          text: err instanceof Error ? err.message : 'មិនអាចបន្ថែមគ្រឿងបន្លាស់បានទេ',
        });
      } finally {
        setSaving(false);
      }
      return;
    }

    // ករណីវាយឈ្មោះទិញក្រៅដោយដៃ ១ មុខ
    const cleanName = partName.trim();
    const qty = Math.max(1, Number(partQty || 1));
    const unitCost = Number(partCost || 0);
    const unitPrice = Number(partPrice || 0);

    if (!cleanName) {
      setFeedback({ type: 'error', text: 'សូមធីកជ្រើសគ្រឿងបន្លាស់ ឬវាយឈ្មោះទិញក្រៅ' });
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase.from('repair_parts_used').insert({
        ticket_id: ticket.id,
        accessory_id: null,
        part_name: cleanName,
        qty,
        unit_cost: unitCost,
        unit_price: unitPrice,
        stock_deducted: false,
      });
      if (error) throw new Error(error.message);

      await syncTotals(partsTotalCost + unitCost * qty, partsTotalPrice + unitPrice * qty);

      await supabase.from('repair_logs').insert({
        ticket_id: ticket.id,
        status: ticket.status,
        message: `បន្ថែមគ្រឿងបន្លាស់: ${cleanName} x${qty} ($${unitPrice * qty})`,
        created_by: techInput.trim() || 'Staff',
      });

      setPartName('');
      setPartQty('1');
      setPartCost('');
      setPartPrice('');
      await loadAll();
      setFeedback({ type: 'success', text: `បានបន្ថែម «${cleanName}» រួចរាល់!` });
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'មិនអាចបន្ថែមគ្រឿងបន្លាស់បានទេ',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDeletePart(part: RepairPart) {
    if (!ticket) return;
    setSaving(true);
    try {
      if (part.stock_deducted && part.accessory_id) {
        const { data: acc } = await supabase
          .from('accessories')
          .select('stock_qty')
          .eq('id', part.accessory_id)
          .single();

        if (acc) {
          await supabase
            .from('accessories')
            .update({ stock_qty: Number(acc.stock_qty || 0) + Number(part.qty || 1) })
            .eq('id', part.accessory_id);
        }
      }

      const { error } = await supabase.from('repair_parts_used').delete().eq('id', part.id);
      if (error) throw new Error(error.message);

      const nextPartsCost = Math.max(
        0,
        partsTotalCost - Number(part.unit_cost || 0) * Number(part.qty || 1)
      );
      const nextPartsPrice = Math.max(
        0,
        partsTotalPrice - Number(part.unit_price || 0) * Number(part.qty || 1)
      );
      await syncTotals(nextPartsCost, nextPartsPrice);

      await supabase.from('repair_logs').insert({
        ticket_id: ticket.id,
        status: ticket.status,
        message: `ដកគ្រឿងបន្លាស់: ${part.part_name} × ${part.qty}`,
        created_by: techInput.trim() || 'Staff',
      });

      await loadAll();
      setFeedback({ type: 'success', text: `បានលុប «${part.part_name}» ចេញពីសំបុត្រ!` });
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'មិនអាចលុបគ្រឿងបន្លាស់បានទេ',
      });
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
        កំពុងផ្ទុកព័ត៌មានសំបុត្រជួសជុល...
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center space-y-3">
        <p className="text-sm font-semibold text-slate-700">រកសំបុត្រជួសជុលនេះមិនឃើញទេ</p>
        <Link
          href="/repairs"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b1322] px-4 py-2 text-xs font-bold text-[#fceabb]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>ត្រឡប់ទៅបញ្ជីជួសជុល</span>
        </Link>
      </div>
    );
  }

  const meta = STATUS_META[ticket.status] || STATUS_META.received;
  const deviceTitle = formatDeviceTitle(ticket.brand, ticket.model_name);

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold font-mono text-[#0b1322]">{ticket.ticket_no}</h1>
            <span
              className={`inline-flex rounded-full border px-3 py-0.5 text-xs font-bold ${meta.badgeClass}`}
            >
              {meta.label}
            </span>
          </div>
          <p className="text-sm text-slate-500 flex items-center gap-1.5">
            <DeviceIcon type={ticket.device_type} />
            <span>
              {deviceTitle} • {ticket.issue_summary}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl border border-[#d4af37]/60 bg-[#0b1322] px-4 py-2.5 text-xs font-bold text-[#fceabb] hover:bg-slate-800 transition"
          >
            <Printer className="h-4 w-4 text-[#d4af37]" />
            <span>Print បង្កាន់ដៃ</span>
          </button>
          <Link
            href="/repairs"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>ត្រឡប់ទៅបញ្ជីជួសជុល</span>
          </Link>
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium print:hidden ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{feedback.text}</span>
          </div>
          <button type="button" onClick={() => setFeedback(null)} className="p-1">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        {/* Left column */}
        <div className="xl:col-span-2 space-y-5">
          {/* Customer & Device Info */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="space-y-1.5">
              <p className="flex items-center gap-1.5 text-xs font-bold text-[#b88b1e]">
                <User className="h-3.5 w-3.5" />
                <span>ព័ត៌មានអតិថិជន</span>
              </p>
              <p className="font-bold text-[#0b1322]">{ticket.customer_name}</p>
              <p className="text-slate-600">{ticket.customer_phone}</p>
            </div>
            <div className="space-y-1.5">
              <p className="flex items-center gap-1.5 text-xs font-bold text-[#b88b1e]">
                <Wrench className="h-3.5 w-3.5" />
                <span>ព័ត៌មានឧបករណ៍</span>
              </p>
              <p className="font-semibold text-slate-800">
                {deviceTitle} {ticket.color ? `(${ticket.color})` : ''}
              </p>
              <p className="text-xs font-mono text-slate-500">
                IMEI/Serial: {ticket.imei_or_serial || '—'} | Passcode: {ticket.passcode_note || '—'}
              </p>
              <p className="text-xs text-slate-500 flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  ប្រគល់: {ticket.promised_at || '—'}
                </span>
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  ធានា: {ticket.warranty_days} ថ្ងៃ
                </span>
              </p>
            </div>
          </section>

          {/* Status Update */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm space-y-3 print:hidden">
            <h2 className="text-sm font-bold text-[#0b1322]">ប្តូរស្ថានភាពជួសជុល</h2>
            <input
              type="text"
              value={statusNote}
              onChange={(e) => setStatusNote(e.target.value)}
              placeholder="កំណត់ចំណាំមុនចុចប្តូរស្ថានភាព (ស្រេចចិត្ត)..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3.5 py-2 text-sm focus:bg-white focus:border-[#d4af37] focus:outline-none"
            />
            <div className="flex flex-wrap gap-2">
              {STATUS_ORDER.map((st) => {
                const active = ticket.status === st;
                return (
                  <button
                    key={st}
                    type="button"
                    disabled={saving || active}
                    onClick={() => handleChangeStatus(st)}
                    className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                      active
                        ? 'border-[#d4af37] bg-[#0b1322] text-[#fceabb]'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-[#d4af37] hover:bg-amber-50/40'
                    }`}
                  >
                    {STATUS_META[st].label}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Parts Used */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0b1322]">
              <Package className="h-4 w-4 text-[#b88b1e]" />
              <span>គ្រឿងបន្លាស់ដែលប្រើ ({parts.length})</span>
            </div>

            <form
              onSubmit={handleAddPart}
              className="space-y-3 rounded-xl bg-slate-50 p-3.5 print:hidden"
            >
              {/* ប្រអប់ស្វែងរក + បញ្ជី Checkbox រើសបានច្រើនមុខ */}
              <div className="space-y-2">
                <input
                  type="text"
                  value={accSearch}
                  onChange={(e) => setAccSearch(e.target.value)}
                  placeholder="ស្វែងរកគ្រឿងបន្លាស់ក្នុងស្តុក (រើសបានច្រើនមុខ)..."
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-[#d4af37] focus:outline-none"
                />
                <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                  {filteredAccessories.length === 0 ? (
                    <p className="p-3 text-center text-xs text-slate-400">
                      គ្មានគ្រឿងបន្លាស់ត្រូវគ្នាទេ
                    </p>
                  ) : (
                    filteredAccessories.map((a) => {
                      const picked = selectedParts.find((p) => p.accessory_id === a.id);
                      return (
                        <div
                          key={a.id}
                          className={`flex items-center justify-between gap-2 px-3 py-2 text-xs transition ${
                            picked ? 'bg-amber-50/70' : 'hover:bg-slate-50'
                          }`}
                        >
                          <label className="flex items-center gap-2 cursor-pointer flex-1 min-w-0">
                            <input
                              type="checkbox"
                              checked={Boolean(picked)}
                              onChange={() => toggleSelectAccessory(a)}
                              className="rounded border-slate-300"
                            />
                            <span className="truncate font-medium text-[#0b1322]">{a.name}</span>
                            <span className="shrink-0 text-[10px] text-slate-500">
                              (ស្តុក {a.stock_qty} • ${a.sell_price})
                            </span>
                          </label>
                          {picked && (
                            <input
                              type="number"
                              min="1"
                              max={a.stock_qty}
                              value={picked.qty}
                              onChange={(e) =>
                                updateSelectedPartQty(a.id, Number(e.target.value || 1))
                              }
                              className="w-14 rounded-lg border border-slate-300 bg-white px-2 py-1 text-center text-xs font-bold"
                            />
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* ឬវាយឈ្មោះទិញក្រៅដោយដៃ (បង្ហាញពេលមិនទាន់ធីកពីស្តុក) */}
              {selectedParts.length === 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-1">
                  <input
                    type="text"
                    value={partName}
                    onChange={(e) => setPartName(e.target.value)}
                    placeholder="ឬវាយឈ្មោះទិញក្រៅ..."
                    className="sm:col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-[#d4af37] focus:outline-none"
                  />
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={partCost}
                    onChange={(e) => setPartCost(e.target.value)}
                    placeholder="ដើម ($)"
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-[#d4af37] focus:outline-none"
                  />
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={partPrice}
                    onChange={(e) => setPartPrice(e.target.value)}
                    placeholder="គិតភ្ញៀវ ($)"
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-[#d4af37] focus:outline-none"
                  />
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={deductStock}
                    onChange={(e) => setDeductStock(e.target.checked)}
                    disabled={selectedParts.length === 0}
                    className="rounded border-slate-300"
                  />
                  <span>កាត់ស្តុកពី accessories ស្វ័យប្រវត្តិ</span>
                </label>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b1322] px-3.5 py-2 text-xs font-bold text-[#fceabb] hover:bg-slate-800 transition"
                >
                  <Plus className="h-3.5 w-3.5 text-[#d4af37]" />
                  <span>
                    {selectedParts.length > 0
                      ? `បន្ថែម (${selectedParts.length} មុខ)`
                      : 'បន្ថែមគ្រឿង'}
                  </span>
                </button>
              </div>
            </form>

            {parts.length > 0 && (
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 overflow-hidden">
                {parts.map((p) => {
                  const qty = Number(p.qty || 1);
                  const lineTotal = Number(p.unit_price || 0) * qty;
                  const isStock = Boolean(p.stock_deducted);

                  return (
                    <div
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-3 bg-slate-50/50 px-3.5 py-2.5 text-xs"
                    >
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-[#0b1322]">{p.part_name}</span>
                          <span className="rounded-md bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                            × {qty}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              isStock
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-amber-50 text-amber-800 border border-amber-200'
                            }`}
                          >
                            {isStock ? 'បានកាត់ស្តុក' : 'ទិញក្រៅ'}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500">
                          ឯកតា: ${Number(p.unit_price || 0).toLocaleString()} • ដើម: $
                          {(Number(p.unit_cost || 0) * qty).toLocaleString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-bold text-[#0b1322]">
                          ${lineTotal.toLocaleString()}
                        </span>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleDeletePart(p)}
                          className="rounded-lg p-1 text-red-500 hover:bg-red-50 disabled:opacity-50 print:hidden"
                          title="លុប"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Activity Logs */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm space-y-3 print:hidden">
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-[#0b1322]">
              <Clock className="h-4 w-4 text-[#b88b1e]" />
              <span>ប្រវត្តិសកម្មភាព (Logs)</span>
            </h2>
            {logs.length === 0 ? (
              <p className="text-xs text-slate-400">មិនទាន់មានកំណត់ត្រាទេ</p>
            ) : (
              <div className="space-y-2.5">
                {logs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-xl border border-slate-100 bg-slate-50/60 px-3.5 py-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between text-slate-500">
                      <span className="font-bold text-[#0b1322]">
                        {STATUS_META[log.status as RepairStatus]?.label || log.status}
                      </span>
                      <span>{new Date(log.created_at).toLocaleString('km-KH')}</span>
                    </div>
                    {log.message && <p className="mt-1 text-slate-700">{log.message}</p>}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right: Pricing Summary */}
        <aside className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm space-y-4 xl:sticky xl:top-6">
          <h2 className="text-sm font-bold text-[#0b1322] border-b border-slate-100 pb-3">
            សរុបតម្លៃ និងជាងទទួល
          </h2>

          <div className="space-y-3 print:hidden">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">ជាងទទួលបន្ទុក</label>
              <input
                type="text"
                value={techInput}
                onChange={(e) => setTechInput(e.target.value)}
                placeholder="ឈ្មោះជាង"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#d4af37] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">ថ្លៃឈ្នួល ($)</label>
              <input
                type="number"
                min="0"
                step="any"
                value={laborInput}
                onChange={(e) => setLaborInput(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#d4af37] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">ប្រាក់កក់ ($)</label>
              <input
                type="number"
                min="0"
                step="any"
                value={depositInput}
                onChange={(e) => setDepositInput(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#d4af37] focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-2 rounded-xl border border-slate-100 bg-slate-50/60 p-3.5 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>ថ្លៃឈ្នួល:</span>
              <span className="font-semibold">${laborNum.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>គ្រឿងបន្លាស់:</span>
              <span className="font-semibold">${partsTotalPrice.toLocaleString()}</span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 font-bold text-[#0b1322]">
              <span>សរុបត្រូវគិត:</span>
              <span>${grandTotal.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-emerald-700">
              <span>បានកក់:</span>
              <span>-${depositNum.toLocaleString()}</span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 font-bold text-base text-[#0b1322]">
              <span>នៅសល់ត្រូវបង់:</span>
              <span>${balanceDue.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-[11px] text-[#b88b1e] pt-1 print:hidden">
              <span>ចំណេញប៉ាន់ស្មាន:</span>
              <span className="font-bold">${profitEstimate.toLocaleString()}</span>
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={handleSavePricing}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0b1322] border border-[#d4af37]/50 py-3 text-sm font-bold text-[#fceabb] hover:bg-slate-800 transition print:hidden"
          >
            <Save className="h-4 w-4 text-[#d4af37]" />
            <span>រក្សាទុកតម្លៃ</span>
          </button>
        </aside>
      </div>
    </div>
  );
}

export default function RepairDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
          កំពុងផ្ទុកព័ត៌មានសំបុត្រជួសជុល...
        </div>
      }
    >
      <RepairDetailContent />
    </Suspense>
  );
}