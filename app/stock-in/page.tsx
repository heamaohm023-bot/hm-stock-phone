'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import ImeiScannerModal from '@/components/ImeiScannerModal';
import {
  ArrowLeft,
  ScanBarcode,
  Save,
  Sparkles,
  Image as ImageIcon,
  Truck,
  FileText,
  AlertTriangle,
  CheckCircle2,
  Repeat,
  RotateCcw,
  Smartphone,
  Upload,
  X,
  Pencil,
  Plus,
  Plug,
  Wand2,
  Headphones,
  ChevronDown,
  Check,
} from 'lucide-react';

interface PhoneModelOption {
  id: string;
  brand: string;
  name: string;
}

type StockItemKind = 'phone' | 'accessory' | 'appliance';
type ColorGroup = 'appliance' | 'all' | 'apple' | 'samsung' | 'android';
type AccessoryStatus = 'in_stock' | 'sold' | 'reserved' | 'warranty';

interface QuickColorOption {
  label: string;
  dot: string;
  hex: string;
  groups: Exclude<ColorGroup, 'all'>[];
}

const SUPPLIERS = [
  'ផ្គត់ផ្គង់ដោយហាងផ្ទាល់',
  'អ្នកផ្គត់ផ្គង់ក្នុងស្រុក',
  'ហាងបោះដុំភ្នំពេញ',
  'នាំចូលផ្ទាល់',
  'ដៃគូប្តូរគ្រឿង',
  'ផ្សេងៗ',
];

const DEFAULT_SUPPLIER = SUPPLIERS[1]; // 'អ្នកផ្គត់ផ្គង់ក្នុងស្រុក'

const ACCESSORY_SUBCATEGORY_GROUPS = [
  {
    group: '១. ស្រោម និងការពារ (Cases & Protection)',
    items: [
      'ស្រោមទូរស័ព្ទ (Case / MagSafe)',
      'កញ្ចក់ការពារអេក្រង់ (Tempered / Privacy)',
      'ការពារកាមេរ៉ា (Lens Protector)',
      'ហ្វីល / ស្ទីគ័រការពារតួ',
    ],
  },
  {
    group: '២. សាក និងថាមពល (Charging & Power)',
    items: [
      'ឆ្នាំងសាក (Adapter / PD Fast Charger)',
      'ខ្សែសាក (USB-C / Lightning / Cable)',
      'ថ្មជំនួយ (Power Bank)',
      'ឆ្នាំងសាកឥតខ្សែ (MagSafe / Wireless)',
      'ឆ្នាំងសាកក្នុងឡាន (Car Charger)',
    ],
  },
  {
    group: '៣. សំឡេង (Audio)',
    items: [
      'កាសប៊្លូធូស / Earbuds',
      'កាសខ្សែ (Wired Earphones)',
      'Speaker តូចចល័ត',
    ],
  },
  {
    group: '៤. ជំនួយ និងគ្រឿងបន្ថែម',
    items: [
      'ជើងទម្រ / ដៃកាន់ / Ring Holder',
      'ក្បាលបំប្លែង (Dongle / OTG)',
      'ម្ជុលចាក់ SIM / ឈុតសម្អាត',
      'ផ្សេងៗ',
    ],
  },
] as const;

const ACCESSORY_SUBCATEGORIES: string[] = ACCESSORY_SUBCATEGORY_GROUPS.flatMap((g) => [
  ...g.items,
]);

const APPLIANCE_SUBCATEGORY_GROUPS = [
  {
    group: '១. គ្រឿងបរិក្ខារផ្ទះបាយ (Kitchen Appliances)',
    items: [
      'ចង្ក្រានអគ្គិសនី / ចង្ក្រានម៉ាញ៉េទិច',
      'ឆ្នាំងបាយអគ្គិសនី / ឆ្នាំងបញ្ចុះកម្ដៅ',
      'កំសៀវដាំទឹកអគ្គិសនី',
      'ម៉ាស៊ីនឆុងកាហ្វេ / ក្រឡុក / ច្របាច់ផ្លែឈើ',
      'មីក្រូវ៉េវ / ឡដុត',
      'ទូទឹកកក / ទូក្លាសេ',
      'ម៉ាស៊ីនលាងចាន / បូមផ្សែងផ្ទះបាយ',
    ],
  },
  {
    group: '២. គ្រឿងសម្អាត និងថែទាំសម្លៀកបំពាក់',
    items: [
      'ម៉ាស៊ីនបូមធូលី (ដៃចល័ត / Robot)',
      'ម៉ាស៊ីនបោកគក់ / សម្ងួតខោអាវ',
      'ឆ្នាំងអ៊ុត / ចំហាយអ៊ុតសម្លៀកបំពាក់',
    ],
  },
  {
    group: '៣. គ្រឿងបរិក្ខារបរិយាកាស និងទឹក',
    items: [
      'កង្ហារ (ធម្មតា / អ័ព្ទ / បញ្ចុះកម្ដៅ)',
      'ម៉ាស៊ីនត្រជាក់ (Air Conditioner)',
      'ម៉ាស៊ីនបន្សុទ្ធខ្យល់ / កាត់សំណើម',
      'ម៉ាស៊ីនទឹកក្ដៅ-ត្រជាក់ / ចម្រោះទឹក',
    ],
  },
  {
    group: '៤. គ្រឿងអេឡិចត្រូនិកកម្សាន្ត និងប្រើប្រាស់ទូទៅ',
    items: [
      'ទូរទស្សន៍ / Speaker / Soundbar',
      'អំពូលភ្លើងឆ្លាតវៃ / Smart Home',
      'ផ្សេងៗ',
    ],
  },
] as const;

const APPLIANCE_SUBCATEGORIES: string[] = APPLIANCE_SUBCATEGORY_GROUPS.flatMap((g) => [
  ...g.items,
]);

const WARRANTY_OPTIONS = ['គ្មានធានា', '3 ខែ', '6 ខែ', '12 ខែ', '24 ខែ'];

const QUICK_COLORS: QuickColorOption[] = [
  // Home Appliances
  { label: 'White', dot: 'bg-white border border-slate-300', hex: '#FFFFFF', groups: ['appliance'] },
  { label: 'Matte Black', dot: 'bg-neutral-900', hex: '#171717', groups: ['appliance'] },
  { label: 'Stainless Steel', dot: 'bg-slate-400', hex: '#94A3B8', groups: ['appliance'] },
  { label: 'Cream', dot: 'bg-orange-50 border border-slate-300', hex: '#FFF7ED', groups: ['appliance'] },
  { label: 'Grey', dot: 'bg-slate-500', hex: '#64748B', groups: ['appliance'] },
  { label: 'Champagne Gold', dot: 'bg-amber-300', hex: '#FCD34D', groups: ['appliance'] },
  { label: 'Mint Green', dot: 'bg-emerald-300', hex: '#6EE7B7', groups: ['appliance'] },
  { label: 'Navy', dot: 'bg-blue-900', hex: '#1E3A8A', groups: ['appliance'] },

  // Apple / iPhone
  { label: 'Burgundy', dot: 'bg-rose-900', hex: '#6E1D33', groups: ['apple'] },
  { label: 'Natural Titanium', dot: 'bg-stone-400', hex: '#A8A29E', groups: ['apple'] },
  { label: 'Desert Titanium', dot: 'bg-amber-700', hex: '#B45309', groups: ['apple'] },
  { label: 'Ultramarine', dot: 'bg-indigo-600', hex: '#4F46E5', groups: ['apple'] },
  { label: 'Teal', dot: 'bg-teal-600', hex: '#0D9488', groups: ['apple'] },
  { label: 'Pink', dot: 'bg-pink-400', hex: '#F472B6', groups: ['apple', 'android'] },
  { label: 'Starlight', dot: 'bg-amber-50 border border-slate-300', hex: '#FEF3C7', groups: ['apple'] },
  { label: 'Midnight', dot: 'bg-indigo-950', hex: '#1E1B4B', groups: ['apple'] },
  { label: 'Space Black', dot: 'bg-neutral-900', hex: '#171717', groups: ['apple'] },
  { label: 'Sierra Blue', dot: 'bg-sky-400', hex: '#38BDF8', groups: ['apple'] },
  { label: 'Alpine Green', dot: 'bg-emerald-800', hex: '#065F46', groups: ['apple'] },
  { label: 'Deep Purple', dot: 'bg-purple-900', hex: '#581C87', groups: ['apple'] },
  { label: 'Product Red', dot: 'bg-red-600', hex: '#DC2626', groups: ['apple'] },

  // Samsung / Galaxy
  { label: 'Phantom Black', dot: 'bg-zinc-950', hex: '#09090B', groups: ['samsung'] },
  { label: 'Titanium Gray', dot: 'bg-zinc-500', hex: '#71717A', groups: ['samsung'] },
  { label: 'Titanium Violet', dot: 'bg-purple-400', hex: '#C084FC', groups: ['samsung'] },
  { label: 'Titanium Yellow', dot: 'bg-yellow-400', hex: '#FACC15', groups: ['samsung'] },
  { label: 'Titanium Blue', dot: 'bg-sky-600', hex: '#0284C7', groups: ['samsung'] },
  { label: 'Cream', dot: 'bg-orange-50 border border-slate-300', hex: '#FFF7ED', groups: ['samsung'] },
  { label: 'Mint', dot: 'bg-emerald-300', hex: '#6EE7B7', groups: ['samsung'] },
  { label: 'Lavender', dot: 'bg-violet-300', hex: '#C4B5FD', groups: ['samsung'] },
  { label: 'Graphite', dot: 'bg-slate-700', hex: '#334155', groups: ['samsung'] },
  { label: 'Emerald', dot: 'bg-emerald-600', hex: '#059669', groups: ['samsung'] },

  // OPPO / vivo / HONOR / Huawei / Xiaomi
  { label: 'Midnight Black', dot: 'bg-slate-950', hex: '#020617', groups: ['android'] },
  { label: 'Starry Blue', dot: 'bg-blue-700', hex: '#1D4ED8', groups: ['android'] },
  { label: 'Aurora Green', dot: 'bg-teal-500', hex: '#14B8A6', groups: ['android'] },
  { label: 'Pearl White', dot: 'bg-white border border-slate-300', hex: '#F8FAFC', groups: ['android'] },
  { label: 'Sunset Gold', dot: 'bg-amber-400', hex: '#FBBF24', groups: ['android'] },
  { label: 'Silver Frost', dot: 'bg-slate-200', hex: '#E2E8F0', groups: ['android'] },
  { label: 'Phantom Purple', dot: 'bg-purple-700', hex: '#7E22CE', groups: ['android'] },
  { label: 'Nebula Red', dot: 'bg-rose-600', hex: '#E11D48', groups: ['android'] },

  // Classic Universal
  { label: 'Black', dot: 'bg-slate-900', hex: '#18181B', groups: ['apple', 'samsung', 'android'] },
  { label: 'White', dot: 'bg-white border border-slate-300', hex: '#FFFFFF', groups: ['apple', 'samsung', 'android'] },
  { label: 'Silver', dot: 'bg-slate-300', hex: '#CBD5E1', groups: ['apple', 'samsung', 'android'] },
];

const POPULAR_COLOR_LABELS = [
  'White',
  'Matte Black',
  'Stainless Steel',
  'Burgundy',
  'Natural Titanium',
  'Desert Titanium',
  'Space Black',
  'Titanium Gray',
  'Starry Blue',
  'Aurora Green',
  'Black',
  'Silver',
];

const COLOR_TABS: { id: ColorGroup; label: string }[] = [
  { id: 'appliance', label: 'គ្រឿងផ្ទះ' },
  { id: 'apple', label: 'Apple' },
  { id: 'samsung', label: 'Samsung' },
  { id: 'android', label: 'Android' },
  { id: 'all', label: 'ពេញនិយម' },
];

const QUICK_NOTES = [
  'ប្តូរអេក្រង់',
  'គ្មានប្រអប់',
  'SIM Lock',
  'ស្នាមតិចនៅគែម',
  'គ្រឿងស្អាត 99%',
];

const ACCESSORY_QUICK_NOTES = [
  'Original / ដើម',
  'គុណភាពល្អ (AAA)',
  'MagSafe Compatible',
  'Fast Charge PD',
  '20W / 30W / 65W',
  'Anti-Fingerprint',
  'Privacy ការពារភ្នែក',
  'គ្រឿងថ្មី 100%',
  'ប្រអប់ដើមពេញលេញ',
  'គ្មានប្រអប់',
  'ថែមខ្សែសាក',
  'បើកតេស្តរួច',
  'ដាក់តម្លៃពិសេស',
  'ស្តុកមានកំណត់',
];

const APPLIANCE_QUICK_NOTES = [
  'ធានាផ្លូវការ',
  'ធានាហាង 3 ខែ',
  'ធានាហាង 6 ខែ',
  'ធានាហាង 12 ខែ',
  'ភ្លើង 220V ស្តង់ដារ',
  'សន្សំសំចៃភ្លើង',
  'គ្រឿងថ្មី 100%',
  'ប្រអប់ដើមពេញលេញ',
  'គ្មានប្រអប់',
  'ថែមខ្សែភ្លើង',
  'ថែមតេឡេបញ្ជា',
  'ថែមតម្រង / Filter',
  'ថែមសៀវភៅណែនាំ',
  'ថែមក្បាលដោត',
  'បើកតេស្តរួច',
  'បើកប្រអប់ (Open Box)',
  'គ្រឿងតាំង (Display)',
  'ស្នាមតិចនៅគែម',
  'ស្នាមស្រាលលើតួ',
  'ស្នាមកោសតិចតួច',
  'ដាក់តម្លៃពិសេស',
  'ស្តុកមានកំណត់',
];

const PRESET_IMAGES = [
  { label: 'មិនជ្រើសរើស', value: '' },
  { label: 'iPhone 18 Pro Max', value: '/phones/iphone-18-pro-max.png' },
  { label: 'iPhone 17 Pro Max', value: '/phones/iphone-17-pro-max.png' },
  { label: 'Galaxy S25 Ultra', value: '/phones/galaxy-s25-ultra.png' },
];

const NON_PHONE_PRESET_IMAGES = [
  { label: 'មិនជ្រើសរើស', value: '' },
  { label: 'ផ្ទាល់ខ្លួន (URL ឬ path ក្នុង public/)', value: 'custom' },
];

function parseCombinedNotes(raw?: string | null) {
  if (!raw) {
    return {
      supplier: DEFAULT_SUPPLIER,
      purchaseDate: '',
      applianceType: APPLIANCE_SUBCATEGORIES[0],
      accessoryType: ACCESSORY_SUBCATEGORIES[0],
      compatibleModel: 'Universal',
      warranty: WARRANTY_OPTIONS[2],
      notes: '',
    };
  }
  const parts = raw.split(' | ').map((s) => s.trim());
  let supplier = DEFAULT_SUPPLIER;
  let purchaseDate = '';
  let applianceType = APPLIANCE_SUBCATEGORIES[0];
  let accessoryType = ACCESSORY_SUBCATEGORIES[0];
  let compatibleModel = 'Universal';
  let warranty = WARRANTY_OPTIONS[2];
  const extra: string[] = [];

  for (const part of parts) {
    if (part.startsWith('ប្រភព:')) {
      const val = part.replace('ប្រភព:', '').trim();
      if (SUPPLIERS.includes(val)) supplier = val;
    } else if (part.startsWith('កាលបរិច្ឆេទទិញ:')) {
      purchaseDate = part.replace('កាលបរិច្ឆេទទិញ:', '').trim();
    } else if (part.startsWith('ប្រភេទគ្រឿងបន្លាស់:')) {
      accessoryType = part.replace('ប្រភេទគ្រឿងបន្លាស់:', '').trim() || ACCESSORY_SUBCATEGORIES[0];
    } else if (part.startsWith('ម៉ូដែលត្រូវគ្នា:')) {
      compatibleModel = part.replace('ម៉ូដែលត្រូវគ្នា:', '').trim() || 'Universal';
    } else if (part.startsWith('ប្រភេទ:')) {
      applianceType = part.replace('ប្រភេទ:', '').trim() || APPLIANCE_SUBCATEGORIES[0];
    } else if (part.startsWith('ធានា:')) {
      warranty = part.replace('ធានា:', '').trim() || WARRANTY_OPTIONS[2];
    } else if (part) {
      extra.push(part);
    }
  }

  return {
    supplier,
    purchaseDate,
    applianceType,
    accessoryType,
    compatibleModel,
    warranty,
    notes: extra.join(' | '),
  };
}

function normalizeAccessoryStatus(raw?: string | null): AccessoryStatus {
  const val = (raw || 'in_stock').trim().toLowerCase();
  if (val === 'sold') return 'sold';
  if (val === 'reserved' || val === 'pending' || val === 'hold') return 'reserved';
  if (val === 'warranty') return 'warranty';
  return 'in_stock';
}

function generateSkuCode(brand: string, subType: string) {
  const b = (brand || 'HM')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 3)
    .padEnd(3, 'X');
  const t = (subType || 'ACC')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 3)
    .padEnd(3, 'A');
  const rnd = Math.floor(1000 + Math.random() * 9000);
  return `${b}-${t}-${rnd}`;
}

async function getStaffAuthHeaders(): Promise<HeadersInit> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function GroupedCategoryDropdown({
  label,
  value,
  groups,
  onChange,
}: {
  label: string;
  value: string;
  groups: ReadonlyArray<{ group: string; items: readonly string[] }>;
  onChange: (val: string) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <label className="block text-xs font-semibold text-slate-700 mb-1.5">{label}</label>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left text-sm text-slate-800 hover:border-[#d4af37] focus:border-[#d4af37] focus:outline-none transition"
      >
        <span className="truncate">{value}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute left-0 right-0 z-20 mt-1.5 min-w-[290px] max-h-72 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl">
            {groups.map((grp) => (
              <div key={grp.group} className="mb-2 last:mb-0">
                <div className="mb-1 rounded-md border-l-2 border-[#d4af37] bg-amber-50/90 px-2.5 py-1.5 text-[11px] font-bold text-[#0b1322]">
                  {grp.group}
                </div>
                <div className="space-y-0.5">
                  {grp.items.map((item) => {
                    const selected = value === item;
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => {
                          onChange(item);
                          setOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition ${
                          selected
                            ? 'bg-[#0b1322] font-semibold text-[#fceabb]'
                            : 'text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <span className="truncate">{item}</span>
                        {selected && <Check className="h-3.5 w-3.5 shrink-0 text-[#d4af37]" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function StockInContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get('id')?.trim() || '';
  const queryKind = searchParams.get('type')?.trim().toLowerCase();
  const isEditMode = Boolean(editId);

  const initialKind: StockItemKind =
    queryKind === 'appliance'
      ? 'appliance'
      : queryKind === 'accessory'
      ? 'accessory'
      : 'phone';

  const [itemKind, setItemKind] = useState<StockItemKind>(initialKind);
  const isPhone = itemKind === 'phone';
  const isAccessory = itemKind === 'accessory';
  const isAppliance = itemKind === 'appliance';

  const [models, setModels] = useState<PhoneModelOption[]>([]);
  const [selectedModelId, setSelectedModelId] = useState<string>('');
  const [brand, setBrand] = useState(
    initialKind === 'appliance' ? 'HM' : initialKind === 'accessory' ? 'Apple' : 'Apple'
  );
  const [modelName, setModelName] = useState('');
  const [sku, setSku] = useState('');
  const [applianceType, setApplianceType] = useState<string>(APPLIANCE_SUBCATEGORIES[0]);
  const [accessoryType, setAccessoryType] = useState<string>(ACCESSORY_SUBCATEGORIES[0]);
  const [compatibleModel, setCompatibleModel] = useState<string>('Universal');
  const [warranty, setWarranty] = useState(WARRANTY_OPTIONS[2]);
  const [imei, setImei] = useState('');
  const [storage, setStorage] = useState('256GB');
  const [stockQty, setStockQty] = useState('1');
  const [color, setColor] = useState('');
  const [colorHex, setColorHex] = useState('#CBD5E1');
  const [colorGroup, setColorGroup] = useState<ColorGroup>(
    initialKind === 'appliance' ? 'appliance' : 'apple'
  );
  const [condition, setCondition] = useState('ថ្មី (New)');
  const [batteryHealth, setBatteryHealth] = useState('100');
  const [costPrice, setCostPrice] = useState('');
  const [sellPrice, setSellPrice] = useState('');
  const [status, setStatus] = useState('in_stock');
  const [supplier, setSupplier] = useState(DEFAULT_SUPPLIER);
  const [imageUrl, setImageUrl] = useState('');
  const [imageBroken, setImageBroken] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [notes, setNotes] = useState('');
  const [purchaseDate, setPurchaseDate] = useState('');
  const [keepBatchInfo, setKeepBatchInfo] = useState(false);

  const [loadingUnit, setLoadingUnit] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    if (!editId) setPurchaseDate(today);

    async function loadModels() {
      const { data } = await supabase
        .from('models')
        .select('id, brand, name')
        .order('brand', { ascending: true });

      if (data && data.length > 0) {
        setModels(data as PhoneModelOption[]);
      }
    }
    loadModels();
  }, [editId]);

  useEffect(() => {
    if (!editId) return;
    let active = true;

    async function loadUnitForEdit() {
      setLoadingUnit(true);
      setFeedback(null);
      try {
        if (!isPhone) {
          const { data, error } = await supabase
            .from('accessories')
            .select(
              'id, sku, name, brand, category, color, color_hex, cost_price, sell_price, stock_qty, status, image_url, notes'
            )
            .eq('id', editId)
            .single();

          if (error || !data) throw new Error(error?.message || 'រកទិន្នន័យមិនឃើញ');
          if (!active) return;

          const detectedKind: StockItemKind =
            data.category === 'home_appliance' ? 'appliance' : 'accessory';
          setItemKind(detectedKind);

          setBrand(data.brand || (detectedKind === 'appliance' ? 'HM' : 'Apple'));
          setModelName(data.name || '');
          setSku(data.sku || '');
          setStockQty(data.stock_qty != null ? String(data.stock_qty) : '1');
          const loadedColor = data.color && data.color !== '-' ? data.color : '';
          setColor(loadedColor);
          const matched = QUICK_COLORS.find(
            (c) => c.label.toLowerCase() === loadedColor.trim().toLowerCase()
          );
          setColorHex(data.color_hex || matched?.hex || '#CBD5E1');
          setColorGroup(detectedKind === 'appliance' ? 'appliance' : 'apple');
          setCostPrice(data.cost_price != null ? String(data.cost_price) : '');
          setSellPrice(data.sell_price != null ? String(data.sell_price) : '');
          setStatus(normalizeAccessoryStatus(data.status));
          setImageUrl(data.image_url || '');
          setImageBroken(false);

          const parsed = parseCombinedNotes(data.notes);
          setSupplier(parsed.supplier);
          setPurchaseDate(parsed.purchaseDate || new Date().toISOString().slice(0, 10));
          setApplianceType(parsed.applianceType);
          setAccessoryType(parsed.accessoryType);
          setCompatibleModel(parsed.compatibleModel);
          setWarranty(parsed.warranty);
          setNotes(parsed.notes);
          return;
        }

        const { data, error } = await supabase
          .from('phone_units')
          .select(
            'id, model_id, imei, storage, color, color_hex, condition, battery_health, cost_price, sell_price, status, image_url, notes, models(brand, name)'
          )
          .eq('id', editId)
          .single();

        if (error || !data) throw new Error(error?.message || 'រកទិន្នន័យទូរស័ព្ទមិនឃើញ');
        if (!active) return;

        const modelObj = Array.isArray(data.models) ? data.models[0] : data.models;
        setSelectedModelId(data.model_id || '');
        setBrand(modelObj?.brand || 'Apple');
        setModelName(modelObj?.name || '');
        setImei(data.imei || '');
        setStorage(data.storage || '256GB');

        const loadedColor = data.color && data.color !== '-' ? data.color : '';
        setColor(loadedColor);
        const matched = QUICK_COLORS.find(
          (c) => c.label.toLowerCase() === loadedColor.trim().toLowerCase()
        );
        setColorHex(data.color_hex || matched?.hex || '#CBD5E1');

        setCondition(data.condition || 'ថ្មី (New)');
        setBatteryHealth(data.battery_health != null ? String(data.battery_health) : '');
        setCostPrice(data.cost_price != null ? String(data.cost_price) : '');
        setSellPrice(data.sell_price != null ? String(data.sell_price) : '');
        setStatus(data.status || 'in_stock');
        setImageUrl(data.image_url || '');
        setImageBroken(false);

        const parsed = parseCombinedNotes(data.notes);
        setSupplier(parsed.supplier);
        setPurchaseDate(parsed.purchaseDate || new Date().toISOString().slice(0, 10));
        setNotes(parsed.notes);
      } catch (err: unknown) {
        if (!active) return;
        const msg = err instanceof Error ? err.message : 'មិនអាចទាញទិន្នន័យកែប្រែបានទេ';
        setFeedback({ type: 'error', text: msg });
      } finally {
        if (active) setLoadingUnit(false);
      }
    }

    loadUnitForEdit();
    return () => {
      active = false;
    };
  }, [editId, isPhone]);

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 4000);
    return () => clearTimeout(timer);
  }, [feedback]);

  function handleSwitchKind(nextKind: StockItemKind) {
    setItemKind(nextKind);
    setFeedback(null);
    setColor('');
    setColorHex('#CBD5E1');
    if (nextKind === 'appliance') {
      setBrand('HM');
      setImei('');
      setColorGroup('appliance');
      if (!sku) setSku(generateSkuCode('HM', 'APP'));
    } else if (nextKind === 'accessory') {
      setBrand('Apple');
      setImei('');
      setColorGroup('apple');
      if (!sku) setSku(generateSkuCode('Apple', 'ACC'));
    } else {
      setBrand('Apple');
      setSku('');
      setColorGroup('apple');
    }
  }

  function handleSelectPresetModel(modelId: string) {
    setSelectedModelId(modelId);
    const found = models.find((m) => m.id === modelId);
    if (found) {
      setBrand(found.brand);
      setModelName(found.name);
      const b = found.brand.toLowerCase();
      if (b.includes('apple') || b.includes('iphone')) setColorGroup('apple');
      else if (b.includes('samsung') || b.includes('galaxy')) setColorGroup('samsung');
      else setColorGroup('android');
    }
  }

  function handleColorTextChange(val: string) {
    setColor(val);
    const matched = QUICK_COLORS.find((c) => c.label.toLowerCase() === val.trim().toLowerCase());
    if (matched) {
      setColorHex(matched.hex);
    }
  }

  function adjustQty(delta: number) {
    const next = Math.max(1, (Number(stockQty) || 1) + delta);
    setStockQty(String(next));
  }

  function toggleQuickNote(noteText: string) {
    const parts = notes
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.includes(noteText)) {
      setNotes(parts.filter((p) => p !== noteText).join(', '));
    } else {
      setNotes([...parts, noteText].join(', '));
    }
  }

  function handleScannedImei(code: string) {
    setShowScanner(false);
    setImei(code);
    setFeedback({ type: 'success', text: `ស្កេនបាន IMEI: ${code}` });
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingImage(true);
    setImageBroken(false);
    setFeedback(null);

    try {
      const fileExt = file.name.split('.').pop();
      const prefix = itemKind;
      const fileName = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('phones')
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from('phones').getPublicUrl(fileName);
      setImageUrl(data.publicUrl);
      setFeedback({ type: 'success', text: 'Upload រូបភាពបានជោគជ័យ!' });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'មិនអាច Upload រូបភាពបានទេ';
      setFeedback({ type: 'error', text: msg });
    } finally {
      setUploadingImage(false);
    }
  }

  function handleResetForm() {
    if (isEditMode) {
      const target = isAppliance
        ? '/stock/in?type=appliance'
        : isAccessory
        ? '/stock/in?type=accessory'
        : '/stock/in';
      router.replace(target);
    }
    setSelectedModelId('');
    setBrand(isAppliance ? 'HM' : 'Apple');
    setModelName('');
    setSku(
      isAppliance
        ? generateSkuCode('HM', 'APP')
        : isAccessory
        ? generateSkuCode('Apple', 'ACC')
        : ''
    );
    setImei('');
    setStorage('256GB');
    setStockQty('1');
    setColor('');
    setColorHex('#CBD5E1');
    setColorGroup(isAppliance ? 'appliance' : 'apple');
    setCondition('ថ្មី (New)');
    setBatteryHealth('100');
    setCostPrice('');
    setSellPrice('');
    setStatus('in_stock');
    setSupplier(DEFAULT_SUPPLIER);
    setImageUrl('');
    setImageBroken(false);
    setNotes('');
    setFeedback(null);
  }

  const visibleColors = isAppliance
    ? QUICK_COLORS.filter((c) => c.groups.includes('appliance'))
    : colorGroup === 'all'
    ? QUICK_COLORS.filter((c) => POPULAR_COLOR_LABELS.includes(c.label))
    : QUICK_COLORS.filter((c) => c.groups.includes(colorGroup));

  const activePresetImages = isPhone ? PRESET_IMAGES : NON_PHONE_PRESET_IMAGES;
  const activeQuickNotes = isAppliance
    ? APPLIANCE_QUICK_NOTES
    : isAccessory
    ? ACCESSORY_QUICK_NOTES
    : QUICK_NOTES;

  const costNum = Number(costPrice || 0);
  const sellNum = Number(sellPrice || 0);
  const qtyNum = Math.max(1, Number(stockQty || 1));
  const totalCostBatch = costNum * qtyNum;
  const totalSellBatch = sellNum * qtyNum;
  const hasBothPrices = costPrice !== '' && sellPrice !== '';
  const profitEstimate = sellNum - costNum;
  const marginPct = costNum > 0 ? ((profitEstimate / costNum) * 100).toFixed(1) : null;
  const isBelowCost = hasBothPrices && sellNum < costNum;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);

    const cleanBrand = brand.trim();
    const cleanModel = modelName.trim();
    const cleanImei = imei.trim();

    if (!isPhone) {
      if (!cleanModel || !sellPrice) {
        setFeedback({
          type: 'error',
          text: isAppliance
            ? 'សូមបំពេញ ឈ្មោះគ្រឿងបរិក្ខារផ្ទះ និងតម្លៃលក់ឱ្យបានគ្រប់គ្រាន់'
            : 'សូមបំពេញ ឈ្មោះគ្រឿងបន្លាស់ និងតម្លៃលក់ឱ្យបានគ្រប់គ្រាន់',
        });
        return;
      }
    } else if (!cleanBrand || !cleanModel || !cleanImei || !sellPrice) {
      setFeedback({
        type: 'error',
        text: 'សូមបំពេញ ម៉ាក ម៉ូដែល លេខ IMEI និងតម្លៃលក់ឱ្យបានគ្រប់គ្រាន់',
      });
      return;
    }

    setSaving(true);
    try {
      const combinedNotes = [
        isAppliance ? `ប្រភេទ: ${applianceType}` : '',
        isAppliance ? `ធានា: ${warranty}` : '',
        isAccessory ? `ប្រភេទគ្រឿងបន្លាស់: ${accessoryType}` : '',
        isAccessory ? `ម៉ូដែលត្រូវគ្នា: ${compatibleModel.trim() || 'Universal'}` : '',
        supplier ? `ប្រភព: ${supplier}` : '',
        purchaseDate ? `កាលបរិច្ឆេទទិញ: ${purchaseDate}` : '',
        notes.trim(),
      ]
        .filter(Boolean)
        .join(' | ');

      if (!isPhone) {
        const normalizedStatus = normalizeAccessoryStatus(status);
        const defaultBrand = isAppliance ? 'HM' : 'Apple';
        const skuPrefix = isAppliance ? 'APP' : 'ACC';
        const cleanSku = sku.trim() || generateSkuCode(cleanBrand || defaultBrand, skuPrefix);

        const itemPayload = {
          sku: cleanSku,
          name: cleanModel,
          brand: cleanBrand || defaultBrand,
          category: isAppliance ? 'home_appliance' : 'accessory',
          color: color.trim() || null,
          color_hex: colorHex || null,
          cost_price: costNum,
          sell_price: sellNum,
          stock_qty: qtyNum,
          status: normalizedStatus,
          image_url: imageUrl.trim() || null,
          notes: combinedNotes || null,
        };

        if (isEditMode && editId) {
          const { error: updateError } = await supabase
            .from('accessories')
            .update(itemPayload)
            .eq('id', editId);

          if (updateError) throw new Error(updateError.message);

          setFeedback({
            type: 'success',
            text: `បានកែប្រែ «${cleanModel}» រួចរាល់!`,
          });
          return;
        }

        const { error: insertError } = await supabase.from('accessories').insert(itemPayload);
        if (insertError) throw new Error(insertError.message);

        try {
          const authHeaders = await getStaffAuthHeaders();
          await fetch('/api/telegram/notify', {
            method: 'POST',
            headers: authHeaders,
            body: JSON.stringify({
              event: 'stock_in',
              title: `${cleanBrand || defaultBrand} ${cleanModel}`,
              category: isAppliance
                ? `គ្រឿងបរិក្ខារផ្ទះ (${applianceType})`
                : `គ្រឿងបន្លាស់ (${accessoryType} • ${compatibleModel})`,
              color: color.trim() || '-',
              quantity: qtyNum,
              costPrice: costNum,
              sellPrice: sellNum,
              notes: isAppliance
                ? `SKU: ${cleanSku} | ធានា: ${warranty}${combinedNotes ? ` | ${combinedNotes}` : ''}`
                : `SKU: ${cleanSku}${combinedNotes ? ` | ${combinedNotes}` : ''}`,
            }),
          });
        } catch {
          // មិនឱ្យរំខានការរក្សាទុកស្តុកទេ
        }

        setFeedback({
          type: 'success',
          text: `រក្សាទុក «${cleanModel}» (${qtyNum} គ្រឿង • SKU: ${cleanSku}) ចូលស្តុករួចរាល់!`,
        });

        setNotes('');
        if (!keepBatchInfo) {
          setModelName('');
          setSku(generateSkuCode(cleanBrand || defaultBrand, skuPrefix));
          setStockQty('1');
          setColor('');
          setColorHex('#CBD5E1');
          setCostPrice('');
          setSellPrice('');
          setImageUrl('');
          setImageBroken(false);
        } else {
          setSku(generateSkuCode(cleanBrand || defaultBrand, skuPrefix));
          setColor('');
          setColorHex('#CBD5E1');
        }
        return;
      }

      let modelId = selectedModelId;

      if (!modelId) {
        const { data: existingModel } = await supabase
          .from('models')
          .select('id')
          .eq('brand', cleanBrand)
          .eq('name', cleanModel)
          .maybeSingle();

        if (existingModel?.id) {
          modelId = existingModel.id;
        } else {
          const { data: createdModel, error: modelError } = await supabase
            .from('models')
            .insert({ brand: cleanBrand, name: cleanModel })
            .select('id')
            .single();

          if (modelError || !createdModel) {
            throw new Error(modelError?.message || 'មិនអាចបង្កើតម៉ូដែលទូរស័ព្ទបានទេ');
          }
          modelId = createdModel.id;
          setModels((prev) => [
            ...prev,
            { id: createdModel.id, brand: cleanBrand, name: cleanModel },
          ]);
        }
      }

      const payload = {
        model_id: modelId,
        imei: cleanImei,
        storage: storage.trim() || '256GB',
        color: color.trim() || '-',
        color_hex: colorHex || null,
        condition,
        battery_health: batteryHealth ? Number(batteryHealth) : null,
        cost_price: costNum,
        sell_price: sellNum,
        status,
        image_url: imageUrl.trim() || null,
        notes: combinedNotes || null,
      };

      if (isEditMode && editId) {
        const { error: updateError } = await supabase
          .from('phone_units')
          .update(payload)
          .eq('id', editId);

        if (updateError) {
          throw new Error(updateError.message);
        }

        setFeedback({
          type: 'success',
          text: `បានកែប្រែ IMEI ${cleanImei} រួចរាល់!`,
        });
      } else {
        const { error: insertError } = await supabase.from('phone_units').insert(payload);

        if (insertError) {
          throw new Error(insertError.message);
        }

        try {
          const telegramNotes = [
            '',
            `✨ ស្ថានភាព: ${condition}`,
            batteryHealth ? `🔋 ថ្ម: ${batteryHealth}%` : null,
            '━━━━━━━━━━━━━━',
            costNum > 0 ? `💵 តម្លៃដើម: $${costNum.toLocaleString()}` : null,
            `🏷️ តម្លៃលក់: $${sellNum.toLocaleString()}`,
            hasBothPrices
              ? `📈 ចំណេញប៉ាន់ស្មាន: ${profitEstimate >= 0 ? '+' : ''}$${profitEstimate.toLocaleString()}${marginPct ? ` (${marginPct}%)` : ''}`
              : null,
            '━━━━━━━━━━━━━━',
            supplier ? `🚚 ប្រភព: ${supplier}` : null,
            purchaseDate ? `📅 កាលបរិច្ឆេទ: ${purchaseDate}` : null,
            notes.trim() ? `📝 ចំណាំ: ${notes.trim()}` : null,
          ]
            .filter((line) => line !== null)
            .join('\n');

          const authHeaders = await getStaffAuthHeaders();

          await fetch('/api/telegram/notify', {
            method: 'POST',
            headers: authHeaders,
            body: JSON.stringify({
              event: 'stock_in',
              title: `${cleanBrand} ${cleanModel}`,
              imei: cleanImei,
              storage: storage.trim() || '256GB',
              color: color.trim() || '-',
              quantity: 1,
              costPrice: costNum,
              sellPrice: sellNum,
              notes: telegramNotes,
            }),
          });
        } catch {
          // មិនឱ្យរំខានការរក្សាទុកស្តុកទេ
        }

        setFeedback({
          type: 'success',
          text: `រក្សាទុក IMEI ${cleanImei} ចូលស្តុករួចរាល់!`,
        });

        setImei('');
        setNotes('');

        if (!keepBatchInfo) {
          setSelectedModelId('');
          setBrand('Apple');
          setModelName('');
          setColor('');
          setColorHex('#CBD5E1');
          setCostPrice('');
          setSellPrice('');
          setImageUrl('');
          setImageBroken(false);
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'មានបញ្ហាក្នុងការរក្សាទុកស្តុក';
      setFeedback({ type: 'error', text: msg });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-[#0b1322]">
              {isEditMode
                ? isAppliance
                  ? 'កែប្រែគ្រឿងបរិក្ខារផ្ទះ (Edit)'
                  : isAccessory
                  ? 'កែប្រែគ្រឿងបន្លាស់ (Edit)'
                  : 'កែប្រែទូរស័ព្ទក្នុងស្តុក (Edit)'
                : 'ទិញចូលស្តុក (Stock In)'}
            </h1>
            {isEditMode && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 border border-[#d4af37]/60 px-2.5 py-0.5 text-[11px] font-bold text-[#7a5410]">
                <Pencil className="h-3 w-3" />
                Edit Mode
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500">
            {isAppliance
              ? 'បញ្ចូល ឬកែប្រែគ្រឿងបរិក្ខារផ្ទះ (SKU, ចំនួន, ធានា, ពណ៌ និងតម្លៃ) សម្រាប់ ហាង ហ៊ា ម៉ៅ'
              : isAccessory
              ? 'បញ្ចូល ឬកែប្រែគ្រឿងបន្លាស់ (ស្រោម, កញ្ចក់, ឆ្នាំងសាក, កាស, SKU និងម៉ូដែលត្រូវគ្នា)'
              : isEditMode
              ? 'កែប្រែពណ៌ រូបភាព តម្លៃ ឬស្ថានភាពទូរស័ព្ទដែលមានស្រាប់នៅក្នុងកន្លែងតែមួយ'
              : 'បញ្ចូលទូរស័ព្ទថ្មី ប្រភពផ្គត់ផ្គង់ រូបភាព និងលេខ IMEI សម្រាប់ ហាង ហ៊ា ម៉ៅ'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
            <button
              type="button"
              onClick={() => handleSwitchKind('phone')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                isPhone
                  ? 'bg-[#0b1322] text-[#fceabb] shadow-xs'
                  : 'text-slate-600 hover:text-[#0b1322]'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span>ទូរស័ព្ទ</span>
            </button>
            <button
              type="button"
              onClick={() => handleSwitchKind('accessory')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                isAccessory
                  ? 'bg-[#0b1322] text-[#fceabb] shadow-xs'
                  : 'text-slate-600 hover:text-[#0b1322]'
              }`}
            >
              <Headphones className="h-3.5 w-3.5" />
              <span>គ្រឿងបន្លាស់</span>
            </button>
            <button
              type="button"
              onClick={() => handleSwitchKind('appliance')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                isAppliance
                  ? 'bg-[#0b1322] text-[#fceabb] shadow-xs'
                  : 'text-slate-600 hover:text-[#0b1322]'
              }`}
            >
              <Plug className="h-3.5 w-3.5" />
              <span>គ្រឿងបរិក្ខារផ្ទះ</span>
            </button>
          </div>

          {isEditMode && (
            <button
              type="button"
              onClick={handleResetForm}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b1322] border border-[#d4af37]/50 px-3.5 py-2.5 text-xs font-bold text-[#fceabb] hover:bg-slate-800 transition"
            >
              <Plus className="h-4 w-4 text-[#d4af37]" />
              <span>បង្កើតថ្មី</span>
            </button>
          )}
          <Link
            href={isPhone ? '/stock' : '/accessories'}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-xs"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{isPhone ? 'ត្រឡប់ទៅស្តុក' : 'ទៅគ្រឿងបន្លាស់ / ស្តុក'}</span>
          </Link>
        </div>
      </div>

      {/* Feedback */}
      {feedback && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-xs transition ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span className="truncate">{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="rounded-lg p-1 opacity-70 hover:bg-black/5 hover:opacity-100 transition shrink-0"
            aria-label="បិទសារ"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {loadingUnit ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
          កំពុងទាញទិន្នន័យសម្រាប់កែប្រែ...
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
          {/* Left: Main Form */}
          <div className="xl:col-span-2 space-y-5">
            {/* Card 1 */}
            <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2 text-sm font-bold text-[#0b1322]">
                  <Sparkles className="h-4 w-4 text-[#b88b1e]" />
                  <span>
                    {isAppliance
                      ? 'ព័ត៌មានគ្រឿងបរិក្ខារផ្ទះ'
                      : isAccessory
                      ? 'ព័ត៌មានគ្រឿងបន្លាស់'
                      : 'ម៉ូដែល និងលេខ IMEI'}
                  </span>
                </div>

                {isPhone && models.length > 0 && (
                  <select
                    value={selectedModelId}
                    onChange={(e) => handleSelectPresetModel(e.target.value)}
                    className="rounded-xl border border-[#d4af37]/50 bg-amber-50/40 px-3 py-1.5 text-xs font-medium text-[#0b1322] focus:outline-none"
                  >
                    <option value="">ជ្រើសម៉ូដែលដែលមានស្រាប់</option>
                    {models.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.brand} — {m.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    ម៉ាក (Brand) {isPhone ? '*' : ''}
                  </label>
                  <input
                    type="text"
                    value={brand}
                    onChange={(e) => {
                      setSelectedModelId('');
                      setBrand(e.target.value);
                    }}
                    placeholder={
                      isAppliance
                        ? 'HM / Xiaomi / Philips'
                        : isAccessory
                        ? 'Apple / Baseus / Ugreen / Anker'
                        : 'Apple'
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3.5 py-2.5 text-sm focus:bg-white focus:border-[#d4af37] focus:outline-none transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {isAppliance
                      ? 'ឈ្មោះគ្រឿងបរិក្ខារផ្ទះ *'
                      : isAccessory
                      ? 'ឈ្មោះគ្រឿងបន្លាស់ *'
                      : 'ឈ្មោះម៉ូដែល (Model Name) *'}
                  </label>
                  <input
                    type="text"
                    value={modelName}
                    onChange={(e) => {
                      setSelectedModelId('');
                      setModelName(e.target.value);
                    }}
                    placeholder={
                      isAppliance
                        ? 'ឧ. កំសៀវដាំទឹក / កង្ហារបញ្ចុះកម្ដៅ'
                        : isAccessory
                        ? 'ឧ. ស្រោម MagSafe / ឆ្នាំងសាក 30W'
                        : 'ឧ. iPhone 18 Pro Max'
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3.5 py-2.5 text-sm focus:bg-white focus:border-[#d4af37] focus:outline-none transition"
                  />
                </div>
              </div>

              {isAppliance ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <GroupedCategoryDropdown
                    label="ប្រភេទរង (Category)"
                    value={applianceType}
                    groups={APPLIANCE_SUBCATEGORY_GROUPS}
                    onChange={setApplianceType}
                  />

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      កូដ SKU / Barcode
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={sku}
                        onChange={(e) => setSku(e.target.value)}
                        placeholder="HM-APP-1024"
                        className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50/40 px-3 py-2.5 text-xs font-mono focus:bg-white focus:border-[#d4af37] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setSku(generateSkuCode(brand, 'APP'))}
                        title="បង្កើត SKU ស្វ័យប្រវត្តិ"
                        className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-700 hover:bg-amber-50 hover:border-[#d4af37]/60 transition shrink-0"
                      >
                        <Wand2 className="h-4 w-4 text-[#b88b1e]" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      ធានា (Warranty)
                    </label>
                    <select
                      value={warranty}
                      onChange={(e) => setWarranty(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-[#d4af37] focus:outline-none"
                    >
                      {WARRANTY_OPTIONS.map((w) => (
                        <option key={w} value={w}>
                          {w}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ) : isAccessory ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <GroupedCategoryDropdown
                    label="ប្រភេទគ្រឿងបន្លាស់"
                    value={accessoryType}
                    groups={ACCESSORY_SUBCATEGORY_GROUPS}
                    onChange={setAccessoryType}
                  />

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      ម៉ូដែលត្រូវគ្នា (Compatible)
                    </label>
                    <input
                      type="text"
                      value={compatibleModel}
                      onChange={(e) => setCompatibleModel(e.target.value)}
                      placeholder="iPhone 18 Pro Max / Universal"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3 py-2.5 text-xs focus:bg-white focus:border-[#d4af37] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      កូដ SKU / Barcode
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={sku}
                        onChange={(e) => setSku(e.target.value)}
                        placeholder="APP-ACC-1024"
                        className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50/40 px-3 py-2.5 text-xs font-mono focus:bg-white focus:border-[#d4af37] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setSku(generateSkuCode(brand, 'ACC'))}
                        title="បង្កើត SKU ស្វ័យប្រវត្តិ"
                        className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-700 hover:bg-amber-50 hover:border-[#d4af37]/60 transition shrink-0"
                      >
                        <Wand2 className="h-4 w-4 text-[#b88b1e]" />
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    លេខ IMEI *
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={imei}
                      onChange={(e) => setImei(e.target.value)}
                      placeholder="ស្កេន ឬវាយលេខ IMEI 15 ខ្ទង់..."
                      className="flex-1 rounded-xl border border-slate-200 bg-slate-50/40 px-4 py-2.5 text-sm font-mono focus:bg-white focus:border-[#d4af37] focus:outline-none transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowScanner(true)}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0b1322] border border-[#d4af37]/50 px-4 py-2.5 text-xs font-bold text-[#fceabb] hover:bg-slate-800 transition shrink-0"
                    >
                      <ScanBarcode className="h-4 w-4 text-[#d4af37]" />
                      <span>ស្កេនកាមេរ៉ា</span>
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {!isPhone ? (
                  <div className="col-span-2 sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      ចំនួន (Qty) *
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min="1"
                        value={stockQty}
                        onChange={(e) => setStockQty(e.target.value)}
                        className="w-24 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold focus:border-[#d4af37] focus:outline-none"
                      />
                      {[1, 5, 10].map((inc) => (
                        <button
                          key={inc}
                          type="button"
                          onClick={() => adjustQty(inc)}
                          className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-bold text-slate-700 hover:bg-amber-50 hover:border-[#d4af37]/60 transition"
                        >
                          +{inc}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      ទំហំ (Storage)
                    </label>
                    <select
                      value={storage}
                      onChange={(e) => setStorage(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-[#d4af37] focus:outline-none"
                    >
                      <option value="128GB">128GB</option>
                      <option value="256GB">256GB</option>
                      <option value="512GB">512GB</option>
                      <option value="1TB">1TB</option>
                    </select>
                  </div>
                )}

                <div className="col-span-2 sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    ពណ៌ (Color)
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      list="color-suggestions"
                      value={color}
                      onChange={(e) => handleColorTextChange(e.target.value)}
                      placeholder={isAppliance ? 'White, Matte Black' : 'Burgundy, Silver'}
                      className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-[#d4af37] focus:outline-none"
                    />
                    <input
                      type="color"
                      value={colorHex}
                      onChange={(e) => setColorHex(e.target.value)}
                      title="ជ្រើសពណ៌ចំណុចមូល"
                      className="h-10 w-10 shrink-0 cursor-pointer rounded-xl border border-slate-200 bg-white p-0.5"
                    />
                  </div>
                  <datalist id="color-suggestions">
                    {visibleColors.map((c) => (
                      <option key={c.label} value={c.label} />
                    ))}
                  </datalist>
                </div>

                {isPhone && (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        ស្ថានភាព
                      </label>
                      <select
                        value={condition}
                        onChange={(e) => setCondition(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-[#d4af37] focus:outline-none"
                      >
                        <option value="ថ្មី (New)">ថ្មី (New)</option>
                        <option value="មួយទឹក (Used)">មួយទឹក (Used)</option>
                        <option value="បើកប្រអប់ (Open Box)">បើកប្រអប់ (Open Box)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        ថ្ម (%)
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={batteryHealth}
                        onChange={(e) => setBatteryHealth(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-[#d4af37] focus:outline-none"
                      />
                    </div>
                  </>
                )}
              </div>

              {/* Grouped Quick Color Chips */}
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#0b1322]">ជ្រើសពណ៌តាមប្រភេទ</span>
                    {color && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#d4af37]/20 border border-[#d4af37]/60 px-2 py-0.5 text-[10px] font-bold text-[#7a5410]">
                        <span
                          className="h-2.5 w-2.5 rounded-full border border-black/15"
                          style={{ backgroundColor: colorHex }}
                        />
                        {color}
                      </span>
                    )}
                  </div>

                  {!isAppliance ? (
                    <div className="inline-flex flex-wrap rounded-xl bg-slate-200/70 p-0.5">
                      {COLOR_TABS.filter((t) => t.id !== 'appliance').map((tab) => {
                        const active = colorGroup === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setColorGroup(tab.id)}
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                              active
                                ? 'bg-[#0b1322] text-[#fceabb] shadow-xs'
                                : 'text-slate-600 hover:text-[#0b1322]'
                            }`}
                          >
                            {tab.label}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <span className="rounded-lg bg-slate-200/70 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                      ពណ៌គ្រឿងផ្ទះ
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5 max-h-36 overflow-y-auto pr-0.5">
                  {visibleColors.map((c) => {
                    const active = color.toLowerCase() === c.label.toLowerCase();
                    return (
                      <button
                        key={`${c.groups[0]}-${c.label}`}
                        type="button"
                        onClick={() => {
                          setColor(c.label);
                          setColorHex(c.hex);
                        }}
                        className={`flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left text-[11px] font-medium transition ${
                          active
                            ? 'border-[#d4af37] bg-[#0b1322] text-[#fceabb] shadow-xs'
                            : 'border-slate-200/90 bg-white text-slate-700 hover:border-[#d4af37]/60 hover:bg-amber-50/40'
                        }`}
                      >
                        <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${c.dot}`} />
                        <span className="truncate">{c.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Card 2: Pricing & Sourcing */}
            <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-sm space-y-4">
              <h2 className="text-sm font-bold text-[#0b1322] border-b border-slate-100 pb-3">
                តម្លៃ ប្រភពផ្គត់ផ្គង់ និងកំណត់ចំណាំ
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    តម្លៃដើម / ទិញចូល ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={costPrice}
                    onChange={(e) => setCostPrice(e.target.value)}
                    placeholder="ឧ. 1400"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-[#d4af37] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    តម្លៃលក់ ($) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={sellPrice}
                    onChange={(e) => setSellPrice(e.target.value)}
                    placeholder="ឧ. 1550"
                    className="w-full rounded-xl border border-[#d4af37]/60 bg-amber-50/20 px-3.5 py-2.5 text-sm font-semibold focus:border-[#d4af37] focus:outline-none"
                  />
                </div>
              </div>

              {isBelowCost && (
                <div className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                  <span>
                    តម្លៃលក់ (${sellNum}) ទាបជាងតម្លៃដើម (${costNum}) — សូមពិនិត្យមុនរក្សាទុក។
                  </span>
                </div>
              )}

              <div
                className={`grid grid-cols-1 ${isEditMode ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} gap-3.5`}
              >
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1.5">
                    <Truck className="h-3.5 w-3.5 text-[#b88b1e]" />
                    <span>ប្រភពទិញចូល / អ្នកផ្គត់ផ្គង់</span>
                  </label>
                  <select
                    value={supplier}
                    onChange={(e) => setSupplier(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-[#d4af37] focus:outline-none"
                  >
                    {SUPPLIERS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    កាលបរិច្ឆេទទិញចូល
                  </label>
                  <input
                    type="date"
                    value={purchaseDate}
                    onChange={(e) => setPurchaseDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-[#d4af37] focus:outline-none"
                  />
                </div>

                {isEditMode && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      ស្ថានភាពស្តុក
                    </label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-[#d4af37] focus:outline-none"
                    >
                      <option value="in_stock">ក្នុងស្តុក (In Stock)</option>
                      <option value="sold">លក់ហើយ (Sold)</option>
                      <option value="reserved">កក់ទុក (Reserved)</option>
                      {!isPhone && <option value="warranty">ធានា (Warranty)</option>}
                    </select>
                  </div>
                )}
              </div>

              {/* Clean Upload Image Card */}
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 space-y-3">
                <label className="flex items-center justify-between text-xs font-bold text-[#0b1322]">
                  <span className="flex items-center gap-1.5">
                    <ImageIcon className="h-4 w-4 text-[#b88b1e]" />
                    <span>រូបភាពម៉ូដែល (សម្រាប់បង្ហាញលើកាត Stock & POS)</span>
                  </span>
                  <span className="text-[10px] font-medium text-slate-400">
                    Upload ជ្រើសគំរូ ឬដាក់ URL
                  </span>
                </label>

                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3.5">
                  <label className="relative h-24 w-24 rounded-xl border-2 border-dashed border-slate-300 bg-white flex flex-col items-center justify-center overflow-hidden shrink-0 cursor-pointer hover:border-[#d4af37] transition group">
                    {imageUrl.trim() && !imageBroken ? (
                      <img
                        src={imageUrl.trim()}
                        alt={modelName || 'Preview'}
                        className="h-full w-full object-contain p-1.5"
                        onError={() => setImageBroken(true)}
                      />
                    ) : (
                      <>
                        <Upload className="h-5 w-5 text-slate-300 group-hover:text-[#b88b1e] transition" />
                        <span className="text-[10px] text-slate-400 mt-1">ចុចដាក់រូប</span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      disabled={uploadingImage}
                      className="hidden"
                    />
                  </label>

                  <div className="flex-1 w-full min-w-0 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0b1322] border border-[#d4af37]/50 px-3.5 py-2 text-xs font-semibold text-[#fceabb] hover:bg-slate-800 cursor-pointer transition shadow-xs">
                        <Upload className="h-3.5 w-3.5 text-[#d4af37]" />
                        <span>{uploadingImage ? 'កំពុង Upload...' : 'ជ្រើសរូបភាពពីម៉ាស៊ីន'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageUpload}
                          disabled={uploadingImage}
                          className="hidden"
                        />
                      </label>

                      {imageUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            setImageUrl('');
                            setImageBroken(false);
                          }}
                          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-red-500 hover:bg-red-50 transition"
                        >
                          លុបរូប
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <select
                        value={
                          activePresetImages.some((p) => p.value === imageUrl)
                            ? imageUrl
                            : 'custom'
                        }
                        onChange={(e) => {
                          if (e.target.value !== 'custom') {
                            setImageUrl(e.target.value);
                            setImageBroken(false);
                          }
                        }}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-[#d4af37] focus:outline-none"
                      >
                        {activePresetImages.map((img) => (
                          <option key={img.label} value={img.value}>
                            {img.label}
                          </option>
                        ))}
                        {isPhone && (
                          <option value="custom">ផ្ទាល់ខ្លួន (URL ឬ path ក្នុង public/)</option>
                        )}
                      </select>
                      <input
                        type="text"
                        value={imageUrl}
                        onChange={(e) => {
                          setImageUrl(e.target.value);
                          setImageBroken(false);
                        }}
                        placeholder={
                          isAppliance
                            ? '/appliances/fan.png ឬ URL'
                            : isAccessory
                            ? '/accessories/case.png ឬ URL'
                            : '/phones/iphone-18-pro-max.png ឬ URL'
                        }
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 placeholder:text-slate-400 focus:border-[#d4af37] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <FileText className="h-3.5 w-3.5 text-[#b88b1e]" />
                  <span>កំណត់ចំណាំ / លក្ខខណ្ឌគ្រឿង</span>
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="ឧ. គ្រឿងស្អាត ឬកំណត់បញ្ហាបន្ថែម..."
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-[#d4af37] focus:outline-none"
                />
                <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto pr-0.5">
                  {activeQuickNotes.map((item) => {
                    const active = notes
                      .split(',')
                      .map((s) => s.trim())
                      .includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleQuickNote(item)}
                        className={`rounded-full border px-3 py-1 text-[11px] font-medium transition ${
                          active
                            ? 'border-[#d4af37] bg-[#d4af37]/20 text-[#7a5410]'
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
          </div>

          {/* Right: Preview Card & Actions */}
          <aside className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm space-y-4 xl:sticky xl:top-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
                មើលជាមុន (Preview)
              </span>
              <span className="rounded-full bg-[#0b1322] px-2.5 py-0.5 text-[10px] font-semibold text-[#fceabb]">
                {isAppliance
                  ? `${applianceType} • ${warranty}`
                  : isAccessory
                  ? `${accessoryType} • ${compatibleModel || 'Universal'}`
                  : condition}
              </span>
            </div>

            <div className="flex items-center gap-3.5 rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5">
              <div className="h-20 w-16 rounded-xl border border-slate-200 bg-white flex items-center justify-center overflow-hidden shrink-0">
                {imageUrl.trim() && !imageBroken ? (
                  <img
                    src={imageUrl.trim()}
                    alt={modelName || 'Preview'}
                    className="h-full w-full object-contain p-1"
                    onError={() => setImageBroken(true)}
                  />
                ) : isAppliance ? (
                  <Plug className="h-7 w-7 text-slate-300" />
                ) : isAccessory ? (
                  <Headphones className="h-7 w-7 text-slate-300" />
                ) : (
                  <Smartphone className="h-7 w-7 text-slate-300" />
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-sm font-bold text-[#0b1322] truncate">
                  {brand || 'Brand'}{' '}
                  {modelName ||
                    (isAppliance ? 'ឈ្មោះគ្រឿង' : isAccessory ? 'ឈ្មោះគ្រឿងបន្លាស់' : 'Model Name')}
                </p>
                <p className="flex items-center gap-1.5 text-xs text-slate-500 flex-wrap">
                  <span>{!isPhone ? `${qtyNum} គ្រឿង` : storage}</span>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1">
                    <span
                      className="h-2.5 w-2.5 rounded-full border border-black/15"
                      style={{ backgroundColor: colorHex }}
                    />
                    {color || '-'}
                  </span>
                  {isPhone && (
                    <>
                      <span>•</span>
                      <span>ថ្ម {batteryHealth || 0}%</span>
                    </>
                  )}
                </p>
                <p className="text-[11px] font-mono text-slate-400 truncate">
                  {!isPhone ? `SKU: ${sku || 'Auto'}` : `IMEI: ${imei || '—'}`}
                </p>
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-slate-100 p-3.5 text-xs">
              <div className="flex justify-between text-slate-500">
                <span>តម្លៃទិញចូល (១ គ្រឿង):</span>
                <span className="font-semibold text-slate-800">${costNum.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>តម្លៃលក់ (១ គ្រឿង):</span>
                <span className="font-bold text-emerald-600">${sellNum.toLocaleString()}</span>
              </div>
              {!isPhone && qtyNum > 1 && (
                <>
                  <div className="flex justify-between border-t border-slate-100 pt-2 text-slate-600">
                    <span>តម្លៃដើមសរុប ({qtyNum}):</span>
                    <span className="font-semibold text-[#0b1322]">
                      ${totalCostBatch.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>តម្លៃលក់សរុប ({qtyNum}):</span>
                    <span className="font-bold text-emerald-700">
                      ${totalSellBatch.toLocaleString()}
                    </span>
                  </div>
                </>
              )}
              {hasBothPrices && (
                <div className="flex justify-between border-t border-slate-100 pt-2 font-semibold">
                  <span className="text-slate-600">ប្រាក់ចំណេញប៉ាន់ស្មាន:</span>
                  <span className={profitEstimate >= 0 ? 'text-[#b88b1e]' : 'text-red-600'}>
                    {profitEstimate >= 0 ? '+' : ''}${profitEstimate.toLocaleString()}
                    {marginPct ? ` (${marginPct}%)` : ''}
                  </span>
                </div>
              )}
            </div>

            {!isEditMode && (
              <label className="flex items-start gap-2 text-xs font-medium text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={keepBatchInfo}
                  onChange={(e) => setKeepBatchInfo(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-[#0b1322] focus:ring-[#d4af37]"
                />
                <span className="flex items-center gap-1">
                  <Repeat className="h-3.5 w-3.5 text-[#b88b1e] shrink-0" />
                  រក្សាម៉ូដែល និងតម្លៃទុកសម្រាប់បន្ទាប់
                </span>
              </label>
            )}

            <div className="space-y-2 pt-1">
              <button
                type="submit"
                disabled={saving || uploadingImage}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0b1322] border border-[#d4af37]/50 py-3 text-sm font-bold text-[#fceabb] hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 transition shadow-sm"
              >
                <Save className="h-4 w-4 text-[#d4af37]" />
                <span>
                  {saving
                    ? 'កំពុងរក្សាទុក...'
                    : isEditMode
                    ? 'រក្សាទុកការកែប្រែ'
                    : 'រក្សាទុកចូលស្តុក'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleResetForm}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{isEditMode ? 'ចាកចេញពី Edit' : 'សម្អាតទម្រង់'}</span>
              </button>
            </div>
          </aside>
        </form>
      )}

      {showScanner && (
        <ImeiScannerModal onScan={handleScannedImei} onClose={() => setShowScanner(false)} />
      )}
    </div>
  );
}

export default function StockInPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
          កំពុងផ្ទុកទំព័រទិញចូលស្តុក...
        </div>
      }
    >
      <StockInContent />
    </Suspense>
  );
}