cat << 'EOF' > app/shop/page.tsx
'use client';

import { useEffect, useState, useMemo } from 'react';
import {
  Smartphone,
  Headphones,
  Search,
  Wrench,
  CreditCard,
  RefreshCw,
  ShieldCheck,
  MapPin,
  Phone,
  Send,
  Sparkles,
  BatteryCharging,
  CheckCircle2,
  ArrowUpRight,
} from 'lucide-react';

interface PhoneUnit {
  id: string;
  imei: string;
  storage: string;
  color: string;
  condition?: string;
  battery_health?: number | null;
  sell_price: number;
  image_url?: string | null;
  models: { brand: string; name: string; image_url?: string | null } | null;
}

interface AccessoryUnit {
  id: string;
  name: string;
  category: string;
  color?: string;
  sell_price: number;
  qty_in_stock: number;
  image_url?: string | null;
}

const SHOP_PHONE = '070272607';
const TELEGRAM_USERNAME = 'your_telegram_username';

function buildTelegramOrderUrl(message: string) {
  const encoded = encodeURIComponent(message);
  return `https://t.me/${TELEGRAM_USERNAME}?text=${encoded}`;
}

export default function ShopPage() {
  const [phones, setPhones] = useState<PhoneUnit[]>([]);
  const [accessories, setAccessories] = useState<AccessoryUnit[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'phones' | 'accessories'>('phones');
  const [selectedBrand, setSelectedBrand] = useState<string>('ទាំងអស់');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    async function fetchCatalog() {
      try {
        const res = await fetch('/api/shop', { cache: 'no-store' });
        const json = await res.json();
        if (res.ok) {
          setPhones(json.phones || []);
          setAccessories(json.accessories || []);
        }
      } finally {
        setLoading(false);
      }
    }
    fetchCatalog();
  }, []);

  const brands = useMemo(() => {
    const set = new Set<string>();
    phones.forEach((p) => {
      if (p.models?.brand) set.add(p.models.brand);
    });
    return ['ទាំងអស់', ...Array.from(set)];
  }, [phones]);

  const filteredPhones = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return phones.filter((p) => {
      const brandMatch =
        selectedBrand === 'ទាំងអស់' ||
        (p.models?.brand || '').toLowerCase() === selectedBrand.toLowerCase();
      if (!brandMatch) return false;
      if (!q) return true;
      const name = p.models ? `${p.models.brand} ${p.models.name}`.toLowerCase() : '';
      return (
        name.includes(q) ||
        (p.storage || '').toLowerCase().includes(q) ||
        (p.color || '').toLowerCase().includes(q)
      );
    });
  }, [phones, searchQuery, selectedBrand]);

  const filteredAccessories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return accessories;
    return accessories.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        (a.category || '').toLowerCase().includes(q) ||
        (a.color || '').toLowerCase().includes(q)
    );
  }, [accessories, searchQuery]);

  return (
    <div className="min-h-screen bg-[#060b14] text-slate-100 selection:bg-[#d4af37] selection:text-[#0b1322]">
      {/* Sticky Glass Header */}
      <header className="sticky top-0 z-40 border-b border-[#d4af37]/15 bg-[#060b14]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="absolute -inset-0.5 rounded-full bg-gradient-to-tr from-[#d4af37] to-[#fceabb] opacity-50 blur-xs" />
              <img
                src="/logo.jpg"
                alt="HM Phone Shop"
                className="relative h-10 w-10 rounded-full border border-[#d4af37]/70 object-cover bg-[#0b1322]"
              />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-bold bg-gradient-to-r from-[#fceabb] via-[#d4af37] to-[#fceabb] bg-clip-text text-transparent">
                ហាង ហ៊ា ម៉ៅ
              </h1>
              <p className="text-[11px] tracking-wider text-slate-400">HM Phone Shop</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={`https://t.me/${TELEGRAM_USERNAME}`}
              target="_blank"
              rel="noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#d4af37]/30 bg-[#0b1322]/90 px-4 py-2 text-xs font-semibold text-[#fceabb] hover:border-[#d4af37] transition"
            >
              <Send className="h-3.5 w-3.5 text-[#d4af37]" />
              <span>Telegram</span>
            </a>
            <a
              href={`tel:${SHOP_PHONE}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#d4af37] to-[#f0cf65] px-4 py-2 text-xs font-bold text-[#0b1322] shadow-lg shadow-[#d4af37]/20 hover:brightness-110 transition"
            >
              <Phone className="h-3.5 w-3.5" />
              <span>{SHOP_PHONE}</span>
            </a>
          </div>
        </div>
      </header>

      {/* Luxury Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-800/70 px-4 py-16 sm:py-24">
        <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-80 w-[640px] rounded-full bg-[#d4af37]/15 blur-[120px]" />
        <div className="relative mx-auto max-w-4xl text-center space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#d4af37]/30 bg-[#d4af37]/10 px-4 py-1.5 text-xs font-medium text-[#fceabb] backdrop-blur-sm">
            <Sparkles className="h-3.5 w-3.5 text-[#d4af37]" />
            <span>ទំនុកចិត្ត គុណភាព និងតម្លៃសមរម្យ</span>
          </div>

          <h2 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight text-white">
            ទិញ-លក់ ប្តូរស៊េរី{' '}
            <span className="bg-gradient-to-r from-[#fceabb] via-[#d4af37] to-[#f0cf65] bg-clip-text text-transparent">
              ទូរស័ព្ទ & គ្រឿងបន្លាស់
            </span>
          </h2>

          <p className="mx-auto max-w-2xl text-sm sm:text-base leading-relaxed text-slate-300">
            មានលក់ទូរស័ព្ទមួយទឹក និងថ្មី ធានាគុណភាពច្បាស់លាស់ សេវាបង់រំលស់រហ័ស និងជួសជុលដោយជាងជំនាញ។
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <a
              href="#catalog"
              className="rounded-xl bg-gradient-to-r from-[#d4af37] to-[#f0cf65] px-7 py-3.5 text-sm font-bold text-[#0b1322] shadow-xl shadow-[#d4af37]/20 hover:brightness-110 transition"
            >
              មើលស្តុកទំនិញ
            </a>
            <a
              href={`https://t.me/${TELEGRAM_USERNAME}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#0b1322]/80 px-7 py-3.5 text-sm font-bold text-white hover:border-[#d4af37]/60 hover:text-[#fceabb] transition"
            >
              <Send className="h-4 w-4 text-[#d4af37]" />
              <span>ទាក់ទង Telegram</span>
            </a>
          </div>
        </div>
      </section>

      {/* Services Strip */}
      <section className="mx-auto max-w-6xl px-4 -mt-6 relative z-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[
            { icon: Smartphone, title: 'ទិញ-លក់ & ប្តូរស៊េរី', desc: 'វាយតម្លៃខ្ពស់ ទូរស័ព្ទស្អាត' },
            { icon: CreditCard, title: 'សេវាបង់រំលស់', desc: 'ឯកសារងាយស្រួល ការប្រាក់ទាប' },
            { icon: Wrench, title: 'ជួសជុលគ្រប់ប្រភេទ', desc: 'ប្តូរអេក្រង់ ថ្ម និងម៉ាស៊ីន' },
            { icon: ShieldCheck, title: 'ធានាច្បាស់លាស់', desc: 'មានវិក្កយបត្រ និងធានាពីហាង' },
          ].map((srv) => (
            <div
              key={srv.title}
              className="group rounded-2xl border border-slate-800/90 bg-[#0b1322]/90 p-4 sm:p-5 backdrop-blur-md hover:border-[#d4af37]/40 transition"
            >
              <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#d4af37]/10 border border-[#d4af37]/20 group-hover:bg-[#d4af37]/20 transition">
                <srv.icon className="h-5 w-5 text-[#d4af37]" />
              </div>
              <h3 className="text-sm font-bold text-white">{srv.title}</h3>
              <p className="mt-1 text-xs text-slate-400">{srv.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Product Catalog */}
      <section id="catalog" className="mx-auto max-w-6xl px-4 py-14 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex rounded-xl border border-slate-800 bg-[#0b1322] p-1">
              <button
                type="button"
                onClick={() => setActiveTab('phones')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition ${
                  activeTab === 'phones'
                    ? 'bg-gradient-to-r from-[#d4af37] to-[#f0cf65] text-[#0b1322] shadow-md'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Smartphone className="h-4 w-4" />
                <span>ទូរស័ព្ទ ({phones.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('accessories')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition ${
                  activeTab === 'accessories'
                    ? 'bg-gradient-to-r from-[#d4af37] to-[#f0cf65] text-[#0b1322] shadow-md'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Headphones className="h-4 w-4" />
                <span>គ្រឿងបន្លាស់ ({accessories.length})</span>
              </button>
            </div>

            {activeTab === 'phones' && brands.length > 2 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {brands.map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setSelectedBrand(b)}
                    className={`rounded-full px-3.5 py-1.5 text-[11px] font-semibold border transition ${
                      selectedBrand === b
                        ? 'border-[#d4af37] bg-[#d4af37]/15 text-[#fceabb]'
                        : 'border-slate-800 bg-[#0b1322] text-slate-400 hover:text-white'
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ស្វែងរកម៉ូដែល ពណ៌ ឬគ្រឿងបន្លាស់..."
              className="w-full rounded-xl border border-slate-800 bg-[#0b1322] pl-10 pr-4 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-[#d4af37] focus:outline-none transition"
            />
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-24 text-slate-400 gap-2 text-sm">
            <RefreshCw className="h-4 w-4 animate-spin text-[#d4af37]" />
            <span>កំពុងទាញទិន្នន័យស្តុក...</span>
          </div>
        ) : activeTab === 'phones' ? (
          filteredPhones.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-[#0b1322] py-16 text-center text-sm text-slate-400">
              មិនទាន់មានទូរស័ព្ទត្រូវនឹងការស្វែងរកទេ
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredPhones.map((phone) => {
                const title = phone.models
                  ? `${phone.models.brand} ${phone.models.name}`
                  : 'ទូរស័ព្ទ';
                const img = phone.image_url || phone.models?.image_url || '';
                const orderMsg = `សួស្តីហាង ហ៊ា ម៉ៅ! ខ្ញុំចាប់អារម្មណ៍ ${title} (${phone.storage}, ${phone.color}) តម្លៃ $${Number(phone.sell_price).toLocaleString()}`;
                return (
                  <div
                    key={phone.id}
                    className="group rounded-3xl border border-slate-800/90 bg-[#0b1322] p-4 flex flex-col justify-between gap-4 hover:border-[#d4af37]/60 hover:-translate-y-1 transition-all duration-300 shadow-lg"
                  >
                    <div className="space-y-4">
                      {/* Clean White Image Showcase */}
                      <div className="relative h-56 w-full rounded-2xl bg-white flex items-center justify-center overflow-hidden p-4 shadow-inner">
                        <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                          <CheckCircle2 className="h-3 w-3" />
                          <span>មានក្នុងស្តុក</span>
                        </span>
                        {img ? (
                          <img
                            src={img}
                            alt={title}
                            className="h-full w-full object-contain group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <Smartphone className="h-14 w-14 text-slate-300" />
                        )}
                      </div>

                      <div className="space-y-2.5 px-1">
                        <h3 className="font-bold text-white text-base leading-snug line-clamp-1">
                          {title}
                        </h3>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {phone.storage && (
                            <span className="rounded-lg bg-slate-800/90 px-2.5 py-1 text-[11px] font-medium text-slate-200">
                              {phone.storage}
                            </span>
                          )}
                          {phone.color && (
                            <span className="rounded-lg bg-slate-800/90 px-2.5 py-1 text-[11px] font-medium text-slate-200">
                              {phone.color}
                            </span>
                          )}
                          {phone.battery_health && (
                            <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 text-[11px] font-semibold text-emerald-400">
                              <BatteryCharging className="h-3 w-3" />
                              {phone.battery_health}%
                            </span>
                          )}
                        </div>

                        <div className="pt-1 flex items-baseline justify-between">
                          <p className="text-2xl font-extrabold bg-gradient-to-r from-[#fceabb] to-[#d4af37] bg-clip-text text-transparent">
                            ${Number(phone.sell_price || 0).toLocaleString()}
                          </p>
                          <span className="text-[11px] text-slate-400">មានធានាពីហាង</span>
                        </div>
                      </div>
                    </div>

                    <a
                      href={buildTelegramOrderUrl(orderMsg)}
                      target="_blank"
                      rel="noreferrer"
                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#f0cf65] py-3 text-xs font-bold text-[#0b1322] shadow-md shadow-[#d4af37]/15 hover:brightness-110 transition"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>កុម្ម៉ង់តាម Telegram</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  </div>
                );
              })}
            </div>
          )
        ) : filteredAccessories.length === 0 ? (
          <div className="rounded-2xl border border-slate-800 bg-[#0b1322] py-16 text-center text-sm text-slate-400">
            មិនទាន់មានគ្រឿងបន្លាស់ត្រូវនឹងការស្វែងរកទេ
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {filteredAccessories.map((acc) => {
              const orderMsg = `សួស្តីហាង ហ៊ា ម៉ៅ! ខ្ញុំចង់ទិញ ${acc.name} តម្លៃ $${Number(acc.sell_price).toLocaleString()}`;
              return (
                <div
                  key={acc.id}
                  className="group rounded-2xl border border-slate-800 bg-[#0b1322] p-3.5 flex flex-col justify-between gap-3 hover:border-[#d4af37]/60 hover:-translate-y-0.5 transition-all"
                >
                  <div className="space-y-3">
                    <div className="h-40 w-full rounded-xl bg-white flex items-center justify-center overflow-hidden p-3">
                      {acc.image_url ? (
                        <img
                          src={acc.image_url}
                          alt={acc.name}
                          className="h-full w-full object-contain group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <Headphones className="h-10 w-10 text-slate-300" />
                      )}
                    </div>
                    <div className="px-0.5">
                      <h3 className="font-bold text-white text-sm truncate">{acc.name}</h3>
                      <p className="text-[11px] text-slate-400 truncate mt-0.5">
                        {acc.category}
                        {acc.color ? ` • ${acc.color}` : ''}
                      </p>
                      <div className="flex items-center justify-between pt-2.5">
                        <p className="text-lg font-extrabold text-[#f0cf65]">
                          ${Number(acc.sell_price || 0).toLocaleString()}
                        </p>
                        <span className="rounded-md bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
                          សល់ {acc.qty_in_stock}
                        </span>
                      </div>
                    </div>
                  </div>

                  <a
                    href={buildTelegramOrderUrl(orderMsg)}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#d4af37]/40 bg-[#060b14] py-2.5 text-xs font-bold text-[#fceabb] hover:bg-[#d4af37] hover:text-[#0b1322] transition"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>កុម្ម៉ង់ទិញ</span>
                  </a>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Footer */}
      <footer className="mt-8 border-t border-slate-800/80 bg-[#0b1322]/90 px-4 py-10">
        <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div className="space-y-1">
            <p className="font-bold text-[#fceabb]">ហាង ហ៊ា ម៉ៅ (HM Phone Shop)</p>
            <p className="inline-flex items-center gap-1.5 text-xs text-slate-400">
              <MapPin className="h-3.5 w-3.5 text-[#d4af37]" />
              <span>ភ្នំពេញ — សូមទាក់ទងមកកាន់ {SHOP_PHONE}</span>
            </p>
          </div>
          <p className="text-[11px] text-slate-500">
            © 2026 HM Phone Shop. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
EOF