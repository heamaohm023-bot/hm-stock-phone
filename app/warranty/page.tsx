'use client';

import { useState } from 'react';
import {
  Search,
  ShieldCheck,
  ScanBarcode,
  Printer,
  X,
  Calendar,
  User,
  Phone,
  Smartphone,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Check,
} from 'lucide-react';
import ImeiScannerModal from '@/components/ImeiScannerModal';

interface SaleItemRow {
  id: string;
  sell_price?: number | null;
  phone_units: {
    id: string;
    imei: string;
    storage: string;
    color: string;
    sell_price?: number | null;
    models: { brand: string; name: string } | null;
  } | null;
}

interface SaleRecord {
  id: string;
  invoice_no: string;
  customer_name: string;
  customer_phone: string | null;
  total_amount: number;
  discount: number;
  payment_method: string;
  created_at: string;
  sale_items: SaleItemRow[];
}

function getWarrantyInfo(createdAt: string, months: number) {
  const saleDate = new Date(createdAt);
  const expiryDate = new Date(saleDate);
  expiryDate.setMonth(expiryDate.getMonth() + months);

  const now = new Date();
  const diffMs = expiryDate.getTime() - now.getTime();
  const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  return {
    saleDateStr: saleDate.toLocaleDateString('km-KH', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }),
    expiryDateStr: expiryDate.toLocaleDateString('km-KH', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }),
    daysLeft,
    isActive: daysLeft >= 0,
  };
}

export default function WarrantyPage() {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SaleRecord[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [warrantyMonths, setWarrantyMonths] = useState<number>(3);
  const [showScanner, setShowScanner] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<SaleRecord | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedReceipt, setCopiedReceipt] = useState(false);

  async function runSearch(searchTerm: string) {
    const q = searchTerm.trim();
    if (!q) return;
    setLoading(true);
    setErrorMsg(null);
    setHasSearched(true);
    try {
      const res = await fetch(`/api/warranty?q=${encodeURIComponent(q)}`, {
        cache: 'no-store',
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json?.error || 'មិនអាចស្វែងរកបានទេ');
      }
      setResults(json.data || []);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'មានបញ្ហាក្នុងការស្វែងរក');
      setResults([]);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    runSearch(query);
  }

  function handleCameraScan(code: string) {
    setShowScanner(false);
    setQuery(code);
    runSearch(code);
  }

  const modalSubtotal = selectedInvoice
    ? selectedInvoice.sale_items.reduce(
        (sum, item) => sum + Number(item.sell_price ?? item.phone_units?.sell_price ?? 0),
        0
      )
    : 0;
  const modalTotal = Number(selectedInvoice?.total_amount || 0);
  const modalDiscount = selectedInvoice
    ? Number(selectedInvoice.discount || 0) > 0
      ? Number(selectedInvoice.discount)
      : Math.max(0, modalSubtotal - modalTotal)
    : 0;
  const modalWarranty = selectedInvoice
    ? getWarrantyInfo(selectedInvoice.created_at, warrantyMonths)
    : null;
  const modalTotalKHR = Math.round(modalTotal * 4100);

  async function handleCopyReceipt() {
    if (!selectedInvoice || !modalWarranty) return;
    const itemLines = selectedInvoice.sale_items.map((item) => {
      const u = item.phone_units;
      const name = u?.models ? `${u.models.brand} ${u.models.name}` : 'ទូរស័ព្ទ';
      const price = Number(item.sell_price ?? u?.sell_price ?? 0);
      return `• ${name} (${u?.storage || '-'}, ${u?.color || '-'}) — $${price.toLocaleString()}${u?.imei ? ` [IMEI: ${u.imei}]` : ''}`;
    });

    const text = [
      `🛡️ វិក្កយបត្រ & ធានា — ហាង ហ៊ា ម៉ៅ`,
      `លេខវិក្កយបត្រ: ${selectedInvoice.invoice_no}`,
      `អតិថិជន: ${selectedInvoice.customer_name || 'អតិថិជនទូទៅ'}${selectedInvoice.customer_phone ? ` (${selectedInvoice.customer_phone})` : ''}`,
      `ថ្ងៃទិញ: ${modalWarranty.saleDateStr}`,
      `━━━━━━━━━━━━━━`,
      ...itemLines,
      `━━━━━━━━━━━━━━`,
      `💰 សរុប: $${modalTotal.toLocaleString()} (≈ ${modalTotalKHR.toLocaleString()} ៛)`,
      `⏳ ធានាដល់ថ្ងៃទី: ${modalWarranty.expiryDateStr} (${warrantyMonths} ខែ)`,
      `សូមអរគុណដែលបានគាំទ្រហាង ហ៊ា ម៉ៅ!`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopiedReceipt(true);
      setTimeout(() => setCopiedReceipt(false), 2000);
    } catch {
      // Ignore clipboard error
    }
  }

  return (
    <div className="space-y-5 min-w-0">
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #printable-warranty-receipt,
          #printable-warranty-receipt * {
            visibility: visible !important;
          }
          #printable-warranty-receipt {
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            box-shadow: none !important;
            border: none !important;
            background: white !important;
            padding: 20px !important;
            margin: 0 !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0b1322] flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-[#d4af37]" />
            <span>ពិនិត្យការធានា & វិក្កយបត្រ</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            ស្កេន IMEI ឬវាយលេខវិក្កយបត្រ (INV-xxxxxx) / លេខទូរស័ព្ទអតិថិជន
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-500">គណនាធានា:</span>
          <select
            value={warrantyMonths}
            onChange={(e) => setWarrantyMonths(Number(e.target.value))}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold text-[#0b1322] focus:border-[#d4af37] focus:outline-none"
          >
            <option value={1}>1 ខែ</option>
            <option value={3}>3 ខែ</option>
            <option value={6}>6 ខែ</option>
            <option value={12}>12 ខែ (1 ឆ្នាំ)</option>
          </select>
        </div>
      </div>

      {/* Search Bar */}
      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="វាយ IMEI, លេខវិក្កយបត្រ (INV-...), ឬលេខទូរស័ព្ទ..."
            className="w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 py-3 text-sm shadow-sm focus:border-[#d4af37] focus:ring-2 focus:ring-[#d4af37]/20 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-[#0b1322] border border-[#d4af37]/50 px-6 py-3 text-sm font-bold text-[#fceabb] hover:bg-slate-800 disabled:opacity-60 transition shrink-0"
        >
          {loading ? 'កំពុងស្វែងរក...' : 'ស្វែងរក'}
        </button>
        <button
          type="button"
          onClick={() => setShowScanner(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-[#0b1322] hover:bg-slate-50 transition shrink-0"
        >
          <ScanBarcode className="h-4 w-4 text-[#d4af37]" />
          <span>ស្កេន IMEI</span>
        </button>
      </form>

      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errorMsg}
        </div>
      )}

      {/* Results */}
      {!hasSearched ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-12 text-center text-sm text-slate-400">
          សូមវាយ ឬស្កេន IMEI ដើម្បីពិនិត្យមើលព័ត៌មានធានា និងបោះពុម្ពវិក្កយបត្រឡើងវិញ
        </div>
      ) : loading ? (
        <div className="rounded-2xl bg-white p-10 text-center text-sm text-slate-400 border border-slate-200/80">
          កំពុងស្វែងរកទិន្នន័យ...
        </div>
      ) : results.length === 0 ? (
        <div className="rounded-2xl bg-white p-10 text-center text-sm text-slate-500 border border-slate-200/80">
          រកមិនឃើញវិក្កយបត្រ ឬ IMEI ត្រូវនឹងការស្វែងរកទេ
        </div>
      ) : (
        <div className="space-y-4">
          {results.map((sale) => {
            const w = getWarrantyInfo(sale.created_at, warrantyMonths);
            return (
              <div
                key={sale.id}
                className="rounded-2xl bg-white border border-slate-200/80 shadow-sm p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-[#0b1322] text-base">
                        {sale.invoice_no}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          w.isActive
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-red-50 text-red-700 border border-red-200'
                        }`}
                      >
                        {w.isActive ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>នៅមានធានា ({w.daysLeft} ថ្ងៃទៀត)</span>
                          </>
                        ) : (
                          <>
                            <AlertTriangle className="h-3.5 w-3.5" />
                            <span>ផុតកំណត់ធានា ({Math.abs(w.daysLeft)} ថ្ងៃមុន)</span>
                          </>
                        )}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-4 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <User className="h-3.5 w-3.5" />
                        {sale.customer_name || 'អតិថិជនទូទៅ'}
                      </span>
                      {sale.customer_phone && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="h-3.5 w-3.5" />
                          {sale.customer_phone}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        ទិញ: {w.saleDateStr} • ផុត: {w.expiryDateStr}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setCopiedReceipt(false);
                      setSelectedInvoice(sale);
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#0b1322] border border-[#d4af37]/50 px-4 py-2 text-xs font-bold text-[#fceabb] hover:bg-slate-800 transition shrink-0"
                  >
                    <Printer className="h-3.5 w-3.5 text-[#d4af37]" />
                    <span>បោះពុម្ពវិក្កយបត្រ</span>
                  </button>
                </div>

                {/* Items */}
                <div className="space-y-2">
                  {sale.sale_items.length === 0 ? (
                    <p className="text-xs text-slate-400 italic">
                      (វិក្កយបត្រចាស់មិនទាន់មានទិន្នន័យគ្រឿងភ្ជាប់)
                    </p>
                  ) : (
                    sale.sale_items.map((item) => {
                      const u = item.phone_units;
                      return (
                        <div
                          key={item.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-4 py-3 border border-slate-100"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <Smartphone className="h-5 w-5 text-slate-400 shrink-0" />
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-[#0b1322] truncate">
                                {u?.models
                                  ? `${u.models.brand} ${u.models.name}`
                                  : 'ទូរស័ព្ទ'}
                              </p>
                              <p className="text-xs text-slate-500">
                                {u?.storage || '-'} • {u?.color || '-'} •{' '}
                                <span className="font-mono text-slate-600">
                                  IMEI: {u?.imei || '-'}
                                </span>
                              </p>
                            </div>
                          </div>
                          <p className="font-bold text-emerald-600 text-sm">
                            ${Number(item.sell_price ?? u?.sell_price ?? 0).toLocaleString()}
                          </p>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="flex justify-between items-center pt-2 border-t border-slate-100 text-sm">
                  <span className="text-slate-500">
                    ទូទាត់តាម: <strong className="text-[#0b1322]">{sale.payment_method}</strong>
                  </span>
                  <span className="font-bold text-[#b88b1e] text-base">
                    សរុប: ${Number(sale.total_amount || 0).toLocaleString()}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Print Receipt Modal */}
      {selectedInvoice && modalWarranty && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div
            id="printable-warranty-receipt"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4 border border-slate-200 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between border-b border-dashed border-slate-300 pb-4">
              <div className="flex items-center gap-3">
                <img
                  src="/logo.jpg"
                  alt="HM Phone Shop"
                  className="h-12 w-12 rounded-full object-cover border border-[#d4af37]/50"
                />
                <div>
                  <h3 className="font-bold text-[#0b1322] text-base">ហាង ហ៊ា ម៉ៅ</h3>
                  <p className="text-[11px] font-medium text-[#b88b1e]">HM Phone Shop</p>
                  <p className="text-[10px] text-slate-500">
                    វិក្កយបត្រច្បាប់ចម្លង (Reprint)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedInvoice(null)}
                className="no-print p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 border-b border-dashed border-slate-300 pb-3">
              <div>
                <p>
                  <span className="text-slate-400">លេខវិក្កយបត្រ:</span>{' '}
                  <strong className="font-mono text-[#0b1322]">
                    {selectedInvoice.invoice_no}
                  </strong>
                </p>
                <p>
                  <span className="text-slate-400">ថ្ងៃទិញ:</span>{' '}
                  {modalWarranty.saleDateStr}
                </p>
              </div>
              <div className="text-right">
                <p>
                  <span className="text-slate-400">អតិថិជន:</span>{' '}
                  <strong className="text-[#0b1322]">
                    {selectedInvoice.customer_name || 'អតិថិជនទូទៅ'}
                  </strong>
                </p>
                {selectedInvoice.customer_phone && <p>{selectedInvoice.customer_phone}</p>}
              </div>
            </div>

            <div className="space-y-2 border-b border-dashed border-slate-300 pb-3">
              {selectedInvoice.sale_items.map((item) => {
                const u = item.phone_units;
                return (
                  <div key={item.id} className="flex justify-between text-xs gap-2">
                    <div>
                      <p className="font-bold text-[#0b1322]">
                        {u?.models ? `${u.models.brand} ${u.models.name}` : 'ទូរស័ព្ទ'}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        {u?.storage || '-'} • {u?.color || '-'}
                      </p>
                      <p className="text-[10px] font-mono text-slate-400">
                        IMEI: {u?.imei || '-'}
                      </p>
                    </div>
                    <p className="font-bold text-[#0b1322]">
                      ${Number(item.sell_price ?? u?.sell_price ?? 0).toLocaleString()}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="space-y-1.5 text-xs border-b border-dashed border-slate-300 pb-3">
              {modalDiscount > 0 && (
                <>
                  <div className="flex justify-between text-slate-600">
                    <span>តម្លៃដើម (Subtotal):</span>
                    <span>${modalSubtotal.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-emerald-600 font-medium">
                    <span>បញ្ចុះតម្លៃ (Discount):</span>
                    <span>-${modalDiscount.toLocaleString()}</span>
                  </div>
                </>
              )}
              <div className="flex justify-between text-slate-600">
                <span>វិធីទូទាត់ (Payment):</span>
                <strong className="text-[#0b1322]">
                  {selectedInvoice.payment_method || 'Cash'}
                </strong>
              </div>
              <div className="flex justify-between items-center text-base font-bold text-[#0b1322] pt-1.5">
                <span>សរុប (Total):</span>
                <div className="text-right">
                  <p className="text-[#b88b1e]">${modalTotal.toLocaleString()}</p>
                  <p className="text-[10px] font-normal text-slate-400">
                    ≈ {modalTotalKHR.toLocaleString()} ៛
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-1.5 text-center text-[10px] text-slate-500">
              <p className="font-semibold text-[#0b1322]">
                ធានារហូតដល់ថ្ងៃទី: {modalWarranty.expiryDateStr} ({warrantyMonths} ខែ)
              </p>
              <p>
                លក្ខខណ្ឌធានា: មិនធានាលើការធ្លាក់បែក ចូលទឹក ឬដាច់អេក្រង់ឡើយ។
              </p>
              <p className="pt-1 font-medium text-[#b88b1e]">
                សូមអរគុណដែលបានគាំទ្រហាង ហ៊ា ម៉ៅ!
              </p>
            </div>

            <div className="no-print flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                onClick={handleCopyReceipt}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
              >
                {copiedReceipt ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-600" />
                    <span className="text-emerald-700">បានចម្លង!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    <span>Copy សារ</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#0b1322] border border-[#d4af37]/50 py-2.5 text-sm font-bold text-[#fceabb] hover:bg-slate-800 transition"
              >
                <Printer className="h-4 w-4 text-[#d4af37]" />
                <span>បោះពុម្ព (Print)</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedInvoice(null)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                បិទ
              </button>
            </div>
          </div>
        </div>
      )}

      {showScanner && (
        <ImeiScannerModal
          onScan={handleCameraScan}
          onClose={() => setShowScanner(false)}
        />
      )}
    </div>
  );
}