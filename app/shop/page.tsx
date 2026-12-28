'use client';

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

  const filteredPhones = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return phones;
    return phones.filter((p) => {
      const name = p.models ? `${p.models.brand} ${p.models.name}`.toLowerCase() : '';
      return (
        name.includes(q) ||
        (p.storage || '').toLowerCase().includes(q) ||
        (p.color || '').toLowerCase().includes(q)
      );
    });
  }, [phones, searchQuery]);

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
    <div className="min-h-screen bg-[#070d18] text-slate-100">
      <header className="sticky top-0 z-40 border-b border-[#d4af37]/20 bg-[#0b1322]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5">
          <div className="flex items-center gap-3">
            <img
              src="/logo.jpg"
              alt="HM Phone Shop"
              className="h-10 w-10 rounded-full border border-[#d4af37]/60 object-cover"
            />
            <div>
              <h1 className="text-sm sm:text-base font-bold text-[#fceabb]">
                ហាង ហ៊ា ម៉ៅ
              </h1>
              <p className="text-[11px] text-[#d4af37]">HM Phone Shop</p>
            </div>
          </div>
          <a
            href={`tel:${SHOP_PHONE}`}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#d4af37] px-4 py-2 text-xs font-bold text-[#0b1322] hover:bg-[#f0cf65] transition"
          >
            <Phone className="h-3.5 w-3.5" />
            <span>{SHOP_PHONE}</span>
          </a>
        </div>
      </header>

      <section className="relative overflow-hidden border-b border-[#d4af37]/15 bg-gradient-to-b from-[#0b1322] to-[#070d18] px-4 py-14 sm:py-20">
        <div className="mx-auto max-w-6xl text-center space-y-5">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#d4af37]/40 bg-[#d4af37]/10 px-4 py-1 text-xs font-medium text-[#fceabb]">
            <Sparkles className="h-3.5 w-3.5 text-[#d4af37]" />
            <span>ទំនុកចិត្ត គុណភាព និងតម្លៃសមរម្យ</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
            ទិញ-លក់ ប្តូរស៊េរី <span className="text-[#d4af37]">ទូរស័ព្ទ & គ្រឿងបន្លាស់</span>
          </h2>
          <p className="mx-auto max-w-2xl text-sm sm:text-base text-slate-300">
            មានលក់ទូរស័ព្ទមួយទឹក និងថ្មី ធានាគុណភាពច្បាស់លាស់ សេវាបង់រំលស់រហ័ស និងជួសជុលដោយជាងជំនាញ។
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <a
              href="#catalog"
              className="rounded-xl bg-[#d4af37] px-6 py-3 text-sm font-bold text-[#0b1322] hover:bg-[#f0cf65] transition shadow-lg shadow-[#d4af37]/10"
            >
              មើលស្តុកទំនិញ
            </a>
            <a
              href={`https://t.me/${TELEGRAM_USERNAME}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-[#d4af37]/40 bg-[#0b1322] px-6 py-3 text-sm font-bold text-[#fceabb] hover:bg-slate-800 transition"
            >
              <Send className="h-4 w-4 text-[#d4af37]" />
              <span>ទាក់ទង Telegram</span>
            </a>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[
            { icon: Smartphone, title: 'ទិញ-លក់ & ប្តូរស៊េរី', desc: 'វាយតម្លៃខ្ពស់ ទូរស័ព្ទស្អាត' },
            { icon: CreditCard, title: 'សេវាបង់រំលស់', desc: 'ឯកសារងាយស្រួល ការប្រាក់ទាប' },
            { icon: Wrench, title: 'ជួសជុលគ្រប់ប្រភេទ', desc: 'ប្តូរអេក្រង់ ថ្ម និងម៉ាស៊ីន' },
            { icon: ShieldCheck, title: 'ធានាច្បាស់លាស់', desc: 'មានវិក្កយបត្រ និងធានាពីហាង' },
          ].map((srv) => (
            <div
              key={srv.title}
              className="rounded-2xl border border-slate-800 bg-[#0b1322] p-4 sm:p-5 space-y-2"
            >
              <srv.icon className="h-6 w-6 text-[#d4af37]" />
              <h3 className="text-sm font-bold text-white">{srv.title}</h3>
              <p className="text-xs text-slate-400">{srv.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="catalog" className="mx-auto max-w-6xl px-4 py-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="inline-flex rounded-xl border border-slate-800 bg-[#0b1322] p-1">
            <button
              type="button"
              onClick={() => setActiveTab('phones')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition ${
                activeTab === 'phones'
                  ? 'bg-[#d4af37] text-[#0b1322]'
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
                  ? 'bg-[#d4af37] text-[#0b1322]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Headphones className="h-4 w-4" />
              <span>គ្រឿងបន្លាស់ ({accessories.length})</span>
            </button>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ស្វែងរកម៉ូដែល ពណ៌ ឬគ្រឿងបន្លាស់..."
              className="w-full rounded-xl border border-slate-800 bg-[#0b1322] pl-10 pr-4 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-[#d4af37] focus:outline-none"
            />
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20 text-slate-400 gap-2 text-sm">
            <RefreshCw className="h-4 w-4 animate-spin text-[#d4af37]" />
            <span>កំពុងទាញទិន្នន័យស្តុក...</span>
          </div>
        ) : activeTab === 'phones' ? (
          filteredPhones.length === 0 ? (
            <p className="py-16 text-center text-sm text-slate-400">
              មិនទាន់មានទូរស័ព្ទត្រូវនឹងការស្វែងរកទេ
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredPhones.map((phone) => {
                const title = phone.models
                  ? `${phone.models.brand} ${phone.models.name}`
                  : 'ទូរស័ព្ទ';
                const img = phone.image_url || phone.models?.image_url || '';
                const orderMsg = `សួស្តីហាង ហ៊ា ម៉ៅ! ខ្ញុំចាប់អារម្មណ៍ ${title} (${phone.storage}, ${phone.color}) តម្លៃ $${Number(phone.sell_price).toLocaleString()}`;
                return (
                  <div
                    key={phone.id}
                    className="rounded-2xl border border-slate-800 bg-[#0b1322] p-4 flex flex-col justify-between gap-4 hover:border-[#d4af37]/50 transition"
                  >
                    <div className="space-y-3">
                      <div className="h-48 w-full rounded-xl bg-[#070d18] flex items-center justify-center overflow-hidden p-2">
                        {img ? (
                          <img
                            src={img}
                            alt={title}
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <Smartphone className="h-12 w-12 text-slate-700" />
                        )}
                      </div>
                      <div className="space-y-1">
                        <h3 className="font-bold text-white text-base truncate">{title}</h3>
                        <p className="text-xs text-slate-400">
                          {phone.storage} • {phone.color || '-'}
                          {phone.battery_health ? ` • ថ្ម ${phone.battery_health}%` : ''}
                        </p>
                        <p className="text-xl font-extrabold text-[#d4af37] pt-1">
                          ${Number(phone.sell_price || 0).toLocaleString()}
                        </p>
                      </div>
                    </div>

                    <a
                      href={buildTelegramOrderUrl(orderMsg)}
                      target="_blank"
                      rel="noreferrer"
                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#d4af37] py-2.5 text-xs font-bold text-[#0b1322] hover:bg-[#f0cf65] transition"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>កុម្ម៉ង់តាម Telegram</span>
                    </a>
                  </div>
                );
              })}
            </div>
          )
        ) : filteredAccessories.length === 0 ? (
          <p className="py-16 text-center text-sm text-slate-400">
            មិនទាន់មានគ្រឿងបន្លាស់ត្រូវនឹងការស្វែងរកទេ
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {filteredAccessories.map((acc) => {
              const orderMsg = `សួស្តីហាង ហ៊ា ម៉ៅ! ខ្ញុំចង់ទិញ ${acc.name} តម្លៃ $${Number(acc.sell_price).toLocaleString()}`;
              return (
                <div
                  key={acc.id}
                  className="rounded-2xl border border-slate-800 bg-[#0b1322] p-4 flex flex-col justify-between gap-3 hover:border-[#d4af37]/50 transition"
                >
                  <div className="space-y-2.5">
                    <div className="h-36 w-full rounded-xl bg-[#070d18] flex items-center justify-center overflow-hidden p-2">
                      {acc.image_url ? (
                        <img
                          src={acc.image_url}
                          alt={acc.name}
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <Headphones className="h-10 w-10 text-slate-700" />
                      )}
                    </div>
                    <div>
                      <h3 className="font-bold text-white text-sm truncate">{acc.name}</h3>
                      <p className="text-[11px] text-slate-400 truncate">
                        {acc.category}
                        {acc.color ? ` • ${acc.color}` : ''}
                      </p>
                      <div className="flex items-center justify-between pt-2">
                        <p className="text-lg font-extrabold text-[#d4af37]">
                          ${Number(acc.sell_price || 0).toLocaleString()}
                        </p>
                        <span className="rounded-md bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
                          សល់ {acc.qty_in_stock}
                        </span>
                      </div>
                    </div>
                  </div>

                  <a
                    href={buildTelegramOrderUrl(orderMsg)}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#d4af37]/50 bg-[#070d18] py-2 text-xs font-bold text-[#fceabb] hover:bg-[#d4af37] hover:text-[#0b1322] transition"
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

      <footer className="mt-14 border-t border-slate-800 bg-[#0b1322] px-4 py-10">
        <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div className="space-y-1">
            <p className="font-bold text-[#fceabb]">ហាង ហ៊ា ម៉ៅ (HM Phone Shop)</p>
            <p className="inline-flex items-center gap-1.5 text-xs text-slate-400">
              <MapPin className="h-3.5 w-3.5 text-[#d4af37]" />
              <span>ភ្នំពេញ — សូមទាក់ទងមកកាន់ {SHOP_PHONE}</span>
            </p>
          </div>
          <p className="text-[11px] text-slate-500">
            © {new Date().getFullYear()} HM Phone Shop. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
