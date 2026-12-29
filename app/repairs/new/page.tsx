'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import {
  ArrowLeft,
  Save,
  Wrench,
  User,
  Smartphone,
  Headphones,
  Plug,
  CheckCircle2,
  X,
  RotateCcw,
  ShieldCheck,
  Calendar,
  DollarSign,
} from 'lucide-react';

type DeviceType = 'phone' | 'accessory' | 'appliance';

const BRAND_SUGGESTIONS: Record<DeviceType, string[]> = {
  phone: ['Apple', 'Samsung', 'OPPO', 'vivo', 'Xiaomi', 'HONOR', 'Huawei', 'Realme'],
  accessory: ['Apple', 'Samsung', 'Anker', 'Baseus', 'UGREEN', 'JBL', 'Sony'],
  appliance: ['HM', 'Xiaomi', 'Philips', 'Panasonic', 'LG', 'Samsung', 'Toshiba'],
};

const QUICK_COLORS = [
  { name: 'Black', hex: '#18181b' },
  { name: 'White', hex: '#ffffff' },
  { name: 'Silver', hex: '#cbd5e1' },
  { name: 'Natural Titanium', hex: '#a8a29e' },
  { name: 'Desert Titanium', hex: '#c8a98e' },
  { name: 'Blue', hex: '#2563eb' },
  { name: 'Gold', hex: '#d4af37' },
  { name: 'Pink', hex: '#f472b6' },
];

const STORAGE_OPTIONS = ['64GB', '128GB', '256GB', '512GB', '1TB'];

const QUICK_ISSUES: Record<DeviceType, string[]> = {
  phone: [
    'បែកអេក្រង់',
    'ថ្មស្រុត / រហ័សអស់ថ្ម',
    'ចូលទឹក',
    'រន្ធសាកមិនចូល',
    'មីក្រូ / Speaker ស្អក',
    'កាមេរ៉ាព្រិល / ញ័រ',
    'ប៊ូតុងសំឡេង / Power ខូច',
    'ជាប់ iCloud / Passcode',
  ],
  accessory: [
    'កាសឮម្ខាង',
    'ខ្សែសាកដាច់ / មិនចូលភ្លើង',
    'Power Bank មិនសាក',
    'ឆ្នាំងសាកក្ដៅខ្លាំង',
    'ប៊្លូធូសមិនភ្ជាប់',
  ],
  appliance: [
    'មិនបើកភ្លើង',
    'មិនក្ដៅ / មិនត្រជាក់',
    'លោត Breaker / ឆ្លងភ្លើង',
    'មានសំឡេងរំខានខ្លាំង',
    'ជ្រាបទឹក',
    'តេឡេ / ប៊ូតុងមិនដំណើរការ',
  ],
};

const WARRANTY_DAYS_OPTIONS = [0, 7, 15, 30, 60, 90];

function buildTicketPrefix() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `RP-${y}${m}${d}`;
}

async function getStaffAuthHeaders(): Promise<HeadersInit> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export default function NewRepairPage() {
  const router = useRouter();

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deviceType, setDeviceType] = useState<DeviceType>('phone');
  const [brand, setBrand] = useState('Apple');
  const [modelName, setModelName] = useState('');
  const [storage, setStorage] = useState('');
  const [color, setColor] = useState('');
  const [imeiOrSerial, setImeiOrSerial] = useState('');
  const [passcodeNote, setPasscodeNote] = useState('');
  const [issueSummary, setIssueSummary] = useState('');
  const [intakeChecklist, setIntakeChecklist] = useState<string[]>([]);
  const [technicianName, setTechnicianName] = useState('');
  const [depositAmount, setDepositAmount] = useState('');
  const [laborFee, setLaborFee] = useState('');
  const [warrantyDays, setWarrantyDays] = useState(30);
  const [promisedAt, setPromisedAt] = useState('');
  const [notes, setNotes] = useState('');

  const [modelSuggestions, setModelSuggestions] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    setPromisedAt(tomorrow);

    const params = new URLSearchParams(window.location.search);
    const t = params.get('type');
    if (t === 'phone' || t === 'accessory' || t === 'appliance') {
      handleSwitchDeviceType(t);
    }
  }, []);

  useEffect(() => {
    async function loadModelSuggestions() {
      const { data } = await supabase
        .from('models')
        .select('name')
        .order('name', { ascending: true });
      if (data) {
        setModelSuggestions(data.map((m: { name: string }) => m.name).filter(Boolean));
      }
    }
    loadModelSuggestions();
  }, []);

  useEffect(() => {
    if (!feedback) return;
    const t = setTimeout(() => setFeedback(null), 4500);
    return () => clearTimeout(t);
  }, [feedback]);

  function handleSwitchDeviceType(next: DeviceType) {
    setDeviceType(next);
    setIntakeChecklist([]);
    setIssueSummary('');
    setStorage('');
    setModelName('');
    setPasscodeNote('');
    if (next === 'phone') setBrand('Apple');
    else if (next === 'appliance') setBrand('HM');
    else setBrand('');
  }

  function toggleIssueChip(item: string) {
    const exists = intakeChecklist.includes(item);
    const nextList = exists
      ? intakeChecklist.filter((x) => x !== item)
      : [...intakeChecklist, item];
    setIntakeChecklist(nextList);

    if (!issueSummary.trim()) {
      setIssueSummary(nextList.join(', '));
    }
  }

  function handleReset() {
    setCustomerName('');
    setCustomerPhone('');
    setBrand(deviceType === 'appliance' ? 'HM' : deviceType === 'phone' ? 'Apple' : '');
    setModelName('');
    setStorage('');
    setColor('');
    setImeiOrSerial('');
    setPasscodeNote('');
    setIssueSummary('');
    setIntakeChecklist([]);
    setTechnicianName('');
    setDepositAmount('');
    setLaborFee('');
    setWarrantyDays(30);
    setNotes('');
    setFeedback(null);
  }

  const depositNum = Number(depositAmount || 0);
  const laborNum = Number(laborFee || 0);
  const balanceDue = Math.max(0, laborNum - depositNum);
  const finalModelDisplay =
    deviceType === 'phone' && storage && modelName.trim()
      ? `${modelName.trim()} (${storage})`
      : modelName.trim();

  async function generateTicketNo() {
    const prefix = buildTicketPrefix();
    const { data } = await supabase
      .from('repair_tickets')
      .select('ticket_no')
      .like('ticket_no', `${prefix}-%`)
      .order('ticket_no', { ascending: false })
      .limit(1);

    const lastNo = data?.[0]?.ticket_no || '';
    const lastSeq = Number(lastNo.split('-').pop() || 0);
    const nextSeq = String((Number.isFinite(lastSeq) ? lastSeq : 0) + 1).padStart(3, '0');
    return `${prefix}-${nextSeq}`;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);

    if (!customerName.trim() || !customerPhone.trim() || !modelName.trim()) {
      setFeedback({
        type: 'error',
        text: 'សូមបំពេញ ឈ្មោះអតិថិជន លេខទូរស័ព្ទ និងម៉ូដែលឧបករណ៍',
      });
      return;
    }

    const finalIssue = issueSummary.trim() || intakeChecklist.join(', ');
    if (!finalIssue) {
      setFeedback({
        type: 'error',
        text: 'សូមជ្រើស ឬបញ្ចូលបញ្ហាដែលត្រូវជួសជុល',
      });
      return;
    }

    const finalModelName =
      deviceType === 'phone' && storage
        ? `${modelName.trim()} (${storage})`
        : modelName.trim();

    setSaving(true);
    try {
      const ticketNo = await generateTicketNo();

      const { data: created, error } = await supabase
        .from('repair_tickets')
        .insert({
          ticket_no: ticketNo,
          customer_name: customerName.trim(),
          customer_phone: customerPhone.trim(),
          device_type: deviceType,
          brand: brand.trim() || null,
          model_name: finalModelName,
          color: color.trim() || null,
          imei_or_serial: imeiOrSerial.trim() || null,
          passcode_note: deviceType === 'phone' ? passcodeNote.trim() || null : null,
          issue_summary: finalIssue,
          intake_checklist: intakeChecklist,
          technician_name: technicianName.trim() || null,
          status: 'received',
          deposit_amount: depositNum,
          labor_fee: laborNum,
          parts_cost: 0,
          total_price: laborNum,
          warranty_days: warrantyDays,
          promised_at: promisedAt || null,
          notes: notes.trim() || null,
        })
        .select('id, ticket_no')
        .single();

      if (error || !created) {
        throw new Error(error?.message || 'មិនអាចបង្កើតសំបុត្រជួសជុលបានទេ');
      }

      await supabase.from('repair_logs').insert({
        ticket_id: created.id,
        status: 'received',
        message: `ទទួលគ្រឿងជួសជុលពី ${customerName.trim()} (${finalIssue})`,
        created_by: technicianName.trim() || 'Staff',
      });

      try {
        const authHeaders = await getStaffAuthHeaders();
        await fetch('/api/telegram/notify', {
          method: 'POST',
          headers: authHeaders,
          body: JSON.stringify({
            event: 'repair_new',
            title: `${ticketNo} — ${brand.trim()} ${finalModelName}`.trim(),
            customer: `${customerName.trim()} (${customerPhone.trim()})`,
            issue: finalIssue,
            deposit: depositNum,
            laborFee: laborNum,
            promisedAt: promisedAt || '-',
          }),
        });
      } catch {
        // មិនឱ្យរំខានការរក្សាទុកសំបុត្រទេ
      }

      setFeedback({
        type: 'success',
        text: `បង្កើតសំបុត្រជួសជុល ${created.ticket_no} បានជោគជ័យ!`,
      });

      router.push(`/repairs/${created.id}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'មានបញ្ហាក្នុងការរក្សាទុក';
      setFeedback({ type: 'error', text: msg });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0b1322]">ទទួលគ្រឿងជួសជុលថ្មី (New Repair)</h1>
          <p className="text-sm text-slate-500">
            កត់សំបុត្រជួសជុលសម្រាប់ ហាង ហ៊ា ម៉ៅ (ទូរស័ព្ទ, គ្រឿងបន្លាស់, គ្រឿងបរិក្ខារផ្ទះ)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
            <button
              type="button"
              onClick={() => handleSwitchDeviceType('phone')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                deviceType === 'phone'
                  ? 'bg-[#0b1322] text-[#fceabb]'
                  : 'text-slate-600 hover:text-[#0b1322]'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span>ទូរស័ព្ទ</span>
            </button>
            <button
              type="button"
              onClick={() => handleSwitchDeviceType('accessory')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                deviceType === 'accessory'
                  ? 'bg-[#0b1322] text-[#fceabb]'
                  : 'text-slate-600 hover:text-[#0b1322]'
              }`}
            >
              <Headphones className="h-3.5 w-3.5" />
              <span>គ្រឿងបន្លាស់</span>
            </button>
            <button
              type="button"
              onClick={() => handleSwitchDeviceType('appliance')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                deviceType === 'appliance'
                  ? 'bg-[#0b1322] text-[#fceabb]'
                  : 'text-slate-600 hover:text-[#0b1322]'
              }`}
            >
              <Plug className="h-3.5 w-3.5" />
              <span>គ្រឿងបរិក្ខារផ្ទះ</span>
            </button>
          </div>

          <Link
            href="/repairs"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>បញ្ជីជួសជុល</span>
          </Link>
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium ${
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

      <form onSubmit={handleSubmit} className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        <div className="xl:col-span-2 space-y-5">
          {/* Customer */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0b1322] border-b border-slate-100 pb-3">
              <User className="h-4 w-4 text-[#b88b1e]" />
              <span>ព័ត៌មានអតិថិជន</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  ឈ្មោះអតិថិជន *
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="ឧ. សុខា"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3.5 py-2.5 text-sm focus:bg-white focus:border-[#d4af37] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  លេខទូរស័ព្ទ *
                </label>
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="012 345 678"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3.5 py-2.5 text-sm focus:bg-white focus:border-[#d4af37] focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* Device & Issue */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0b1322] border-b border-slate-100 pb-3">
              <Wrench className="h-4 w-4 text-[#b88b1e]" />
              <span>ឧបករណ៍ និងបញ្ហាជួសជុល</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {/* ម៉ាក */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">ម៉ាក</label>
                <input
                  type="text"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="Apple / Samsung / HM"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3.5 py-2.5 text-sm focus:bg-white focus:border-[#d4af37] focus:outline-none"
                />
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {BRAND_SUGGESTIONS[deviceType].map((b) => {
                    const active = brand.toLowerCase() === b.toLowerCase();
                    return (
                      <button
                        key={b}
                        type="button"
                        onClick={() => setBrand(b)}
                        className={`rounded-lg border px-2 py-0.5 text-[11px] font-medium transition ${
                          active
                            ? 'border-[#d4af37] bg-[#0b1322] text-[#fceabb]'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-[#d4af37]/60 hover:bg-amber-50/40'
                        }`}
                      >
                        {b}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* ម៉ូដែល + Storage */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  ម៉ូដែល / ឈ្មោះឧបករណ៍ *
                </label>
                <input
                  type="text"
                  list="repair-model-suggestions"
                  value={modelName}
                  onChange={(e) => setModelName(e.target.value)}
                  placeholder="វាយស្វែងរក ឬបំពេញ..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3.5 py-2.5 text-sm focus:bg-white focus:border-[#d4af37] focus:outline-none"
                />
                <datalist id="repair-model-suggestions">
                  {modelSuggestions.map((name) => (
                    <option key={name} value={name} />
                  ))}
                </datalist>

                {deviceType === 'phone' && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {STORAGE_OPTIONS.map((sz) => {
                      const active = storage === sz;
                      return (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => setStorage(active ? '' : sz)}
                          className={`rounded-lg border px-2 py-0.5 text-[11px] font-semibold transition ${
                            active
                              ? 'border-[#d4af37] bg-amber-50 text-[#8a650d]'
                              : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300'
                          }`}
                        >
                          {sz}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* ពណ៌ */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">ពណ៌</label>
                <input
                  type="text"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  placeholder={deviceType === 'phone' ? 'Natural Titanium' : 'ស / ខ្មៅ / ទឹកប្រាក់'}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3.5 py-2.5 text-sm focus:bg-white focus:border-[#d4af37] focus:outline-none"
                />
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {QUICK_COLORS.map((c) => {
                    const active = color.toLowerCase() === c.name.toLowerCase();
                    return (
                      <button
                        key={c.name}
                        type="button"
                        title={c.name}
                        onClick={() => setColor(c.name)}
                        className={`h-5 w-5 rounded-full border transition-transform hover:scale-110 ${
                          active
                            ? 'ring-2 ring-[#d4af37] ring-offset-1 border-[#d4af37]'
                            : 'border-slate-300'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    );
                  })}
                </div>
              </div>
            </div>

            <div className={`grid grid-cols-1 gap-3.5 ${deviceType === 'phone' ? 'sm:grid-cols-2' : ''}`}>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {deviceType === 'phone' ? 'IMEI / Serial' : 'Serial / SKU'}
                </label>
                <input
                  type="text"
                  value={imeiOrSerial}
                  onChange={(e) => setImeiOrSerial(e.target.value)}
                  placeholder="ស្រេចចិត្ត"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3.5 py-2.5 text-sm font-mono focus:bg-white focus:border-[#d4af37] focus:outline-none"
                />
              </div>

              {deviceType === 'phone' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Passcode / កំណត់សុវត្ថិភាព
                  </label>
                  <input
                    type="text"
                    value={passcodeNote}
                    onChange={(e) => setPasscodeNote(e.target.value)}
                    placeholder="ឧ. 123456 ឬ មិនបាច់បើក"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3.5 py-2.5 text-sm focus:bg-white focus:border-[#d4af37] focus:outline-none"
                  />
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">
                បញ្ហាដែលត្រូវជួសជុល *
              </label>
              <input
                type="text"
                value={issueSummary}
                onChange={(e) => setIssueSummary(e.target.value)}
                placeholder="ឧ. បែកអេក្រង់ខាងក្រៅ, តេស្ត Touch"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-[#d4af37] focus:outline-none"
              />
              <div className="flex flex-wrap gap-1.5">
                {QUICK_ISSUES[deviceType].map((item) => {
                  const active = intakeChecklist.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleIssueChip(item)}
                      className={`rounded-full border px-3 py-1 text-[11px] font-medium transition ${
                        active
                          ? 'border-[#d4af37] bg-[#0b1322] text-[#fceabb]'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      + {item}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Pricing & Schedule */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0b1322] border-b border-slate-100 pb-3">
              <DollarSign className="h-4 w-4 text-[#b88b1e]" />
              <span>តម្លៃ ជាងទទួល និងការធានា</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  ថ្លៃឈ្នួល / ប៉ាន់ស្មាន ($)
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={laborFee}
                  onChange={(e) => setLaborFee(e.target.value)}
                  placeholder="0"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-[#d4af37] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  ប្រាក់កក់ ($)
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  placeholder="0"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-[#d4af37] focus:outline-none"
                />
              </div>
              <div>
                <label className="flex items-center gap-1 text-xs font-semibold text-slate-700 mb-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#b88b1e]" />
                  <span>ធានាជួសជុល</span>
                </label>
                <select
                  value={warrantyDays}
                  onChange={(e) => setWarrantyDays(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-[#d4af37] focus:outline-none"
                >
                  {WARRANTY_DAYS_OPTIONS.map((days) => (
                    <option key={days} value={days}>
                      {days === 0 ? 'គ្មានធានា' : `${days} ថ្ងៃ`}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  ជាងទទួលបន្ទុក
                </label>
                <input
                  type="text"
                  value={technicianName}
                  onChange={(e) => setTechnicianName(e.target.value)}
                  placeholder="ឈ្មោះជាង"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-[#d4af37] focus:outline-none"
                />
              </div>
              <div>
                <label className="flex items-center gap-1 text-xs font-semibold text-slate-700 mb-1.5">
                  <Calendar className="h-3.5 w-3.5 text-[#b88b1e]" />
                  <span>កាលបរិច្ឆេទកំណត់ប្រគល់</span>
                </label>
                <input
                  type="date"
                  value={promisedAt}
                  onChange={(e) => setPromisedAt(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-[#d4af37] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                កំណត់ចំណាំបន្ថែម
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="ឧ. ភ្ញៀវប្រញាប់, មានស្នាមស្រាលលើគែម..."
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-[#d4af37] focus:outline-none"
              />
            </div>
          </section>
        </div>

        {/* Preview */}
        <aside className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm space-y-4 xl:sticky xl:top-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <span className="text-xs font-bold uppercase text-slate-500">សំបុត្រមើលជាមុន</span>
            <span className="rounded-full bg-[#0b1322] px-2.5 py-0.5 text-[10px] font-semibold text-[#fceabb]">
              {buildTicketPrefix()}-XXX
            </span>
          </div>

          <div className="space-y-1.5 rounded-xl bg-slate-50 p-3.5 text-xs">
            <p className="text-sm font-bold text-[#0b1322]">
              {brand || 'Brand'} {finalModelDisplay || 'ឈ្មោះឧបករណ៍'}
            </p>
            {color && <p className="text-slate-500">ពណ៌: {color}</p>}
            <p className="text-slate-600">
              ភ្ញៀវ: <span className="font-semibold">{customerName || '—'}</span> •{' '}
              {customerPhone || '—'}
            </p>
            <p className="text-slate-600">
              បញ្ហា: <span className="font-medium">{issueSummary || intakeChecklist.join(', ') || '—'}</span>
            </p>
          </div>

          <div className="space-y-2 rounded-xl border border-slate-100 p-3.5 text-xs">
            <div className="flex justify-between text-slate-500">
              <span>ថ្លៃឈ្នួលប៉ាន់ស្មាន:</span>
              <span className="font-semibold text-slate-800">${laborNum.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-slate-500">
              <span>ប្រាក់កក់:</span>
              <span className="font-semibold text-emerald-600">${depositNum.toLocaleString()}</span>
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-2 font-bold text-[#0b1322]">
              <span>នៅសល់ត្រូវបង់:</span>
              <span>${balanceDue.toLocaleString()}</span>
            </div>
          </div>

          <div className="space-y-2">
            <button
              type="submit"
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0b1322] border border-[#d4af37]/50 py-3 text-sm font-bold text-[#fceabb] hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 transition"
            >
              <Save className="h-4 w-4 text-[#d4af37]" />
              <span>{saving ? 'កំពុងបង្កើតសំបុត្រ...' : 'រក្សាទុកសំបុត្រជួសជុល'}</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>សម្អាតទម្រង់</span>
            </button>
          </div>
        </aside>
      </form>
    </div>
  );
}