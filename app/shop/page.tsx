'use client';

import { useEffect, useState, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import {
  Smartphone,
  Headphones,
  Home,
  Search,
  Wrench,
  CreditCard,
  ShieldCheck,
  Truck,
  RefreshCw,
  MapPin,
  Phone,
  Send,
  BatteryCharging,
  CheckCircle2,
  ArrowUpRight,
  Clock,
  Star,
  Gift,
  MessageCircle,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  BadgeCheck,
  Menu,
  X,
} from 'lucide-react';

interface PhoneUnit {
  id: string;
  imei: string;
  storage: string;
  color: string;
  color_hex?: string | null;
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

type SelectedItem =
  | { type: 'phone'; data: PhoneUnit }
  | { type: 'accessory'; data: AccessoryUnit; isAppliance: boolean };

const SHOP_PHONE = '+85510222909';
const TELEGRAM_USERNAME = 'HeaMao_PhoneShop';
// ប្តូរ Link នេះទៅកាន់ Google Maps ទីតាំងហាងពិតរបស់បង
const SHOP_MAP_URL = 'https://maps.google.com/?q=Phnom+Penh+Cambodia';

const DEFAULT_BRANDS = ['ទាំងអស់', 'Apple', 'Samsung', 'OPPO', 'vivo', 'Xiaomi'];
const STORAGE_OPTIONS = ['ទាំងអស់', '128GB', '256GB', '512GB', '1TB'];

const APPLIANCE_SUBCATEGORIES = [
  { key: 'all', label: 'ទាំងអស់' },
  { key: 'kitchen', label: 'ផ្ទះបាយ' },
  { key: 'cooling', label: 'ត្រជាក់ & ខ្យល់' },
  { key: 'cleaning', label: 'សម្អាត & បោកគក់' },
  { key: 'large', label: 'ទូទឹកកក/ធំៗ' },
  { key: 'bath_tech', label: 'បន្ទប់ទឹក & ភ្លើង' },
] as const;

type ApplianceSubcategoryKey = (typeof APPLIANCE_SUBCATEGORIES)[number]['key'];

const ACCESSORY_SUBCATEGORIES = [
  { key: 'all', label: 'ទាំងអស់' },
  { key: 'charging', label: 'សាកថ្ម & ថាមពល' },
  { key: 'audio', label: 'កាស & សំឡេង' },
  { key: 'protection', label: 'សម្ភារៈការពារ' },
  { key: 'gadgets', label: 'គ្រឿងបន្ថែមប្រចាំថ្ងៃ' },
  { key: 'adapters', label: 'ឧបករណ៍តភ្ជាប់ & ផ្សេងៗ' },
] as const;

type AccessorySubcategoryKey = (typeof ACCESSORY_SUBCATEGORIES)[number]['key'];

function buildTelegramOrderUrl(message: string) {
  return `https://t.me/${TELEGRAM_USERNAME}?text=${encodeURIComponent(message)}`;
}

function formatPhoneTitle(models: PhoneUnit['models']) {
  if (!models) return 'ទូរស័ព្ទ';
  const brand = (models.brand || '').trim();
  const name = (models.name || '').trim();
  if (!brand) return name || 'ទូរស័ព្ទ';
  if (name.toLowerCase().startsWith(brand.toLowerCase())) return name;
  return `${brand} ${name}`;
}

function getColorHex(color?: string, colorHex?: string | null) {
  if (colorHex && colorHex.trim()) return colorHex.trim();
  const c = (color || '').toLowerCase();
  if (c.includes('burgundy') || c.includes('wine') || c.includes('maroon')) return '#6E1D33';
  if (c.includes('black') || c.includes('ខ្មៅ')) return '#1c1c1e';
  if (c.includes('dark gray') || c.includes('gray') || c.includes('grey') || c.includes('ប្រផេះ')) return '#4a4a4c';
  if (c.includes('silver') || c.includes('white') || c.includes('ប្រាក់') || c.includes('ស')) return '#e5e5ea';
  if (c.includes('gold') || c.includes('desert') || c.includes('មាស')) return '#d4af37';
  if (c.includes('blue') || c.includes('ខៀវ')) return '#2b4c7e';
  if (c.includes('natural') || c.includes('titanium')) return '#a89f91';
  if (c.includes('pink') || c.includes('ផ្កាឈូក')) return '#f4c2c2';
  if (c.includes('green') || c.includes('បៃតង')) return '#4f6d5a';
  if (c.includes('purple') || c.includes('ស្វាយ')) return '#6e5a7c';
  if (c.includes('red') || c.includes('ក្រហម')) return '#b91c1c';
  return '#cbd5e1';
}

function isHomeApplianceCategory(category?: string, name?: string) {
  const text = `${category || ''} ${name || ''}`.toLowerCase();
  return [
    'home_appliance',
    'គ្រឿងបរិក្ខារ',
    'បរិក្ខារ',
    'ផ្ទះបាយ',
    'ផ្ទះ',
    'ម៉ាស៊ីន',
    'កង្ហារ',
    'ទូរទឹកកក',
    'ទូក្លាសេ',
    'ឆ្នាំង',
    'កំសៀវ',
    'ចង្ក្រាន',
    'បូមធូលី',
    'បោកគក់',
    'ទឹកក្តៅ',
    'ទូរទស្សន៍',
    'home',
    'appliance',
    'kitchen',
    'purifier',
    'air fryer',
    'rice cooker',
    'blender',
    'kettle',
    'stove',
    'microwave',
    'oven',
    'fan',
    'cooler',
    'washer',
    'dryer',
    'vacuum',
    'iron',
    'steamer',
    'fridge',
    'refrigerator',
    'freezer',
    'dispenser',
    'heater',
    'smart tv',
    'power strip',
    'smart plug',
  ].some((kw) => text.includes(kw));
}

function getApplianceSubcategory(category?: string, name?: string): Exclude<ApplianceSubcategoryKey, 'all'> {
  const text = `${category || ''} ${name || ''}`.toLowerCase();
  if (
    [
      'ផ្ទះបាយ',
      'ចម្រោះទឹក',
      'ឆ្នាំងដាំបាយ',
      'បំពង',
      'ក្រឡុក',
      'កិន',
      'កំសៀវ',
      'ចង្ក្រាន',
      'កម្តៅអាហារ',
      'ឡដុត',
      'បឺតផ្សែង',
      'kitchen',
      'water purifier',
      'rice cooker',
      'air fryer',
      'blender',
      'juicer',
      'kettle',
      'stove',
      'induction',
      'microwave',
      'oven',
      'range hood',
    ].some((kw) => text.includes(kw))
  ) {
    return 'kitchen';
  }
  if (
    ['ត្រជាក់', 'ខ្យល់', 'កង្ហារ', 'បន្សុទ្ធខ្យល់', 'cooling', 'air conditioner', 'ac ', 'fan', 'air cooler', 'air purifier'].some((kw) =>
      text.includes(kw)
    )
  ) {
    return 'cooling';
  }
  if (
    ['សម្អាត', 'បោកគក់', 'សម្ងួត', 'បូមធូលី', 'ឆ្នាំងអ៊ុត', 'អ៊ុត', 'washing', 'washer', 'dryer', 'laundry', 'vacuum', 'iron', 'steamer', 'cleaning'].some(
      (kw) => text.includes(kw)
    )
  ) {
    return 'cleaning';
  }
  if (['ទូទឹកកក', 'ទូរទឹកកក', 'ទូក្លាសេ', 'ធុងទឹក', 'ធំៗ', 'large', 'fridge', 'refrigerator', 'freezer', 'dispenser'].some((kw) => text.includes(kw))) {
    return 'large';
  }
  return 'bath_tech';
}

function getAccessorySubcategory(category?: string, name?: string): Exclude<AccessorySubcategoryKey, 'all'> {
  const text = `${category || ''} ${name || ''}`.toLowerCase();
  if (
    [
      'សាកថ្ម',
      'ក្បាលសាក',
      'ខ្សែសាក',
      'ថ្មជំនួយ',
      'ឆ្នាំងសាក',
      'ថាមពល',
      'adapter',
      'charger',
      'cable',
      'power bank',
      'magsafe power',
      'wireless charger',
      'car charger',
      '20w',
      '30w',
      '45w',
      '65w',
    ].some((kw) => text.includes(kw))
  ) {
    return 'charging';
  }
  if (['កាស', 'បាស', 'សំឡេង', 'earbuds', 'airpods', 'galaxy buds', 'earphones', 'headphones', 'speaker', 'audio'].some((kw) => text.includes(kw))) {
    return 'audio';
  }
  if (['ស្រោម', 'ហ្វីល', 'ការពារ', 'ឡេន', 'case', 'cover', 'screen protector', 'glass', 'privacy', 'lens', 'protection'].some((kw) => text.includes(kw))) {
    return 'protection';
  }
  if (['ជើងទម្រ', 'ដងថត', 'ជើងកាមេរ៉ា', 'ខ្សែស្ពាយ', 'កងកាន់', 'សម្អាត', 'stand', 'holder', 'tripod', 'selfie', 'lanyard', 'grip', 'wallet', 'cleaning kit', 'gadget'].some((kw) => text.includes(kw))) {
    return 'gadgets';
  }
  return 'adapters';
}

export default function ShopPage() {
  const [phones, setPhones] = useState<PhoneUnit[]>([]);
  const [accessories, setAccessories] = useState<AccessoryUnit[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'phones' | 'appliances' | 'accessories'>('phones');
  const [featuredIndex, setFeaturedIndex] = useState(0);

  // Filters
  const [selectedBrand, setSelectedBrand] = useState<string>('ទាំងអស់');
  const [selectedCondition, setSelectedCondition] = useState<'all' | 'new' | 'used'>('all');
  const [selectedStorage, setSelectedStorage] = useState<string>('ទាំងអស់');
  const [sortBy, setSortBy] = useState<'newest' | 'price_asc' | 'price_desc'>('newest');
  const [selectedApplianceGroup, setSelectedApplianceGroup] = useState<ApplianceSubcategoryKey>('all');
  const [selectedAccessoryGroup, setSelectedAccessoryGroup] = useState<AccessorySubcategoryKey>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Product Detail Modal state
  const [selectedItem, setSelectedItem] = useState<SelectedItem | null>(null);

  useEffect(() => {
    async function fetchCatalog() {
      try {
        const [shopRes, accRes] = await Promise.all([
          fetch('/api/shop', { cache: 'no-store' }),
          supabase
            .from('accessories')
            .select('id, name, category, color, sell_price, stock_qty, status, image_url')
            .eq('status', 'in_stock')
            .gt('stock_qty', 0)
            .order('created_at', { ascending: false }),
        ]);

        const json = await shopRes.json();
        if (shopRes.ok) {
          setPhones(json.phones || []);
        }

        if (accRes.data && accRes.data.length > 0) {
          const mapped: AccessoryUnit[] = accRes.data.map((item) => ({
            id: item.id,
            name: item.name,
            category: item.category || 'accessory',
            color: item.color || undefined,
            sell_price: Number(item.sell_price || 0),
            qty_in_stock: Number(item.stock_qty || 0),
            image_url: item.image_url,
          }));
          setAccessories(mapped);
        } else if (shopRes.ok && json.accessories) {
          setAccessories(json.accessories || []);
        }
      } finally {
        setLoading(false);
      }
    }
    fetchCatalog();
  }, []);

  const homeAppliances = useMemo(() => accessories.filter((a) => isHomeApplianceCategory(a.category, a.name)), [accessories]);
  const phoneAccessories = useMemo(() => accessories.filter((a) => !isHomeApplianceCategory(a.category, a.name)), [accessories]);

  const brands = useMemo(() => {
    const set = new Set<string>(DEFAULT_BRANDS);
    phones.forEach((p) => {
      if (p.models?.brand) set.add(p.models.brand);
    });
    return Array.from(set);
  }, [phones]);

  const filteredPhones = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = phones.filter((p) => {
      const brandMatch = selectedBrand === 'ទាំងអស់' || (p.models?.brand || '').toLowerCase() === selectedBrand.toLowerCase();
      if (!brandMatch) return false;
      if (selectedCondition !== 'all') {
        const cond = (p.condition || '').toLowerCase();
        const isNew = cond.includes('new') || cond.includes('ថ្មី');
        if (selectedCondition === 'new' && !isNew) return false;
        if (selectedCondition === 'used' && isNew) return false;
      }
      if (selectedStorage !== 'ទាំងអស់') {
        const st = (p.storage || '').toLowerCase().replace(/\s+/g, '');
        if (!st.includes(selectedStorage.toLowerCase())) return false;
      }
      if (!q) return true;
      const name = formatPhoneTitle(p.models).toLowerCase();
      return name.includes(q) || (p.storage || '').toLowerCase().includes(q) || (p.color || '').toLowerCase().includes(q);
    });

    if (sortBy === 'price_asc') return [...list].sort((a, b) => Number(a.sell_price || 0) - Number(b.sell_price || 0));
    if (sortBy === 'price_desc') return [...list].sort((a, b) => Number(b.sell_price || 0) - Number(a.sell_price || 0));
    return list;
  }, [phones, searchQuery, selectedBrand, selectedCondition, selectedStorage, sortBy]);

  const filteredAppliances = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return homeAppliances.filter((a) => {
      if (selectedApplianceGroup !== 'all' && getApplianceSubcategory(a.category, a.name) !== selectedApplianceGroup) return false;
      if (!q) return true;
      return a.name.toLowerCase().includes(q) || (a.category || '').toLowerCase().includes(q) || (a.color || '').toLowerCase().includes(q);
    });
  }, [homeAppliances, searchQuery, selectedApplianceGroup]);

  const filteredAccessories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return phoneAccessories.filter((a) => {
      if (selectedAccessoryGroup !== 'all' && getAccessorySubcategory(a.category, a.name) !== selectedAccessoryGroup) return false;
      if (!q) return true;
      return a.name.toLowerCase().includes(q) || (a.category || '').toLowerCase().includes(q) || (a.color || '').toLowerCase().includes(q);
    });
  }, [phoneAccessories, searchQuery, selectedAccessoryGroup]);

  function resetPhoneFilters() {
    setSelectedBrand('ទាំងអស់');
    setSelectedCondition('all');
    setSelectedStorage('ទាំងអស់');
    setSortBy('newest');
    setSearchQuery('');
  }

  function resetApplianceFilters() {
    setSelectedApplianceGroup('all');
    setSearchQuery('');
  }

  function resetAccessoryFilters() {
    setSelectedAccessoryGroup('all');
    setSearchQuery('');
  }

  const featuredSlides = phones.slice(0, 5);
  const safeFeaturedIndex = featuredSlides.length > 0 ? featuredIndex % featuredSlides.length : 0;
  const featuredPhone = featuredSlides[safeFeaturedIndex];
  const featuredImg = featuredPhone?.image_url || featuredPhone?.models?.image_url || '';
  const featuredTitle = formatPhoneTitle(featuredPhone?.models ?? null);

  function prevFeatured() {
    if (featuredSlides.length <= 1) return;
    setFeaturedIndex((i) => (i - 1 + featuredSlides.length) % featuredSlides.length);
  }

  function nextFeatured() {
    if (featuredSlides.length <= 1) return;
    setFeaturedIndex((i) => (i + 1) % featuredSlides.length);
  }

  return (
    <div className="min-h-screen bg-[#f5f5f7] text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <a href="#" className="flex items-center gap-3">
            <img src="/logo.jpg" alt="HM Phone Shop" className="h-10 w-10 rounded-full border-2 border-[#d4af37] object-cover" />
            <div className="leading-tight">
              <h1 className="text-sm sm:text-base font-bold text-slate-900">ហាង ហ៊ា ម៉ៅ</h1>
              <p className="text-[11px] font-medium text-[#a37c18]">HM Phone Shop</p>
            </div>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#catalog" className="hover:text-slate-950 transition">ស្តុកទំនិញ</a>
            <a href="#services" className="hover:text-slate-950 transition">សេវាកម្ម</a>
            <a href="#reviews" className="hover:text-slate-950 transition">មតិអតិថិជន</a>
            <a href="#contact" className="hover:text-slate-950 transition">ទាក់ទង</a>
          </nav>

          <div className="hidden md:flex items-center gap-2">
            <a
              href={`https://t.me/${TELEGRAM_USERNAME}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 transition"
            >
              <Send className="h-3.5 w-3.5 text-[#c59b27]" />
              <span>Telegram</span>
            </a>
            <a
              href={`tel:${SHOP_PHONE}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition"
            >
              <Phone className="h-3.5 w-3.5 text-[#f0cf65]" />
              <span>{SHOP_PHONE}</span>
            </a>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            aria-label="បើក Menu"
            className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-900 hover:bg-slate-100 transition"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3 shadow-lg">
            <nav className="flex flex-col space-y-1 text-sm font-semibold text-slate-800">
              <a href="#catalog" onClick={() => setMobileMenuOpen(false)} className="rounded-xl px-3 py-2.5 hover:bg-slate-100 transition">ស្តុកទំនិញ</a>
              <a href="#services" onClick={() => setMobileMenuOpen(false)} className="rounded-xl px-3 py-2.5 hover:bg-slate-100 transition">សេវាកម្ម</a>
              <a href="#reviews" onClick={() => setMobileMenuOpen(false)} className="rounded-xl px-3 py-2.5 hover:bg-slate-100 transition">មតិអតិថិជន</a>
              <a href="#contact" onClick={() => setMobileMenuOpen(false)} className="rounded-xl px-3 py-2.5 hover:bg-slate-100 transition">ទាក់ទង</a>
            </nav>
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
              <a
                href={`https://t.me/${TELEGRAM_USERNAME}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 py-2.5 text-xs font-semibold text-slate-800"
              >
                <Send className="h-3.5 w-3.5 text-[#c59b27]" />
                <span>Telegram</span>
              </a>
              <a
                href={`tel:${SHOP_PHONE}`}
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-slate-900 py-2.5 text-xs font-semibold text-white"
              >
                <Phone className="h-3.5 w-3.5 text-[#f0cf65]" />
                <span>ខលឥឡូវ</span>
              </a>
            </div>
          </div>
        )}
      </header>

      {/* Split Luxury Hero Banner */}
      <section className="mx-auto max-w-6xl px-4 pt-4 sm:pt-6 pb-4 sm:pb-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 overflow-hidden rounded-2xl sm:rounded-3xl bg-white border border-slate-200 shadow-sm">
          <div className="lg:col-span-7 flex flex-col justify-center p-5 sm:p-10 lg:p-12 space-y-3 sm:space-y-5">
            <div className="inline-flex w-fit items-center gap-1.5 sm:gap-2 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 sm:px-3.5 sm:py-1.5 text-[10px] sm:text-xs font-semibold text-[#9a7216]">
              <Gift className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
              <span>ប្រូម៉ូសិនចុងឆ្នាំ៖ បញ្ចុះតម្លៃពិសេស + ថែមកាដូជាច្រើន</span>
            </div>

            <h2 className="text-2xl sm:text-4xl lg:text-5xl font-bold leading-snug text-slate-900">
              មជ្ឈមណ្ឌលទូរស័ព្ទដៃ <br />
              <span className="text-[#b5891f]">& គ្រឿងបរិក្ខារផ្ទះទំនើប</span>
            </h2>

            <p className="hidden sm:block max-w-lg text-sm sm:text-base leading-relaxed text-slate-600">
              លក់ទូរស័ព្ទគ្រប់ប្រភេទ គ្រឿងបរិក្ខារផ្ទះទំនើប និងគ្រឿងបន្លាស់សុទ្ធ ធានាគុណភាពច្បាស់លាស់ សេវាបង់រំលស់រហ័ស និងជួសជុលដោយជាងជំនាញ។
            </p>

            <div className="flex items-center gap-2 sm:gap-3 pt-1 sm:pt-2">
              <a
                href="#catalog"
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1 sm:gap-1.5 rounded-full bg-slate-900 px-4 sm:px-6 py-2.5 sm:py-3 text-xs sm:text-sm font-semibold text-white hover:bg-slate-800 transition whitespace-nowrap"
              >
                <span>មើលស្តុកទំនិញ ({phones.length + accessories.length})</span>
                <ChevronRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </a>
              <a
                href={`https://t.me/${TELEGRAM_USERNAME}`}
                target="_blank"
                rel="noreferrer"
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-full border border-slate-300 bg-white px-4 sm:px-6 py-2.5 sm:py-3 text-xs sm:text-sm font-semibold text-slate-800 hover:border-[#c59b27] hover:text-[#9a7216] transition whitespace-nowrap"
              >
                <Send className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#c59b27]" />
                <span>កុម្ម៉ង់ Telegram</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-5 relative flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-4 sm:p-8 text-white">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(212,175,55,0.28),transparent_60%)]" />
            <div className="relative flex flex-row lg:flex-col items-center lg:text-center gap-3.5 sm:gap-4 w-full">
              {featuredSlides.length > 1 && (
                <button
                  type="button"
                  onClick={prevFeatured}
                  aria-label="ម៉ូដែលមុន"
                  className="shrink-0 lg:hidden inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-slate-900/75 text-white hover:border-[#f0cf65] hover:text-[#f0cf65] transition"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
              )}

              <div className="relative flex items-center justify-center lg:w-full shrink-0">
                {featuredSlides.length > 1 && (
                  <button
                    type="button"
                    onClick={prevFeatured}
                    aria-label="ម៉ូដែលមុន"
                    className="hidden lg:inline-flex absolute left-0 sm:left-2 z-10 h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-slate-900/75 text-white hover:border-[#f0cf65] hover:text-[#f0cf65] transition"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => featuredPhone && setSelectedItem({ type: 'phone', data: featuredPhone })}
                  className="h-24 w-24 sm:h-40 sm:w-40 lg:h-56 lg:w-56 rounded-2xl lg:rounded-3xl bg-white p-2 sm:p-3 lg:p-4 flex items-center justify-center shadow-xl hover:scale-105 transition"
                >
                  {featuredImg ? (
                    <img src={featuredImg} alt={featuredTitle} className="h-full w-full object-contain transition-all duration-300" />
                  ) : (
                    <Smartphone className="h-10 w-10 lg:h-20 lg:w-20 text-slate-300" />
                  )}
                </button>

                {featuredSlides.length > 1 && (
                  <button
                    type="button"
                    onClick={nextFeatured}
                    aria-label="ម៉ូដែលបន្ទាប់"
                    className="hidden lg:inline-flex absolute right-0 sm:right-2 z-10 h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-slate-900/75 text-white hover:border-[#f0cf65] hover:text-[#f0cf65] transition"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                )}
              </div>

              {featuredPhone && (
                <div className="flex-1 min-w-0 text-left lg:text-center">
                  <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-[#f0cf65]">
                    ម៉ូដែលលេចធ្លោក្នុងស្តុក
                  </span>
                  <p className="text-sm sm:text-lg font-bold mt-0.5 line-clamp-1">{featuredTitle}</p>
                  <p className="text-lg sm:text-xl font-extrabold text-[#f0cf65] mt-0.5 sm:mt-1">
                    ${Number(featuredPhone.sell_price || 0).toLocaleString()}
                  </p>
                  {featuredSlides.length > 1 && (
                    <div className="flex items-center lg:justify-center gap-1.5 pt-1.5">
                      {featuredSlides.map((p, idx) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setFeaturedIndex(idx)}
                          aria-label={`ម៉ូដែលទី ${idx + 1}`}
                          className={`h-1.5 rounded-full transition-all ${idx === safeFeaturedIndex ? 'w-5 bg-[#f0cf65]' : 'w-1.5 bg-white/35 hover:bg-white/60'}`}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {featuredSlides.length > 1 && (
                <button
                  type="button"
                  onClick={nextFeatured}
                  aria-label="ម៉ូដែលបន្ទាប់"
                  className="shrink-0 lg:hidden inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-slate-900/75 text-white hover:border-[#f0cf65] hover:text-[#f0cf65] transition"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Catalog */}
      <section id="catalog" className="mx-auto max-w-6xl px-4 py-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4 rounded-2xl bg-white border border-slate-200 p-2.5 sm:p-3 shadow-xs">
          <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab('phones')}
              className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1 sm:gap-1.5 rounded-xl px-2.5 sm:px-4 py-2 text-[11px] sm:text-sm font-semibold transition ${
                activeTab === 'phones' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
              <span>ទូរស័ព្ទ ({phones.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('appliances')}
              className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1 sm:gap-1.5 rounded-xl px-2.5 sm:px-4 py-2 text-[11px] sm:text-sm font-semibold transition ${
                activeTab === 'appliances' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Home className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
              <span>គ្រឿងបរិក្ខារផ្ទះ ({homeAppliances.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('accessories')}
              className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1 sm:gap-1.5 rounded-xl px-2.5 sm:px-4 py-2 text-[11px] sm:text-sm font-semibold transition ${
                activeTab === 'accessories' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Headphones className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
              <span>គ្រឿងបន្លាស់ ({phoneAccessories.length})</span>
            </button>
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ស្វែងរកទំនិញ..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#d4af37] focus:bg-white focus:outline-none transition"
            />
          </div>
        </div>

        {activeTab === 'phones' && (
          <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 mr-1">
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#b5891f]" />
                ម៉ាក:
              </span>
              {brands.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setSelectedBrand(b)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition ${
                    selectedBrand === b ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-[#d4af37] hover:text-[#9a7216]'
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex rounded-xl bg-slate-100 p-1">
                  {[
                    { key: 'all', label: 'ទាំងអស់' },
                    { key: 'new', label: 'ថ្មី (New)' },
                    { key: 'used', label: 'មួយទឹក' },
                  ].map((c) => (
                    <button
                      key={c.key}
                      type="button"
                      onClick={() => setSelectedCondition(c.key as 'all' | 'new' | 'used')}
                      className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                        selectedCondition === c.key ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-medium text-slate-500">ទំហំ:</span>
                  <select
                    value={selectedStorage}
                    onChange={(e) => setSelectedStorage(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-[#d4af37] focus:outline-none"
                  >
                    {STORAGE_OPTIONS.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-500">តម្រៀប:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'newest' | 'price_asc' | 'price_desc')}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-[#d4af37] focus:outline-none"
                >
                  <option value="newest">ថ្មីបំផុត</option>
                  <option value="price_asc">តម្លៃ៖ ទាប ទៅ ខ្ពស់</option>
                  <option value="price_desc">តម្លៃ៖ ខ្ពស់ ទៅ ទាប</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'appliances' && (
          <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 mr-1">
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#b5891f]" />
                ប្រភេទ:
              </span>
              {APPLIANCE_SUBCATEGORIES.map((sub) => (
                <button
                  key={sub.key}
                  type="button"
                  onClick={() => setSelectedApplianceGroup(sub.key)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition ${
                    selectedApplianceGroup === sub.key ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-[#d4af37] hover:text-[#9a7216]'
                  }`}
                >
                  {sub.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'accessories' && (
          <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 mr-1">
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#b5891f]" />
                ប្រភេទ:
              </span>
              {ACCESSORY_SUBCATEGORIES.map((sub) => (
                <button
                  key={sub.key}
                  type="button"
                  onClick={() => setSelectedAccessoryGroup(sub.key)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition ${
                    selectedAccessoryGroup === sub.key ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-[#d4af37] hover:text-[#9a7216]'
                  }`}
                >
                  {sub.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-20 text-slate-500 gap-2 text-sm">
            <RefreshCw className="h-4 w-4 animate-spin text-[#c59b27]" />
            <span>កំពុងទាញទិន្នន័យស្តុក...</span>
          </div>
        ) : activeTab === 'phones' ? (
          filteredPhones.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center space-y-3">
              <p className="text-sm text-slate-500">មិនទាន់មានទូរស័ព្ទត្រូវនឹងការស្វែងរកទេ</p>
              <button type="button" onClick={resetPhoneFilters} className="rounded-full bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-[#b5891f] transition">
                បង្ហាញទាំងអស់វិញ
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
              {filteredPhones.map((phone) => {
                const title = formatPhoneTitle(phone.models);
                const img = phone.image_url || phone.models?.image_url || '';
                const orderMsg = `សួស្តីហាង ហ៊ា ម៉ៅ! ខ្ញុំចាប់អារម្មណ៍ ${title} (${phone.storage}, ${phone.color}) តម្លៃ $${Number(phone.sell_price).toLocaleString()}`;
                return (
                  <div
                    key={phone.id}
                    className="group rounded-2xl sm:rounded-3xl border border-slate-200 bg-white p-2.5 sm:p-4 flex flex-col justify-between gap-2.5 sm:gap-4 hover:shadow-lg hover:border-[#d4af37]/60 transition-all duration-300"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedItem({ type: 'phone', data: phone })}
                      className="text-left space-y-2.5 sm:space-y-4 w-full"
                    >
                      <div className="relative h-36 sm:h-60 w-full rounded-xl sm:rounded-2xl bg-white flex items-center justify-center overflow-hidden p-2 sm:p-4">
                        <span className="absolute left-1 top-1 sm:left-2 sm:top-2 inline-flex items-center gap-0.5 sm:gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 sm:px-2.5 text-[9px] sm:text-[11px] font-semibold text-emerald-700">
                          <CheckCircle2 className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                          <span>មានស្តុក</span>
                        </span>
                        {phone.condition && (
                          <span className="absolute right-1 top-1 sm:right-2 sm:top-2 rounded-full bg-amber-50 border border-amber-200 px-1.5 py-0.5 sm:px-2.5 text-[9px] sm:text-[11px] font-semibold text-[#9a7216]">
                            {phone.condition}
                          </span>
                        )}
                        {img ? (
                          <img src={img} alt={title} loading="lazy" className="h-full w-full object-contain group-hover:scale-105 transition-transform duration-300" />
                        ) : (
                          <Smartphone className="h-10 w-10 sm:h-14 sm:w-14 text-slate-300" />
                        )}
                      </div>

                      <div className="space-y-1.5 sm:space-y-2 px-0.5 sm:px-1">
                        <h3 className="font-bold text-slate-900 text-xs sm:text-base line-clamp-1">{title}</h3>
                        <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
                          {phone.storage && (
                            <span className="rounded-md sm:rounded-lg bg-slate-100 px-1.5 py-0.5 sm:px-2.5 sm:py-1 text-[10px] sm:text-xs font-medium text-slate-700">
                              {phone.storage}
                            </span>
                          )}
                          {phone.color && (
                            <span className="inline-flex items-center gap-1 rounded-md sm:rounded-lg bg-slate-100 px-1.5 py-0.5 sm:px-2.5 sm:py-1 text-[10px] sm:text-xs font-medium text-slate-700">
                              <span
                                className="h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full border border-slate-300 shrink-0"
                                style={{ backgroundColor: getColorHex(phone.color, phone.color_hex) }}
                              />
                              <span className="hidden sm:inline">{phone.color}</span>
                            </span>
                          )}
                          {phone.battery_health && (
                            <span className="inline-flex items-center gap-0.5 sm:gap-1 rounded-md sm:rounded-lg bg-emerald-50 px-1.5 py-0.5 sm:px-2.5 sm:py-1 text-[10px] sm:text-xs font-semibold text-emerald-700">
                              <BatteryCharging className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                              {phone.battery_health}%
                            </span>
                          )}
                        </div>
                        <div className="pt-1 sm:pt-2 flex flex-col sm:flex-row sm:items-baseline sm:justify-between">
                          <p className="text-base sm:text-2xl font-extrabold text-slate-900">${Number(phone.sell_price || 0).toLocaleString()}</p>
                          <span className="text-[10px] sm:text-xs text-slate-500">ចុចមើលលម្អិត</span>
                        </div>
                        <p className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-medium text-[#9a7216]">
                          <Gift className="h-3.5 w-3.5 shrink-0" />
                          <span>ថែមស្រោម + ហ្វីល + បង់រំលស់បាន</span>
                        </p>
                      </div>
                    </button>

                    <a
                      href={buildTelegramOrderUrl(orderMsg)}
                      target="_blank"
                      rel="noreferrer"
                      className="w-full inline-flex items-center justify-center gap-1 sm:gap-2 rounded-xl sm:rounded-2xl bg-slate-900 py-2 sm:py-3 text-[11px] sm:text-sm font-semibold text-white hover:bg-[#b5891f] transition"
                    >
                      <Send className="h-3 w-3 sm:h-4 sm:w-4" />
                      <span>កុម្ម៉ង់ Telegram</span>
                      <ArrowUpRight className="hidden sm:inline h-4 w-4" />
                    </a>
                  </div>
                );
              })}
            </div>
          )
        ) : activeTab === 'appliances' ? (
          filteredAppliances.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center space-y-3">
              <p className="text-sm text-slate-500">
                មិនទាន់មានគ្រឿងបរិក្ខារផ្ទះក្នុងក្រុមនេះទេ (សូមដាក់ Category ក្នុងប្រព័ន្ធស្តុក ដូចជា &quot;ផ្ទះបាយ&quot; ឬ &quot;គ្រឿងបរិក្ខារផ្ទះ&quot;)
              </p>
              <button type="button" onClick={resetApplianceFilters} className="rounded-full bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-[#b5891f] transition">
                បង្ហាញទាំងអស់វិញ
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
              {filteredAppliances.map((item) => {
                const orderMsg = `សួស្តីហាង ហ៊ា ម៉ៅ! ខ្ញុំចាប់អារម្មណ៍ ${item.name} តម្លៃ $${Number(item.sell_price).toLocaleString()}`;
                return (
                  <div
                    key={item.id}
                    className="group rounded-2xl sm:rounded-3xl border border-slate-200 bg-white p-2.5 sm:p-4 flex flex-col justify-between gap-2.5 sm:gap-4 hover:shadow-lg hover:border-[#d4af37]/60 transition-all duration-300"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedItem({ type: 'accessory', data: item, isAppliance: true })}
                      className="text-left space-y-2.5 sm:space-y-4 w-full"
                    >
                      <div className="relative h-36 sm:h-56 w-full rounded-xl sm:rounded-2xl bg-white flex items-center justify-center overflow-hidden p-2 sm:p-4">
                        <span className="absolute left-1 top-1 sm:left-2 sm:top-2 inline-flex items-center gap-0.5 sm:gap-1 rounded-full bg-amber-50 border border-amber-200 px-1.5 py-0.5 sm:px-2.5 text-[9px] sm:text-[11px] font-semibold text-[#9a7216]">
                          <Home className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                          <span>គ្រឿងផ្ទះ</span>
                        </span>
                        {item.image_url ? (
                          <img src={item.image_url} alt={item.name} loading="lazy" className="h-full w-full object-contain group-hover:scale-105 transition-transform duration-300" />
                        ) : (
                          <Home className="h-10 w-10 sm:h-14 sm:w-14 text-slate-300" />
                        )}
                      </div>

                      <div className="space-y-1.5 sm:space-y-2 px-0.5 sm:px-1">
                        <h3 className="font-bold text-slate-900 text-xs sm:text-base line-clamp-1">{item.name}</h3>
                        <p className="text-[10px] sm:text-xs text-slate-500 line-clamp-1">
                          {item.category}
                          {item.color ? ` • ${item.color}` : ''}
                        </p>
                        <div className="pt-1 sm:pt-2 flex items-baseline justify-between">
                          <p className="text-base sm:text-2xl font-extrabold text-slate-900">${Number(item.sell_price || 0).toLocaleString()}</p>
                          <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 sm:px-2 text-[10px] sm:text-[11px] font-semibold text-emerald-700">
                            សល់ {item.qty_in_stock}
                          </span>
                        </div>
                      </div>
                    </button>

                    <a
                      href={buildTelegramOrderUrl(orderMsg)}
                      target="_blank"
                      rel="noreferrer"
                      className="w-full inline-flex items-center justify-center gap-1 sm:gap-2 rounded-xl sm:rounded-2xl bg-slate-900 py-2 sm:py-3 text-[11px] sm:text-sm font-semibold text-white hover:bg-[#b5891f] transition"
                    >
                      <Send className="h-3 w-3 sm:h-4 sm:w-4" />
                      <span>កុម្ម៉ង់ Telegram</span>
                      <ArrowUpRight className="hidden sm:inline h-4 w-4" />
                    </a>
                  </div>
                );
              })}
            </div>
          )
        ) : filteredAccessories.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center space-y-3">
            <p className="text-sm text-slate-500">
              មិនទាន់មានគ្រឿងបន្លាស់ក្នុងក្រុមនេះទេ (សូមដាក់ Category ក្នុងប្រព័ន្ធស្តុក ដូចជា &quot;សាកថ្ម&quot;, &quot;កាស&quot;, ឬ &quot;ស្រោម&quot;)
            </p>
            <button type="button" onClick={resetAccessoryFilters} className="rounded-full bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-[#b5891f] transition">
              បង្ហាញទាំងអស់វិញ
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {filteredAccessories.map((acc) => {
              const orderMsg = `សួស្តីហាង ហ៊ា ម៉ៅ! ខ្ញុំចង់ទិញ ${acc.name} តម្លៃ $${Number(acc.sell_price).toLocaleString()}`;
              return (
                <div
                  key={acc.id}
                  className="group rounded-2xl border border-slate-200 bg-white p-2.5 sm:p-3.5 flex flex-col justify-between gap-2.5 sm:gap-3 hover:shadow-md transition"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedItem({ type: 'accessory', data: acc, isAppliance: false })}
                    className="text-left space-y-2 sm:space-y-3 w-full"
                  >
                    <div className="h-32 sm:h-44 w-full rounded-xl bg-white flex items-center justify-center overflow-hidden p-2 sm:p-3">
                      {acc.image_url ? (
                        <img src={acc.image_url} alt={acc.name} loading="lazy" className="h-full w-full object-contain group-hover:scale-105 transition-transform duration-300" />
                      ) : (
                        <Headphones className="h-8 w-8 sm:h-10 sm:w-10 text-slate-300" />
                      )}
                    </div>
                    <div className="px-0.5">
                      <h3 className="font-bold text-slate-900 text-xs sm:text-sm truncate">{acc.name}</h3>
                      <p className="text-[10px] sm:text-xs text-slate-500 truncate mt-0.5">
                        {acc.category}
                        {acc.color ? ` • ${acc.color}` : ''}
                      </p>
                      <div className="flex items-center justify-between pt-1.5 sm:pt-2">
                        <p className="text-sm sm:text-lg font-extrabold text-slate-900">${Number(acc.sell_price || 0).toLocaleString()}</p>
                        <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 sm:px-2 text-[10px] sm:text-[11px] font-semibold text-emerald-700">
                          សល់ {acc.qty_in_stock}
                        </span>
                      </div>
                    </div>
                  </button>

                  <a
                    href={buildTelegramOrderUrl(orderMsg)}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full inline-flex items-center justify-center gap-1 sm:gap-1.5 rounded-xl bg-slate-900 py-2 sm:py-2.5 text-[11px] sm:text-xs font-semibold text-white hover:bg-[#b5891f] transition"
                  >
                    <Send className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                    <span>កុម្ម៉ង់ទិញ</span>
                  </a>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Services */}
      <section id="services" className="mx-auto max-w-6xl px-4 py-12 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-[11px] font-semibold text-[#9a7216]">
              សេវាកម្ម & ទំនុកចិត្ត
            </span>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
              ហេតុអ្វីបានជាអតិថិជនជ្រើសរើស ហាង ហ៊ា ម៉ៅ?
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              ធានាគុណភាពច្បាស់លាស់ ទាំងទូរស័ព្ទគ្រប់ប្រភេទ គ្រឿងបរិក្ខារផ្ទះ និងគ្រឿងបន្លាស់សុទ្ធ។
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <a
              href={`https://t.me/${TELEGRAM_USERNAME}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-[#b5891f] transition"
            >
              <Send className="h-3.5 w-3.5 text-[#f0cf65]" />
              <span>សាកសួរសេវាកម្មតាម Telegram</span>
            </a>
            <a
              href={`tel:${SHOP_PHONE}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:border-[#d4af37] hover:text-[#9a7216] transition"
            >
              <Phone className="h-3.5 w-3.5 text-[#b5891f]" />
              <span>ខល {SHOP_PHONE}</span>
            </a>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {[
            { icon: Smartphone, badge: 'វាយតម្លៃខ្ពស់', title: 'ទិញ-លក់ & ប្តូរស៊េរី', desc: 'ទទួលទិញ លក់ និងប្តូរស៊េរីទូរស័ព្ទថ្មី-មួយទឹក ម៉ាស៊ីនស្អាត តម្លៃសមរម្យ។' },
            { icon: Home, badge: 'ស្តុកច្រើនជម្រើស', title: 'គ្រឿងបរិក្ខារផ្ទះ', desc: 'ផ្ទះបាយ ត្រជាក់ & ខ្យល់ សម្អាត ទូទឹកកក និងបរិក្ខារទំនើបៗពេញផ្ទះ។' },
            { icon: CreditCard, badge: 'អនុម័តរហ័ស', title: 'សេវាបង់រំលស់', desc: 'ឯកសារងាយស្រួល ការប្រាក់ទាប មិនត្រូវការអ្នកធានាស្មុគស្មាញ។' },
            { icon: Wrench, badge: 'ឆែកម៉ាស៊ីនមិនគិតថ្លៃ', title: 'ជួសជុលគ្រប់ប្រភេទ', desc: 'ប្តូរអេក្រង់ ថ្ម និងដោះស្រាយបញ្ហាម៉ាស៊ីនដោយជាងជំនាញ។' },
            { icon: ShieldCheck, badge: 'អាចឆែកធានាបាន', title: 'ធានាច្បាស់លាស់ & វិក្កយបត្រ', desc: 'មានវិក្កយបត្រត្រឹមត្រូវ និងកំណត់រយៈពេលធានាច្បាស់លាស់លើប្រព័ន្ធ។' },
            { icon: Truck, badge: 'តំឡើងដល់ផ្ទះ', title: 'ដឹកជញ្ជូន & តំឡើង', desc: 'ដឹករហ័សទូទាំងរាជធានី-ខេត្ត និងជួយតំឡើងសម្រាប់គ្រឿងបរិក្ខារផ្ទះ។' },
          ].map((srv) => (
            <div key={srv.title} className="rounded-2xl border border-slate-200 bg-white p-3 sm:p-5 shadow-xs hover:border-[#d4af37]/60 hover:shadow-md transition flex flex-col justify-between gap-2 sm:gap-3">
              <div className="space-y-2 sm:space-y-3">
                <div className="flex items-start justify-between gap-1.5 sm:gap-2">
                  <div className="inline-flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-lg sm:rounded-xl bg-amber-50 text-[#b5891f]">
                    <srv.icon className="h-4 w-4 sm:h-5 sm:w-5" />
                  </div>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[9px] sm:text-[11px] font-semibold text-slate-700 text-right leading-tight">
                    {srv.badge}
                  </span>
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">{srv.title}</h3>
                  <p className="mt-1 text-[11px] sm:text-xs leading-relaxed text-slate-600">{srv.desc}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Reviews */}
      <section id="reviews" className="mx-auto max-w-6xl px-4 pb-12 space-y-6">
        <div className="flex flex-col items-center text-center space-y-2.5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3.5 py-1 text-xs font-semibold text-[#9a7216]">
            <Star className="h-3.5 w-3.5 fill-[#d4af37] text-[#d4af37]" />
            <span>4.9 / 5.0 • ផ្កាយ ៥ • ទំនុកចិត្តពីអតិថិជន</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">មតិអតិថិជនដែលបានទិញនៅហាង</h2>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
          {[
            { name: 'សុខា រតនា', bought: 'បានទិញ iPhone មួយទឹក', time: 'ទិញផ្ទាល់នៅហាង', note: 'ទិញ iPhone មួយទឹក ស្អាតដូចថ្មី ថ្មខ្ពស់ ហើយម្ចាស់ហាងណែនាំល្អណាស់។' },
            { name: 'ចាន់ ដារ៉ា', bought: 'សេវាបង់រំលស់', time: 'អនុម័តរហ័ស', note: 'សេវាបង់រំលស់លឿន ឯកសារងាយស្រួល តម្លៃសមរម្យ និងមានធានាច្បាស់លាស់។' },
            { name: 'វិចិត្រ សម្បត្តិ', bought: 'គ្រឿងបរិក្ខារផ្ទះ & គ្រឿងបន្លាស់', time: 'ទិញផ្ទាល់នៅហាង', note: 'ទិញគ្រឿងបរិក្ខារផ្ទះ និងគ្រឿងបន្លាស់នៅទីនេះ គុណភាពល្អ ទំនុកចិត្តខ្ពស់។' },
          ].map((rev) => (
            <div key={rev.name} className="rounded-2xl border border-slate-200 bg-white p-3 sm:p-5 flex flex-col justify-between gap-2.5 sm:gap-4 hover:border-[#d4af37]/60 hover:shadow-md transition">
              <div className="space-y-2 sm:space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2">
                  <div className="flex items-center gap-0.5 text-[#d4af37]">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className="h-3 w-3 sm:h-3.5 sm:w-3.5 fill-[#d4af37]" />
                    ))}
                  </div>
                  <span className="inline-flex items-center gap-0.5 sm:gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-1.5 sm:px-2.5 py-0.5 text-[9px] sm:text-[10px] font-semibold text-emerald-700">
                    <BadgeCheck className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    <span>អតិថិជនពិត</span>
                  </span>
                </div>
                <p className="text-[11px] sm:text-xs font-semibold text-[#9a7216] leading-snug">{rev.bought}</p>
                <p className="text-[11px] sm:text-xs leading-relaxed text-slate-600">“{rev.note}”</p>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-2 pt-2 sm:pt-3 border-t border-slate-100 text-[11px] sm:text-xs">
                <div className="flex items-center gap-1 sm:gap-1.5 font-bold text-slate-900">
                  <MessageCircle className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-[#b5891f] shrink-0" />
                  <span className="truncate">{rev.name}</span>
                </div>
                <span className="text-[10px] sm:text-[11px] text-slate-500">{rev.time}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Footer with Google Maps Link */}
      <footer id="contact" className="border-t border-slate-200 bg-white px-4 py-6 pb-20 sm:pb-6 text-xs text-slate-600">
        <div className="mx-auto max-w-6xl space-y-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <a href="#" className="flex items-center gap-3 shrink-0">
              <img src="/logo.jpg" alt="HM Phone Shop" className="h-10 w-10 rounded-full border-2 border-[#d4af37] object-cover" />
              <div className="leading-tight">
                <p className="text-sm font-bold text-slate-900">ហាង ហ៊ា ម៉ៅ</p>
                <p className="text-[11px] font-medium text-[#a37c18]">HM Phone Shop</p>
              </div>
            </a>

            <div className="flex items-center gap-2 shrink-0">
              <a
                href={`https://t.me/${TELEGRAM_USERNAME}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 transition"
              >
                <Send className="h-3.5 w-3.5 text-[#c59b27]" />
                <span>Telegram</span>
              </a>
              <a
                href={`tel:${SHOP_PHONE}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition"
              >
                <Phone className="h-3.5 w-3.5 text-[#f0cf65]" />
                <span>{SHOP_PHONE}</span>
              </a>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <a
                href={SHOP_MAP_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#9a7216] hover:underline"
              >
                <MapPin className="h-3.5 w-3.5 text-[#b5891f]" />
                <span>មើលទីតាំង Google Maps</span>
              </a>
              <span>•</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-[#b5891f]" />
                <span>08:00 ព្រឹក – 08:00 យប់</span>
              </span>
            </div>
            <p>© 2026 HM Phone Shop. All rights reserved.</p>
          </div>
        </div>
      </footer>

      {/* Floating Telegram & Call Buttons */}
      <div className="fixed bottom-4 right-4 z-40 flex flex-col gap-2.5">
        <a
          href={`tel:${SHOP_PHONE}`}
          aria-label="ខលមកហាង"
          className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-slate-900 text-[#f0cf65] shadow-lg ring-2 ring-white hover:scale-105 transition"
        >
          <Phone className="h-5 w-5" />
        </a>
        <a
          href={`https://t.me/${TELEGRAM_USERNAME}`}
          target="_blank"
          rel="noreferrer"
          aria-label="ឆាត Telegram"
          className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#229ED9] text-white shadow-lg ring-2 ring-white hover:scale-105 transition"
        >
          <Send className="h-5 w-5" />
        </a>
      </div>

      {/* Product Detail Modal */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setSelectedItem(null)}
        >
          <div
            className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl bg-white p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold text-[#9a7216]">
                  {selectedItem.type === 'phone'
                    ? 'ព័ត៌មានលម្អិតទូរស័ព្ទ'
                    : selectedItem.isAppliance
                    ? 'គ្រឿងបរិក្ខារផ្ទះ'
                    : 'គ្រឿងបន្លាស់'}
                </p>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                  {selectedItem.type === 'phone'
                    ? formatPhoneTitle(selectedItem.data.models)
                    : selectedItem.data.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                aria-label="បិទ"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 transition"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="h-56 sm:h-64 w-full rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-center p-4">
              {selectedItem.type === 'phone' ? (
                selectedItem.data.image_url || selectedItem.data.models?.image_url ? (
                  <img
                    src={selectedItem.data.image_url || selectedItem.data.models?.image_url || ''}
                    alt={formatPhoneTitle(selectedItem.data.models)}
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <Smartphone className="h-16 w-16 text-slate-300" />
                )
              ) : selectedItem.data.image_url ? (
                <img
                  src={selectedItem.data.image_url}
                  alt={selectedItem.data.name}
                  className="h-full w-full object-contain"
                />
              ) : selectedItem.isAppliance ? (
                <Home className="h-16 w-16 text-slate-300" />
              ) : (
                <Headphones className="h-16 w-16 text-slate-300" />
              )}
            </div>

            <div className="flex items-baseline justify-between">
              <p className="text-3xl font-extrabold text-slate-900">
                ${Number(selectedItem.data.sell_price || 0).toLocaleString()}
              </p>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>
                  {selectedItem.type === 'phone'
                    ? 'មានស្តុក'
                    : `សល់ ${selectedItem.data.qty_in_stock}`}
                </span>
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              {selectedItem.type === 'phone' ? (
                <>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <span className="text-slate-500">ទំហំផ្ទុក</span>
                    <p className="font-bold text-slate-900 mt-0.5">{selectedItem.data.storage || '-'}</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <span className="text-slate-500">ពណ៌</span>
                    <p className="font-bold text-slate-900 mt-0.5 flex items-center gap-1.5">
                      <span
                        className="h-3 w-3 rounded-full border border-slate-300"
                        style={{ backgroundColor: getColorHex(selectedItem.data.color, selectedItem.data.color_hex) }}
                      />
                      <span>{selectedItem.data.color || '-'}</span>
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <span className="text-slate-500">ស្ថានភាព</span>
                    <p className="font-bold text-slate-900 mt-0.5">{selectedItem.data.condition || '-'}</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <span className="text-slate-500">សុខភាពថ្ម</span>
                    <p className="font-bold text-emerald-700 mt-0.5">
                      {selectedItem.data.battery_health ? `${selectedItem.data.battery_health}%` : 'សុទ្ធ / ថ្មី'}
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <span className="text-slate-500">ប្រភេទ</span>
                    <p className="font-bold text-slate-900 mt-0.5">{selectedItem.data.category || '-'}</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <span className="text-slate-500">ពណ៌</span>
                    <p className="font-bold text-slate-900 mt-0.5">{selectedItem.data.color || '-'}</p>
                  </div>
                </>
              )}
            </div>

            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-[#8c6612] flex items-start gap-2">
              <Gift className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                {selectedItem.type === 'phone'
                  ? 'ថែមស្រោម + ហ្វីលការពារ + ធានាច្បាស់លាស់ពីហាង។ អាចស្នើបង់រំលស់រហ័សបាន។'
                  : 'ធានាគុណភាពច្បាស់លាស់ មានវិក្កយបត្រត្រឹមត្រូវ និងសេវាដឹកជញ្ជូនរហ័ស។'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <a
                href={`tel:${SHOP_PHONE}`}
                className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-slate-300 bg-white py-3 text-xs sm:text-sm font-semibold text-slate-900 hover:bg-slate-50 transition"
              >
                <Phone className="h-4 w-4 text-[#b5891f]" />
                <span>ខលសួរ</span>
              </a>
              <a
                href={buildTelegramOrderUrl(
                  selectedItem.type === 'phone'
                    ? `សួស្តីហាង ហ៊ា ម៉ៅ! ខ្ញុំចាប់អារម្មណ៍ ${formatPhoneTitle(selectedItem.data.models)} (${selectedItem.data.storage}, ${selectedItem.data.color}) តម្លៃ $${Number(selectedItem.data.sell_price).toLocaleString()}`
                    : `សួស្តីហាង ហ៊ា ម៉ៅ! ខ្ញុំចង់ទិញ ${selectedItem.data.name} តម្លៃ $${Number(selectedItem.data.sell_price).toLocaleString()}`
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-slate-900 py-3 text-xs sm:text-sm font-semibold text-white hover:bg-[#b5891f] transition"
              >
                <Send className="h-4 w-4" />
                <span>កុម្ម៉ង់ Telegram</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}