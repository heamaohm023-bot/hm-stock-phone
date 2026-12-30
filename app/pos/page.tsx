'use client';

import { useEffect, useState, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import {
  Search,
  ShoppingCart,
  Smartphone,
  Headphones,
  Plug,
  Wrench,
  Plus,
  Minus,
  CheckCircle2,
  Banknote,
  QrCode,
  CreditCard,
  User,
  Phone,
  ShieldCheck,
  Gift,
  UserCheck,
  X,
  Building2,
  RefreshCw,
  ScanBarcode,
  Printer,
  Pencil,
  Send,
  Copy,
  Check,
} from 'lucide-react';
import ImeiScannerModal from '@/components/ImeiScannerModal';

interface PhoneUnit {
  id: string;
  imei: string;
  storage: string;
  color: string;
  condition?: string;
  battery_health?: number | null;
  sell_price: number;
  status: string;
  image_url?: string | null;
  models: { brand: string; name: string; image_url?: string | null } | null;
}

interface AccessoryUnit {
  id: string;
  name: string;
  category: string;
  brand?: string | null;
  color?: string | null;
  sell_price: number;
  quantity: number;
  image_url?: string | null;
}

interface RepairTicketOption {
  id: string;
  ticket_no: string;
  customer_name: string;
  customer_phone: string;
  device_type: 'phone' | 'accessory' | 'appliance';
  brand?: string | null;
  model_name: string;
  issue_summary: string;
  status: string;
  total_price: number;
  deposit_amount: number;
}

type ItemCategory = 'phone' | 'accessory' | 'appliance' | 'repair';

interface CartItem {
  key: string;
  item_type: 'phone' | 'accessory' | 'repair';
  category_badge: ItemCategory;
  id: string;
  phone_unit_id?: string;
  accessory_id?: string;
  repair_ticket_id?: string;
  title: string;
  subtitle: string;
  imei?: string;
  image_url?: string | null;
  qty: number;
  maxQty: number;
  sell_price: number;
  // សម្រាប់តែជួសជុល
  repair_total?: number;
  repair_deposit?: number;
}

interface InvoiceData {
  invoiceNo: string;
  dateStr: string;
  customerName: string;
  customerPhone: string;
  salesperson: string;
  warrantyMonths: string;
  freebiesNote: string;
  items: CartItem[];
  subtotal: number;
  discount: number;
  totalAmount: number;
  totalKHR: number;
  paymentMethod: PaymentMethod;
  paymentLabel: string;
  receivedAmount: number;
  changeAmount: number;
}

type PaymentMethod = 'cash' | 'aba' | 'installment' | 'other';
type CatalogTab = 'phones' | 'accessories' | 'appliances' | 'repairs';

const SALESPERSONS = ['ហ៊ា ម៉ៅ (ម្ចាស់ហាង)', 'បុគ្គលិក A', 'បុគ្គលិក B'];

const INSTALLMENT_COMPANIES = [
  'Aeon Specialized Bank',
  'Active People (APF)',
  'First Finance',
  'Wing Bank',
  'បង់រំលស់ជាមួយហាងផ្ទាល់',
];

const QUICK_FREEBIES = ['ស្រោម', 'កញ្ចក់ការពារ', 'ខ្សែសាក', 'ក្បាលសាក'];

const BANK_QR_LIST = [
  { id: 'aba', label: 'ABA Bank', file: '/aba-qr.jpg' },
  { id: 'acleda', label: 'ACLEDA', file: '/acleda-qr.jpg' },
  { id: 'wing', label: 'Wing Bank', file: '/wing-qr.jpg' },
];

const REPAIR_STATUS_LABEL: Record<string, string> = {
  received: 'ទទួលថ្មី',
  checking: 'កំពុងត្រួតពិនិត្យ',
  waiting_parts: 'រង់ចាំគ្រឿង',
  repairing: 'កំពុងជួសជុល',
  ready: 'ជួសជុលរួចរាល់',
};

const BADGE_STYLE: Record<ItemCategory, { label: string; className: string }> = {
  phone: {
    label: 'ទូរស័ព្ទ',
    className: 'bg-slate-900 text-[#fceabb]',
  },
  accessory: {
    label: 'គ្រឿងបន្លាស់',
    className: 'bg-blue-50 text-blue-700 border border-blue-200',
  },
  appliance: {
    label: 'បរិក្ខារផ្ទះ',
    className: 'bg-purple-50 text-purple-700 border border-purple-200',
  },
  repair: {
    label: 'ជួសជុល',
    className: 'bg-amber-50 text-amber-800 border border-amber-300',
  },
};

function getPhonePreviewSrc(phone: PhoneUnit): string {
  return (phone.image_url || phone.models?.image_url || '').trim();
}

function isApplianceItem(acc: AccessoryUnit): boolean {
  const cat = (acc.category || '').toLowerCase();
  return (
    cat.includes('គ្រឿងបរិក្ខារផ្ទះ') ||
    cat.includes('បរិក្ខារផ្ទះ') ||
    cat.includes('home_appliance') ||
    cat.includes('appliance') ||
    cat.includes('home')
  );
}

async function getStaffAuthHeaders(): Promise<HeadersInit> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export default function PosPage() {
  const [activeTab, setActiveTab] = useState<CatalogTab>('phones');
  const [phones, setPhones] = useState<PhoneUnit[]>([]);
  const [accessories, setAccessories] = useState<AccessoryUnit[]>([]);
  const [repairs, setRepairs] = useState<RepairTicketOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [mobileTab, setMobileTab] = useState<'stock' | 'cart'>('stock');

  // ព័ត៌មានអតិថិជន និងការទូទាត់
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [salesperson, setSalesperson] = useState(SALESPERSONS[0]);
  const [freebiesNote, setFreebiesNote] = useState('');
  const [discount, setDiscount] = useState<string>('0');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [receivedAmount, setReceivedAmount] = useState<string>('');
  const [warrantyMonths, setWarrantyMonths] = useState<string>('3');

  // ព័ត៌មានបន្ថែមពេលចុច "បង់រំលស់"
  const [installmentCompany, setInstallmentCompany] = useState(INSTALLMENT_COMPANIES[0]);
  const [downPayment, setDownPayment] = useState<string>('0');
  const [installmentMonths, setInstallmentMonths] = useState<string>('12');

  // កែតម្លៃក្នុងកន្ត្រក
  const [editingCartKey, setEditingCartKey] = useState<string | null>(null);
  const [editingPrice, setEditingPrice] = useState<string>('');

  // ផ្ទាំង Popup មើល QR ធនាគារ, កាមេរ៉ាស្កេន IMEI និងផ្ទាំងវិក្កយបត្រ
  const [showQrModal, setShowQrModal] = useState(false);
  const [selectedBank, setSelectedBank] = useState(BANK_QR_LIST[0]);
  const [showScanner, setShowScanner] = useState(false);
  const [invoiceData, setInvoiceData] = useState<InvoiceData | null>(null);
  const [copiedInvoice, setCopiedInvoice] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [sendingReport, setSendingReport] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  async function handleCopyInvoice() {
    if (!invoiceData) return;
    const productItems = invoiceData.items.filter((i) => i.item_type !== 'repair');
    const repairItems = invoiceData.items.filter((i) => i.item_type === 'repair');

    const lines = [
      `🧾 វិក្កយបត្រ ហាង ហ៊ា ម៉ៅ (HM Phone Shop)`,
      `លេខវិក្កយបត្រ: ${invoiceData.invoiceNo}`,
      `កាលបរិច្ឆេទ: ${invoiceData.dateStr}`,
      `អតិថិជន: ${invoiceData.customerName}${invoiceData.customerPhone ? ` (${invoiceData.customerPhone})` : ''}`,
      productItems.some((i) => i.item_type === 'phone')
        ? `ធានាទូរស័ព្ទ: ${invoiceData.warrantyMonths === '0' ? 'គ្មានធានា' : `${invoiceData.warrantyMonths} ខែ`}`
        : null,
      productItems.length > 0 ? `━━━━━━━━━━━━━━\n🛍️ ទំនិញដែលបានទិញ:` : null,
      ...productItems.map(
        (item) =>
          `• [${BADGE_STYLE[item.category_badge].label}] ${item.title}${
            item.item_type === 'accessory' ? ` x${item.qty}` : ''
          } — $${Number(item.sell_price * item.qty).toLocaleString()}${
            item.imei ? ` (IMEI: ${item.imei})` : ''
          }`
      ),
      repairItems.length > 0 ? `━━━━━━━━━━━━━━\n🔧 សេវាកម្មជួសជុល:` : null,
      ...repairItems.map(
        (item) =>
          `• [${BADGE_STYLE.repair.label}] ${item.title} (${item.subtitle}) — នៅសល់ $${Number(
            item.sell_price
          ).toLocaleString()}${
            typeof item.repair_total === 'number'
              ? ` (តម្លៃដើម $${item.repair_total.toLocaleString()}, កក់ $${Number(
                  item.repair_deposit || 0
                ).toLocaleString()})`
              : ''
          }`
      ),
      invoiceData.freebiesNote ? `🎁 កាដូថែម: ${invoiceData.freebiesNote}` : null,
      `━━━━━━━━━━━━━━`,
      invoiceData.discount > 0 ? `បញ្ចុះតម្លៃ: -$${invoiceData.discount.toLocaleString()}` : null,
      `💰 សរុបត្រូវបង់: $${invoiceData.totalAmount.toLocaleString()} (≈ ${invoiceData.totalKHR.toLocaleString()} ៛)`,
      `ទូទាត់តាម: ${invoiceData.paymentLabel}`,
      `សូមអរគុណដែលបានគាំទ្រ ហាង ហ៊ា ម៉ៅ 🙏`,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await navigator.clipboard.writeText(lines);
      setCopiedInvoice(true);
      setTimeout(() => setCopiedInvoice(false), 2000);
    } catch {
      // Ignore clipboard error
    }
  }

  async function handleSendDailyReport() {
    setSendingReport(true);
    setMessage(null);
    try {
      const headers = await getStaffAuthHeaders();
      const res = await fetch('/api/telegram/daily-report', { headers });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json?.error || 'មិនអាចផ្ញើរបាយការណ៍បានទេ');
      }
      setMessage({
        type: 'success',
        text: `ផ្ញើ Daily Report (${json.date}) ចូល Telegram រួចរាល់! សរុប $${Number(json.summary?.totalRevenue || 0).toLocaleString()}`,
      });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'មានបញ្ហាក្នុងការផ្ញើ Daily Report';
      setMessage({ type: 'error', text: errMsg });
    } finally {
      setSendingReport(false);
    }
  }

  async function loadPosCatalog() {
    setLoading(true);
    try {
      const authHeaders = await getStaffAuthHeaders();
      const [posRes, accRes, repRes] = await Promise.all([
        fetch('/api/pos', { headers: authHeaders, cache: 'no-store' }),
        supabase
          .from('accessories')
          .select('id, name, category, brand, color, sell_price, stock_qty, status, image_url')
          .eq('status', 'in_stock')
          .gt('stock_qty', 0)
          .order('created_at', { ascending: false }),
        supabase
          .from('repair_tickets')
          .select(
            'id, ticket_no, customer_name, customer_phone, device_type, brand, model_name, issue_summary, status, total_price, deposit_amount'
          )
          .not('status', 'in', '("picked_up","cancelled")')
          .order('created_at', { ascending: false }),
      ]);

      const json = await posRes.json();
      if (posRes.ok && json.data) {
        setPhones(json.data as PhoneUnit[]);
      } else {
        setMessage({
          type: 'error',
          text: json?.error || 'មិនអាចទាញទិន្នន័យស្តុកបានទេ',
        });
      }

      if (accRes.data) {
        const mappedAcc: AccessoryUnit[] = accRes.data.map((item) => ({
          id: item.id,
          name: item.name,
          category: item.category || 'accessory',
          brand: item.brand,
          color: item.color,
          sell_price: Number(item.sell_price || 0),
          quantity: Number(item.stock_qty || 0),
          image_url: item.image_url,
        }));
        setAccessories(mappedAcc);
      } else if (posRes.ok && json.accessories) {
        setAccessories(json.accessories as AccessoryUnit[]);
      }

      if (repRes.data) {
        setRepairs(repRes.data as RepairTicketOption[]);
      }
    } catch {
      setMessage({
        type: 'error',
        text: 'មិនអាចទាញទិន្នន័យស្តុកបានទេ សូមសាកម្ដងទៀត',
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPosCatalog();
  }, []);

  const accessoryOnly = useMemo(
    () => accessories.filter((a) => !isApplianceItem(a)),
    [accessories]
  );

  const applianceOnly = useMemo(
    () => accessories.filter((a) => isApplianceItem(a)),
    [accessories]
  );

  const filteredPhones = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return phones;
    return phones.filter((p) => {
      const modelName = p.models ? `${p.models.brand} ${p.models.name}`.toLowerCase() : '';
      return (
        p.imei.toLowerCase().includes(q) ||
        modelName.includes(q) ||
        (p.color || '').toLowerCase().includes(q) ||
        (p.storage || '').toLowerCase().includes(q)
      );
    });
  }, [phones, searchQuery]);

  const filteredAccessories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return accessoryOnly;
    return accessoryOnly.filter((a) => {
      return (
        a.name.toLowerCase().includes(q) ||
        (a.category || '').toLowerCase().includes(q) ||
        (a.brand || '').toLowerCase().includes(q) ||
        (a.color || '').toLowerCase().includes(q)
      );
    });
  }, [accessoryOnly, searchQuery]);

  const filteredAppliances = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return applianceOnly;
    return applianceOnly.filter((a) => {
      return (
        a.name.toLowerCase().includes(q) ||
        (a.category || '').toLowerCase().includes(q) ||
        (a.brand || '').toLowerCase().includes(q) ||
        (a.color || '').toLowerCase().includes(q)
      );
    });
  }, [applianceOnly, searchQuery]);

  const filteredRepairs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return repairs;
    return repairs.filter((r) => {
      const title = `${r.ticket_no} ${r.customer_name} ${r.customer_phone} ${r.brand || ''} ${r.model_name} ${r.issue_summary}`.toLowerCase();
      return title.includes(q);
    });
  }, [repairs, searchQuery]);

  const activeCatalogList =
    activeTab === 'accessories' ? filteredAccessories : filteredAppliances;

  const currentCount =
    activeTab === 'phones'
      ? filteredPhones.length
      : activeTab === 'accessories'
      ? filteredAccessories.length
      : activeTab === 'appliances'
      ? filteredAppliances.length
      : filteredRepairs.length;

  function addPhoneToCart(phone: PhoneUnit) {
    setMessage(null);
    const key = `phone-${phone.id}`;
    if (cart.some((item) => item.key === key)) {
      setMessage({ type: 'error', text: `IMEI ${phone.imei} មាននៅក្នុងកន្ត្រករួចហើយ!` });
      return;
    }
    const title = phone.models ? `${phone.models.brand} ${phone.models.name}` : 'ទូរស័ព្ទ';
    setCart((prev) => [
      ...prev,
      {
        key,
        item_type: 'phone',
        category_badge: 'phone',
        id: phone.id,
        phone_unit_id: phone.id,
        title,
        subtitle: `${phone.storage} • ${phone.color || '-'}`,
        imei: phone.imei,
        image_url: getPhonePreviewSrc(phone) || null,
        qty: 1,
        maxQty: 1,
        sell_price: Number(phone.sell_price || 0),
      },
    ]);
    setMessage({ type: 'success', text: `បានដាក់ ${title} ចូលកន្ត្រក` });
  }

  function addAccessoryToCart(acc: AccessoryUnit) {
    setMessage(null);
    const key = `acc-${acc.id}`;
    const existing = cart.find((item) => item.key === key);
    if (existing) {
      if (existing.qty >= acc.quantity) {
        setMessage({ type: 'error', text: `ស្តុក ${acc.name} មានត្រឹម ${acc.quantity} ដុំ` });
        return;
      }
      setCart((prev) =>
        prev.map((item) => (item.key === key ? { ...item, qty: item.qty + 1 } : item))
      );
      setMessage({ type: 'success', text: `បន្ថែមចំនួន ${acc.name} ក្នុងកន្ត្រក` });
      return;
    }
    setCart((prev) => [
      ...prev,
      {
        key,
        item_type: 'accessory',
        category_badge: isApplianceItem(acc) ? 'appliance' : 'accessory',
        id: acc.id,
        accessory_id: acc.id,
        title: acc.name,
        subtitle: `${acc.category}${acc.color ? ` • ${acc.color}` : ''}`,
        image_url: acc.image_url || null,
        qty: 1,
        maxQty: Math.max(1, Number(acc.quantity || 1)),
        sell_price: Number(acc.sell_price || 0),
      },
    ]);
    setMessage({ type: 'success', text: `បានដាក់ ${acc.name} ចូលកន្ត្រក` });
  }

  function addRepairToCart(rep: RepairTicketOption) {
    setMessage(null);
    const key = `repair-${rep.id}`;
    if (cart.some((item) => item.key === key)) {
      setMessage({ type: 'error', text: `សំបុត្រ ${rep.ticket_no} មាននៅក្នុងកន្ត្រករួចហើយ!` });
      return;
    }
    const total = Number(rep.total_price || 0);
    const deposit = Number(rep.deposit_amount || 0);
    const balanceDue = Math.max(0, total - deposit);
    const deviceLabel = `${rep.brand ? `${rep.brand} ` : ''}${rep.model_name}`.trim();
    setCart((prev) => [
      ...prev,
      {
        key,
        item_type: 'repair',
        category_badge: 'repair',
        id: rep.id,
        repair_ticket_id: rep.id,
        title: deviceLabel,
        subtitle: `${rep.ticket_no} • ${rep.issue_summary}`,
        qty: 1,
        maxQty: 1,
        sell_price: balanceDue,
        repair_total: total,
        repair_deposit: deposit,
      },
    ]);
    if (!customerName.trim() && rep.customer_name) setCustomerName(rep.customer_name);
    if (!customerPhone.trim() && rep.customer_phone) setCustomerPhone(rep.customer_phone);
    setMessage({ type: 'success', text: `បានដាក់សំបុត្រ ${rep.ticket_no} ចូលកន្ត្រក` });
  }

  function updateCartQty(key: string, delta: number) {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.key !== key || item.item_type !== 'accessory') return item;
          const nextQty = item.qty + delta;
          if (nextQty <= 0) return null;
          if (nextQty > item.maxQty) {
            setMessage({ type: 'error', text: `ស្តុក ${item.title} មានត្រឹម ${item.maxQty} ដុំ` });
            return item;
          }
          return { ...item, qty: nextQty };
        })
        .filter(Boolean) as CartItem[]
    );
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;

    if (activeTab === 'phones') {
      const exact = phones.find((p) => p.imei === q);
      if (exact) {
        addPhoneToCart(exact);
        setSearchQuery('');
      } else if (filteredPhones.length === 1) {
        addPhoneToCart(filteredPhones[0]);
        setSearchQuery('');
      } else {
        setMessage({ type: 'error', text: 'រកមិនឃើញទូរស័ព្ទដែលមាន IMEI នេះនៅក្នុងស្តុកទេ' });
      }
    } else if (activeTab === 'repairs') {
      if (filteredRepairs.length === 1) {
        addRepairToCart(filteredRepairs[0]);
        setSearchQuery('');
      }
    } else if (activeCatalogList.length === 1) {
      addAccessoryToCart(activeCatalogList[0]);
      setSearchQuery('');
    }
  }

  function handleCameraScan(code: string) {
    setShowScanner(false);
    setActiveTab('phones');
    setSearchQuery(code);
    const exact = phones.find((p) => p.imei === code);
    if (exact) {
      addPhoneToCart(exact);
      setSearchQuery('');
    } else {
      setMessage({
        type: 'error',
        text: `ស្កេនបាន IMEI: ${code} — ប៉ុន្តែរកមិនឃើញនៅក្នុងស្តុកទេ`,
      });
    }
  }

  function removeFromCart(key: string) {
    setCart((prev) => prev.filter((item) => item.key !== key));
    if (editingCartKey === key) setEditingCartKey(null);
  }

  function saveEditedPrice(key: string) {
    const newPrice = Math.max(0, Number(editingPrice || 0));
    setCart((prev) =>
      prev.map((item) => (item.key === key ? { ...item, sell_price: newPrice } : item))
    );
    setEditingCartKey(null);
  }

  function toggleFreebie(item: string) {
    const parts = freebiesNote
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.includes(item)) {
      setFreebiesNote(parts.filter((p) => p !== item).join(', '));
    } else {
      setFreebiesNote([...parts, item].join(', '));
    }
  }

  const subtotal = cart.reduce(
    (sum, item) => sum + Number(item.sell_price || 0) * item.qty,
    0
  );
  const discountNum = Math.max(0, Number(discount || 0));
  const totalAmount = Math.max(0, subtotal - discountNum);
  const totalKHR = Math.round(totalAmount * 4100);
  const receivedNum = Number(receivedAmount || 0);
  const changeAmount = receivedNum > totalAmount ? receivedNum - totalAmount : 0;

  const downPaymentNum = Math.max(0, Number(downPayment || 0));
  const remainingInstallment = Math.max(0, totalAmount - downPaymentNum);
  const totalCartUnits = cart.reduce((sum, item) => sum + item.qty, 0);
  const hasRepairInCart = cart.some((item) => item.item_type === 'repair');
  const hasPhoneInCart = cart.some((item) => item.item_type === 'phone');

  async function handleCheckout() {
    if (cart.length === 0) return;
    setSubmitting(true);
    setMessage(null);

    try {
      const invoiceNo = `INV-${Date.now().toString().slice(-6)}`;
      const nowStr = new Date().toLocaleString('km-KH', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });

      const paymentLabel =
        paymentMethod === 'cash'
          ? 'សាច់ប្រាក់ (Cash)'
          : paymentMethod === 'aba'
          ? `${selectedBank.label} / KHQR`
          : paymentMethod === 'installment'
          ? `បង់រំលស់ (${installmentCompany}, បង់មុន $${downPaymentNum}, នៅសល់ $${remainingInstallment}, រយៈពេល ${installmentMonths} ខែ)`
          : 'ផ្សេងៗ';

      const finalCustomerName = customerName.trim() || 'អតិថិជនទូទៅ';
      const finalCustomerPhone = customerPhone.trim();
      const authHeaders = await getStaffAuthHeaders();

      const nonRepairItems = cart.filter((item) => item.item_type !== 'repair');
      const repairItems = cart.filter((item) => item.item_type === 'repair');

      // 1) រក្សាទុកការលក់ទូរស័ព្ទ និងគ្រឿងបន្លាស់/បរិក្ខារផ្ទះតាម /api/pos
      if (nonRepairItems.length > 0) {
        const nonRepairSubtotal = nonRepairItems.reduce(
          (s, i) => s + Number(i.sell_price || 0) * i.qty,
          0
        );
        const appliedDiscount = Math.min(discountNum, nonRepairSubtotal);
        const nonRepairTotal = Math.max(0, nonRepairSubtotal - appliedDiscount);

        const posRes = await fetch('/api/pos', {
          method: 'POST',
          headers: authHeaders,
          body: JSON.stringify({
            invoiceNo,
            customerName: finalCustomerName,
            customerPhone: finalCustomerPhone || null,
            totalAmount: nonRepairTotal,
            discount: appliedDiscount,
            paymentMethod,
            items: nonRepairItems.map((item) => ({
              id: item.id,
              item_type: item.item_type,
              phone_unit_id: item.phone_unit_id,
              accessory_id: item.accessory_id,
              item_name: item.title,
              qty: item.qty,
              sell_price: item.sell_price,
            })),
          }),
        });

        const posResult = await posRes.json();
        if (!posRes.ok || !posResult.success) {
          throw new Error(posResult?.error || 'មិនអាចរក្សាទុកវិក្កយបត្របានទេ');
        }
      }

      // 2) ប្តូរស្ថានភាពសំបុត្រជួសជុលទៅ picked_up (ប្រគល់រួច)
      if (repairItems.length > 0) {
        const nowIso = new Date().toISOString();
        for (const rItem of repairItems) {
          if (!rItem.repair_ticket_id) continue;
          await supabase
            .from('repair_tickets')
            .update({ status: 'picked_up', picked_up_at: nowIso, updated_at: nowIso })
            .eq('id', rItem.repair_ticket_id);

          await supabase.from('repair_logs').insert({
            ticket_id: rItem.repair_ticket_id,
            status: 'picked_up',
            message: `ទូទាត់ប្រាក់តាម POS (${invoiceNo}) — $${Number(rItem.sell_price).toLocaleString()}`,
            created_by: salesperson,
          });
        }
      }

      try {
        const firstItem = cart[0];
        const titleText =
          cart.length === 1 && firstItem.item_type === 'phone'
            ? `[ទូរស័ព្ទ] ${firstItem.title} | ${invoiceNo}`
            : `${totalCartUnits} មុខ/គ្រឿង | ${invoiceNo}`;

        const notesParts = [
          discountNum > 0 ? `🔻 បញ្ចុះតម្លៃ: $${discountNum.toLocaleString()}` : null,
          `💳 ទូទាត់តាម: ${paymentLabel}`,
          '━━━━━━━━━━━━━━',
          `👤 អតិថិជន: ${finalCustomerName}${finalCustomerPhone ? ` (${finalCustomerPhone})` : ''}`,
          `🧑‍💼 អ្នកលក់: ${salesperson}`,
          hasPhoneInCart
            ? `🛡️ ធានា: ${warrantyMonths === '0' ? 'គ្មានធានា' : `${warrantyMonths} ខែ`}`
            : null,
          freebiesNote.trim() ? `🎁 កាដូថែម: ${freebiesNote.trim()}` : null,
          `━━━━━━━━━━━━━━\n📋 បញ្ជី:\n${cart
            .map((i) =>
              i.item_type === 'phone'
                ? `• [ទូរស័ព្ទ] ${i.title} (${i.subtitle}) IMEI: ${i.imei} - $${Number(i.sell_price).toLocaleString()}`
                : i.item_type === 'repair'
                ? `• [ជួសជុល] ${i.title} (${i.subtitle}) - នៅសល់ $${Number(i.sell_price).toLocaleString()}`
                : `• [${BADGE_STYLE[i.category_badge].label}] ${i.title} x${i.qty} - $${(Number(i.sell_price) * i.qty).toLocaleString()}`
            )
            .join('\n')}`,
        ].filter(Boolean);

        await fetch('/api/telegram/notify', {
          method: 'POST',
          headers: authHeaders,
          body: JSON.stringify({
            event: 'sale',
            title: titleText,
            imei: cart.length === 1 && firstItem.item_type === 'phone' ? firstItem.imei : undefined,
            quantity: totalCartUnits,
            sellPrice: totalAmount,
            notes: notesParts.join('\n'),
          }),
        });
      } catch {
        // មិនឱ្យរំខានការលក់ទេ
      }

      setCopiedInvoice(false);
      setInvoiceData({
        invoiceNo,
        dateStr: nowStr,
        customerName: finalCustomerName,
        customerPhone: finalCustomerPhone,
        salesperson,
        warrantyMonths,
        freebiesNote: freebiesNote.trim(),
        items: [...cart],
        subtotal,
        discount: discountNum,
        totalAmount,
        totalKHR,
        paymentMethod,
        paymentLabel,
        receivedAmount: receivedNum,
        changeAmount,
      });

      setMessage({
        type: 'success',
        text: `ទូទាត់ជោគជ័យ! វិក្កយបត្រ ${invoiceNo} — សរុប $${totalAmount.toLocaleString()}`,
      });

      setCart([]);
      setCustomerName('');
      setCustomerPhone('');
      setFreebiesNote('');
      setDiscount('0');
      setReceivedAmount('');
      setDownPayment('0');
      setMobileTab('stock');
      await loadPosCatalog();
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'មានបញ្ហាក្នុងការលក់';
      setMessage({ type: 'error', text: errMsg });
    } finally {
      setSubmitting(false);
    }
  }

  const invoiceProductItems = invoiceData
    ? invoiceData.items.filter((i) => i.item_type !== 'repair')
    : [];
  const invoiceRepairItems = invoiceData
    ? invoiceData.items.filter((i) => i.item_type === 'repair')
    : [];

  return (
    <div className="space-y-5 min-w-0">
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #printable-invoice,
          #printable-invoice * {
            visibility: visible !important;
          }
          #printable-invoice {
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
      <div className="flex flex-wrap items-center justify-between gap-3 min-w-0">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold text-[#0b1322]">លក់ចេញ (POS)</h1>
          <p className="text-xs sm:text-sm text-slate-500">
            ស្កេន IMEI ឬជ្រើសរើសទូរស័ព្ទ គ្រឿងបន្លាស់ គ្រឿងបរិក្ខារផ្ទះ និងសំបុត្រជួសជុល
          </p>
        </div>
        <button
          type="button"
          disabled={sendingReport}
          onClick={handleSendDailyReport}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0b1322] border border-[#d4af37]/50 px-4 py-2.5 text-xs font-bold text-[#fceabb] hover:bg-slate-800 disabled:opacity-60 transition shadow-sm shrink-0"
        >
          <Send className="h-3.5 w-3.5 text-[#d4af37]" />
          <span>{sendingReport ? 'កំពុងផ្ញើ...' : 'ផ្ញើ Daily Report'}</span>
        </button>
      </div>

      {/* Alert Message */}
      {message && (
        <div
          className={`rounded-xl px-4 py-3 text-sm font-medium border shadow-sm ${
            message.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-red-50 text-red-700 border-red-200'
          }`}
        >
          {message.text}
        </div>
      )}

      {/* Mobile Switch */}
      <div className="grid grid-cols-2 gap-2 rounded-2xl bg-white p-1.5 border border-slate-200/80 shadow-xs lg:hidden">
        <button
          type="button"
          onClick={() => setMobileTab('stock')}
          className={`rounded-xl py-2.5 text-xs font-bold transition ${
            mobileTab === 'stock'
              ? 'bg-[#0b1322] text-[#fceabb] shadow-xs'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          បញ្ជីស្តុក ({currentCount})
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('cart')}
          className={`rounded-xl py-2.5 text-xs font-bold transition ${
            mobileTab === 'cart'
              ? 'bg-[#0b1322] text-[#fceabb] shadow-xs'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          កន្ត្រកទំនិញ ({totalCartUnits})
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start min-w-0">
        {/* ផ្នែកខាងឆ្វេង: Tabs + ស្វែងរក + បញ្ជី */}
        <div
          className={`${
            mobileTab === 'stock' ? 'block' : 'hidden'
          } lg:block lg:col-span-2 space-y-4 min-w-0`}
        >
          <div className="inline-flex flex-wrap rounded-xl bg-white p-1 border border-slate-200/80 shadow-xs gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('phones')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition ${
                activeTab === 'phones'
                  ? 'bg-[#0b1322] text-[#fceabb]'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span>ទូរស័ព្ទ ({phones.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('accessories')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition ${
                activeTab === 'accessories'
                  ? 'bg-[#0b1322] text-[#fceabb]'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Headphones className="h-3.5 w-3.5" />
              <span>គ្រឿងបន្លាស់ ({accessoryOnly.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('appliances')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition ${
                activeTab === 'appliances'
                  ? 'bg-[#0b1322] text-[#fceabb]'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Plug className="h-3.5 w-3.5" />
              <span>គ្រឿងបរិក្ខារផ្ទះ ({applianceOnly.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('repairs')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition ${
                activeTab === 'repairs'
                  ? 'bg-[#0b1322] text-[#fceabb]'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Wrench className="h-3.5 w-3.5" />
              <span>ជួសជុល ({repairs.length})</span>
            </button>
          </div>

          <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2.5 min-w-0">
            <div className="relative flex-1 min-w-0">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  activeTab === 'phones'
                    ? 'ស្វែងរក IMEI ឬស្វែងរកតាមម៉ូដែល ពណ៌...'
                    : activeTab === 'accessories'
                    ? 'ស្វែងរកស្រោម កញ្ចក់ការពារ ខ្សែសាក កាស...'
                    : activeTab === 'appliances'
                    ? 'ស្វែងរកគ្រឿងបរិក្ខារផ្ទះ ម៉ាក ឬប្រភេទ...'
                    : 'ស្វែងរកលេខសំបុត្រ ឈ្មោះភ្ញៀវ លេខទូរស័ព្ទ...'
                }
                className="w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 py-3 text-sm shadow-sm focus:border-[#d4af37] focus:ring-2 focus:ring-[#d4af37]/20 focus:outline-none transition"
              />
            </div>
            {activeTab === 'phones' && (
              <button
                type="button"
                onClick={() => setShowScanner(true)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0b1322] border border-[#d4af37]/40 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800 transition shadow-sm shrink-0"
              >
                <ScanBarcode className="h-4 w-4 text-[#d4af37]" />
                <span>ស្កេន IMEI</span>
              </button>
            )}
          </form>

          {/* Catalog Box */}
          <div className="rounded-2xl bg-white border border-slate-200/80 shadow-sm overflow-hidden min-w-0">
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                {activeTab === 'phones' ? (
                  <Smartphone className="h-4 w-4 text-[#0b1322] shrink-0" />
                ) : activeTab === 'accessories' ? (
                  <Headphones className="h-4 w-4 text-[#b88b1e] shrink-0" />
                ) : activeTab === 'appliances' ? (
                  <Plug className="h-4 w-4 text-[#b88b1e] shrink-0" />
                ) : (
                  <Wrench className="h-4 w-4 text-[#b88b1e] shrink-0" />
                )}
                <h2 className="font-bold text-[#0b1322] text-sm truncate">
                  {activeTab === 'phones'
                    ? `ទូរស័ព្ទនៅក្នុងស្តុក (${filteredPhones.length} គ្រឿង)`
                    : activeTab === 'accessories'
                    ? `គ្រឿងបន្លាស់នៅក្នុងស្តុក (${filteredAccessories.length} មុខ)`
                    : activeTab === 'appliances'
                    ? `គ្រឿងបរិក្ខារផ្ទះនៅក្នុងស្តុក (${filteredAppliances.length} មុខ)`
                    : `សំបុត្រជួសជុលមិនទាន់ប្រគល់ (${filteredRepairs.length})`}
                </h2>
              </div>
              <button
                type="button"
                onClick={loadPosCatalog}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#0b1322] transition shrink-0"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>ធ្វើបច្ចុប្បន្នភាព</span>
              </button>
            </div>

            {loading ? (
              <p className="p-10 text-center text-sm text-slate-400">
                កំពុងទាញយកទិន្នន័យស្តុក...
              </p>
            ) : activeTab === 'phones' ? (
              filteredPhones.length === 0 ? (
                <p className="p-10 text-center text-sm text-slate-400">
                  {searchQuery
                    ? 'រកមិនឃើញទូរស័ព្ទត្រូវនឹងការស្វែងរកទេ'
                    : 'មិនទាន់មានទូរស័ព្ទនៅក្នុងស្តុកទេ (សូមចូលទៅទំព័រ "ទិញចូល")'}
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-3 sm:p-4">
                  {filteredPhones.map((phone) => {
                    const inCart = cart.some((c) => c.key === `phone-${phone.id}`);
                    const previewSrc = getPhonePreviewSrc(phone);
                    return (
                      <div
                        key={phone.id}
                        className={`rounded-2xl border p-3.5 sm:p-4 flex flex-col justify-between gap-3 transition min-w-0 ${
                          inCart
                            ? 'border-[#d4af37] bg-amber-50/30 shadow-sm'
                            : 'border-slate-200 bg-white hover:border-[#d4af37]/60 hover:shadow-md'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row gap-3 sm:gap-3.5 items-start sm:items-center min-w-0">
                          <div className="h-16 w-full sm:h-24 sm:w-20 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0 overflow-hidden">
                            {previewSrc ? (
                              <img
                                src={previewSrc}
                                alt={phone.models?.name || 'Phone'}
                                className="h-full w-full object-contain p-1"
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                }}
                              />
                            ) : (
                              <Smartphone className="h-8 w-8 text-slate-300" />
                            )}
                          </div>

                          <div className="min-w-0 flex-1 space-y-1 w-full">
                            <h3 className="font-bold text-[#0b1322] text-sm leading-snug truncate">
                              {phone.models
                                ? `${phone.models.brand} ${phone.models.name}`
                                : 'ទូរស័ព្ទ'}
                            </h3>
                            <p className="text-xs text-slate-500 truncate">
                              {phone.storage} • {phone.color || '-'}
                              {phone.battery_health ? ` • ថ្ម ${phone.battery_health}%` : ''}
                            </p>
                            <div className="inline-block max-w-full truncate rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-mono text-slate-500">
                              IMEI: {phone.imei}
                            </div>
                            <p className="font-bold text-emerald-600 text-base pt-0.5">
                              ${Number(phone.sell_price || 0).toLocaleString()}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={inCart}
                          onClick={() => addPhoneToCart(phone)}
                          className={`w-full inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                            inCart
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default'
                              : 'bg-[#0b1322] text-white hover:bg-slate-800 border border-[#d4af37]/30'
                          }`}
                        >
                          {inCart ? (
                            <>
                              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                              <span>នៅក្នុងកន្ត្រកហើយ</span>
                            </>
                          ) : (
                            <>
                              <Plus className="h-4 w-4 text-[#d4af37]" />
                              <span>ដាក់ចូលកន្ត្រក</span>
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )
            ) : activeTab === 'repairs' ? (
              filteredRepairs.length === 0 ? (
                <p className="p-10 text-center text-sm text-slate-400">
                  {searchQuery
                    ? 'រកមិនឃើញសំបុត្រជួសជុលត្រូវនឹងការស្វែងរកទេ'
                    : 'មិនមានសំបុត្រជួសជុលកំពុងរង់ចាំទូទាត់ទេ'}
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-3 sm:p-4">
                  {filteredRepairs.map((rep) => {
                    const inCart = cart.some((c) => c.key === `repair-${rep.id}`);
                    const balanceDue = Math.max(
                      0,
                      Number(rep.total_price || 0) - Number(rep.deposit_amount || 0)
                    );
                    const deviceLabel = `${rep.brand ? `${rep.brand} ` : ''}${rep.model_name}`.trim();
                    return (
                      <div
                        key={rep.id}
                        className={`rounded-2xl border p-3.5 sm:p-4 flex flex-col justify-between gap-3 transition min-w-0 ${
                          inCart
                            ? 'border-[#d4af37] bg-amber-50/30 shadow-sm'
                            : 'border-slate-200 bg-white hover:border-[#d4af37]/60 hover:shadow-md'
                        }`}
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-bold text-[#b88b1e]">
                              {rep.ticket_no}
                            </span>
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                              {REPAIR_STATUS_LABEL[rep.status] || rep.status}
                            </span>
                          </div>
                          <h3 className="font-bold text-[#0b1322] text-sm truncate">
                            {deviceLabel}
                          </h3>
                          <p className="text-xs text-slate-500 truncate">
                            {rep.customer_name} • {rep.customer_phone}
                          </p>
                          <p className="text-xs text-slate-500 truncate">{rep.issue_summary}</p>
                          <div className="flex items-center justify-between pt-1">
                            <span className="text-[11px] text-slate-400">
                              ដើម ${Number(rep.total_price || 0).toLocaleString()} • កក់ $
                              {Number(rep.deposit_amount || 0).toLocaleString()}
                            </span>
                            <span className="font-bold text-emerald-600 text-base">
                              ${balanceDue.toLocaleString()}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={inCart}
                          onClick={() => addRepairToCart(rep)}
                          className={`w-full inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                            inCart
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default'
                              : 'bg-[#0b1322] text-white hover:bg-slate-800 border border-[#d4af37]/30'
                          }`}
                        >
                          {inCart ? (
                            <>
                              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                              <span>នៅក្នុងកន្ត្រកហើយ</span>
                            </>
                          ) : (
                            <>
                              <Plus className="h-4 w-4 text-[#d4af37]" />
                              <span>ដាក់ចូលកន្ត្រក</span>
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )
            ) : activeCatalogList.length === 0 ? (
              <p className="p-10 text-center text-sm text-slate-400">
                {searchQuery
                  ? activeTab === 'accessories'
                    ? 'រកមិនឃើញគ្រឿងបន្លាស់ត្រូវនឹងការស្វែងរកទេ'
                    : 'រកមិនឃើញគ្រឿងបរិក្ខារផ្ទះត្រូវនឹងការស្វែងរកទេ'
                  : activeTab === 'accessories'
                  ? 'មិនទាន់មានគ្រឿងបន្លាស់នៅក្នុងស្តុកទេ'
                  : 'មិនទាន់មានគ្រឿងបរិក្ខារផ្ទះនៅក្នុងស្តុកទេ'}
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-3 sm:p-4">
                {activeCatalogList.map((acc) => {
                  const inCartItem = cart.find((c) => c.key === `acc-${acc.id}`);
                  return (
                    <div
                      key={acc.id}
                      className={`rounded-2xl border p-3.5 sm:p-4 flex flex-col justify-between gap-3 transition min-w-0 ${
                        inCartItem
                          ? 'border-[#d4af37] bg-amber-50/30 shadow-sm'
                          : 'border-slate-200 bg-white hover:border-[#d4af37]/60 hover:shadow-md'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row gap-3 sm:gap-3.5 items-start sm:items-center min-w-0">
                        <div className="h-16 w-full sm:h-20 sm:w-20 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0 overflow-hidden">
                          {acc.image_url ? (
                            <img
                              src={acc.image_url}
                              alt={acc.name}
                              className="h-full w-full object-contain p-1"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                            />
                          ) : activeTab === 'appliances' ? (
                            <Plug className="h-7 w-7 text-slate-300" />
                          ) : (
                            <Headphones className="h-7 w-7 text-slate-300" />
                          )}
                        </div>

                        <div className="min-w-0 flex-1 space-y-1 w-full">
                          <h3 className="font-bold text-[#0b1322] text-sm leading-snug truncate">
                            {acc.name}
                          </h3>
                          <p className="text-xs text-slate-500 truncate">
                            {acc.category}
                            {acc.color ? ` • ${acc.color}` : ''}
                          </p>
                          <span className="inline-block rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                            សល់ {acc.quantity} ដុំ
                          </span>
                          <p className="font-bold text-[#b88b1e] text-base pt-0.5">
                            ${Number(acc.sell_price || 0).toLocaleString()}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => addAccessoryToCart(acc)}
                        className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition bg-[#0b1322] text-white hover:bg-slate-800 border border-[#d4af37]/30"
                      >
                        <Plus className="h-4 w-4 text-[#d4af37]" />
                        <span>
                          {inCartItem
                            ? `ដាក់បន្ថែម (${inCartItem.qty} ក្នុងកន្ត្រក)`
                            : 'ដាក់ចូលកន្ត្រក'}
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* ផ្នែកខាងស្ដាំ: កន្ត្រកទំនិញ & គិតលុយ */}
        <div
          className={`${
            mobileTab === 'cart' ? 'block' : 'hidden'
          } lg:block rounded-2xl bg-white border border-slate-200/80 border-t-4 border-t-[#d4af37]/60 shadow-sm p-4 sm:p-5 space-y-4 lg:sticky lg:top-6 min-w-0`}
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2 min-w-0">
              <ShoppingCart className="h-5 w-5 text-[#b88b1e] shrink-0" />
              <h2 className="font-bold text-[#0b1322] truncate">
                កន្ត្រកទំនិញ ({totalCartUnits})
              </h2>
            </div>
            {cart.length > 0 && (
              <button
                type="button"
                onClick={() => setCart([])}
                className="text-xs font-medium text-red-500 hover:underline shrink-0"
              >
                លុបទាំងអស់
              </button>
            )}
          </div>

          {cart.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400">
              មិនទាន់មានទំនិញក្នុងកន្ត្រកទេ
            </p>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {cart.map((item) => {
                const badge = BADGE_STYLE[item.category_badge];
                return (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2.5 border border-slate-100 min-w-0"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="h-10 w-9 rounded-lg border border-slate-200 bg-white flex items-center justify-center overflow-hidden shrink-0">
                        {item.image_url ? (
                          <img
                            src={item.image_url}
                            alt={item.title}
                            className="h-full w-full object-contain p-0.5"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                        ) : item.category_badge === 'repair' ? (
                          <Wrench className="h-4 w-4 text-[#b88b1e]" />
                        ) : item.category_badge === 'appliance' ? (
                          <Plug className="h-4 w-4 text-purple-500" />
                        ) : item.category_badge === 'accessory' ? (
                          <Headphones className="h-4 w-4 text-blue-500" />
                        ) : (
                          <Smartphone className="h-4 w-4 text-slate-400" />
                        )}
                      </div>
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className={`rounded px-1.5 py-0.5 text-[9px] font-bold shrink-0 ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                          <p className="text-xs font-bold text-[#0b1322] truncate">
                            {item.title}{' '}
                            {item.item_type === 'accessory' && (
                              <span className="text-[#b88b1e]">x{item.qty}</span>
                            )}
                          </p>
                        </div>
                        <p className="text-[10px] text-slate-400 truncate">
                          {item.imei ? `IMEI: ${item.imei}` : item.subtitle}
                        </p>
                        {item.item_type === 'repair' && typeof item.repair_total === 'number' && (
                          <p className="text-[9px] text-amber-700">
                            ដើម ${item.repair_total.toLocaleString()} • កក់ $
                            {Number(item.repair_deposit || 0).toLocaleString()}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {item.item_type === 'accessory' && (
                        <div className="inline-flex items-center gap-0.5 mr-0.5">
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.key, -1)}
                            className="h-5 w-5 rounded border border-slate-200 bg-white flex items-center justify-center text-slate-600"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.key, 1)}
                            className="h-5 w-5 rounded bg-[#0b1322] text-[#fceabb] flex items-center justify-center"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      )}
                      {editingCartKey === item.key ? (
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            value={editingPrice}
                            onChange={(e) => setEditingPrice(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && saveEditedPrice(item.key)}
                            className="w-16 rounded border border-[#d4af37] px-1.5 py-0.5 text-xs text-right"
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={() => saveEditedPrice(item.key)}
                            className="text-emerald-600 text-[10px] font-bold"
                          >
                            OK
                          </button>
                        </div>
                      ) : (
                        <>
                          <span className="text-xs font-bold text-emerald-600">
                            ${Number(item.sell_price * item.qty).toLocaleString()}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCartKey(item.key);
                              setEditingPrice(String(item.sell_price));
                            }}
                            className="text-slate-400 hover:text-[#b88b1e] transition"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.key)}
                        className="text-slate-400 hover:text-red-500 transition"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ព័ត៌មានអតិថិជន & អ្នកលក់ */}
          <div className="space-y-2.5 border-t border-slate-100 pt-3">
            <div className="space-y-1">
              <label className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
                <User className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                ឈ្មោះអតិថិជន (ស្រេចចិត្ត)
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="ឈ្មោះអតិថិជន (ស្រេចចិត្ត)"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs focus:bg-white focus:border-[#d4af37] focus:outline-none transition"
              />
            </div>

            <div className="relative">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="លេខទូរស័ព្ទអតិថិជន"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-9 pr-3 py-2 text-xs focus:bg-white focus:border-[#d4af37] focus:outline-none transition"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="space-y-1 min-w-0">
                <label className="flex items-center gap-1 text-[11px] text-slate-500">
                  <UserCheck className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  អ្នកលក់:
                </label>
                <select
                  value={salesperson}
                  onChange={(e) => setSalesperson(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-2.5 py-2 text-xs focus:bg-white focus:border-[#d4af37] focus:outline-none"
                >
                  {SALESPERSONS.map((sp) => (
                    <option key={sp} value={sp}>
                      {sp}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1 min-w-0">
                <label className="flex items-center gap-1 text-[11px] text-slate-500">
                  <ShieldCheck className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  រយៈពេលធានា:
                </label>
                <select
                  value={warrantyMonths}
                  onChange={(e) => setWarrantyMonths(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-2.5 py-2 text-xs focus:bg-white focus:border-[#d4af37] focus:outline-none"
                >
                  <option value="0">គ្មានធានា</option>
                  <option value="1">1 ខែ</option>
                  <option value="3">3 ខែ</option>
                  <option value="6">6 ខែ</option>
                  <option value="12">12 ខែ (1 ឆ្នាំ)</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5 pt-1">
              <div className="relative">
                <Gift className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#d4af37]" />
                <input
                  type="text"
                  value={freebiesNote}
                  onChange={(e) => setFreebiesNote(e.target.value)}
                  placeholder="កាដូថែម / កំណត់ចំណាំ..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-9 pr-3 py-2 text-xs focus:bg-white focus:border-[#d4af37] focus:outline-none transition"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_FREEBIES.map((fb) => {
                  const active = freebiesNote
                    .split(',')
                    .map((s) => s.trim())
                    .includes(fb);
                  return (
                    <button
                      key={fb}
                      type="button"
                      onClick={() => toggleFreebie(fb)}
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-medium border transition ${
                        active
                          ? 'bg-[#d4af37]/20 border-[#d4af37] text-[#7a5410]'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      + {fb}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* វិធីទូទាត់ប្រាក់ */}
          <div className="space-y-2 pt-1">
            <p className="text-xs font-medium text-slate-600">វិធីទូទាត់ប្រាក់</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              <button
                type="button"
                onClick={() => setPaymentMethod('cash')}
                className={`flex flex-col items-center gap-1 rounded-xl border py-2 text-[10px] font-semibold transition ${
                  paymentMethod === 'cash'
                    ? 'border-[#0b1322] bg-[#0b1322] text-white'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Banknote className="h-4 w-4" />
                <span>សាច់ប្រាក់</span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('aba')}
                className={`flex flex-col items-center gap-1 rounded-xl border py-2 text-[10px] font-semibold transition ${
                  paymentMethod === 'aba'
                    ? 'border-blue-600 bg-blue-600 text-white'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <QrCode className="h-4 w-4" />
                <span>ABA/KHQR</span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('installment')}
                className={`flex flex-col items-center gap-1 rounded-xl border py-2 text-[10px] font-semibold transition ${
                  paymentMethod === 'installment'
                    ? 'border-[#d4af37] bg-[#d4af37] text-[#0b1322]'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <CreditCard className="h-4 w-4" />
                <span>បង់រំលស់</span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('other')}
                className={`flex flex-col items-center gap-1 rounded-xl border py-2 text-[10px] font-semibold transition ${
                  paymentMethod === 'other'
                    ? 'border-[#0b1322] bg-[#0b1322] text-white'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>ផ្សេងៗ</span>
              </button>
            </div>

            {paymentMethod === 'aba' && (
              <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs text-blue-800 font-medium">
                  <QrCode className="h-4 w-4 shrink-0" />
                  <span>បង្ហាញ QR ឱ្យភ្ញៀវស្កេន</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowQrModal(true)}
                  className="rounded-lg bg-blue-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-blue-700 transition shrink-0"
                >
                  បើក QR Code
                </button>
              </div>
            )}

            {paymentMethod === 'installment' && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 space-y-2 text-xs">
                <div className="flex items-center gap-1.5 font-semibold text-amber-900">
                  <Building2 className="h-3.5 w-3.5" />
                  <span>ព័ត៌មានបង់រំលស់</span>
                </div>
                <select
                  value={installmentCompany}
                  onChange={(e) => setInstallmentCompany(e.target.value)}
                  className="w-full rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-xs focus:border-amber-600 focus:outline-none"
                >
                  {INSTALLMENT_COMPANIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] text-amber-800 mb-0.5">
                      ប្រាក់បង់មុន ($)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={downPayment}
                      onChange={(e) => setDownPayment(e.target.value)}
                      className="w-full rounded-lg border border-amber-300 bg-white px-2 py-1 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-amber-800 mb-0.5">
                      រយៈពេលបង់ (ខែ)
                    </label>
                    <select
                      value={installmentMonths}
                      onChange={(e) => setInstallmentMonths(e.target.value)}
                      className="w-full rounded-lg border border-amber-300 bg-white px-2 py-1 text-xs"
                    >
                      <option value="3">3 ខែ</option>
                      <option value="6">6 ខែ</option>
                      <option value="9">9 ខែ</option>
                      <option value="12">12 ខែ</option>
                      <option value="18">18 ខែ</option>
                      <option value="24">24 ខែ</option>
                    </select>
                  </div>
                </div>
                <div className="flex justify-between font-bold text-amber-900 pt-1 border-t border-amber-200">
                  <span>នៅជំពាក់ / រំលស់បន្ត:</span>
                  <span>${remainingInstallment.toLocaleString()}</span>
                </div>
              </div>
            )}
          </div>

          {/* សរុបទឹកប្រាក់ */}
          <div className="space-y-2 border-t border-slate-100 pt-3 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>សរុបបឋម:</span>
              <span className="font-semibold text-slate-900">${subtotal.toLocaleString()}</span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-slate-600">
              <span className="shrink-0">បញ្ចុះតម្លៃ ($):</span>
              <div className="flex flex-wrap items-center gap-1">
                <input
                  type="number"
                  min="0"
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                  className="w-16 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-right text-xs font-semibold focus:bg-white focus:border-[#d4af37] focus:outline-none"
                />
                {[0, 10, 20, 30].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setDiscount(String(val))}
                    className={`rounded px-1.5 py-1 text-[10px] font-semibold border transition ${
                      Number(discount) === val
                        ? 'bg-[#0b1322] text-[#fceabb] border-[#0b1322]'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    ${val}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-between items-center font-bold text-base text-[#0b1322] pt-2.5 border-t border-slate-100">
              <span>សរុបត្រូវបង់:</span>
              <div className="text-right">
                <p className="text-lg text-[#b88b1e]">${totalAmount.toLocaleString()}</p>
                <p className="text-[10px] font-normal text-slate-400">
                  ≈ {totalKHR.toLocaleString()} ៛
                </p>
              </div>
            </div>

            {paymentMethod === 'cash' && (
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span>ប្រាក់ទទួល ($):</span>
                  <input
                    type="number"
                    min="0"
                    value={receivedAmount}
                    onChange={(e) => setReceivedAmount(e.target.value)}
                    placeholder="0"
                    className="w-24 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-right text-xs font-semibold focus:bg-white focus:border-[#d4af37] focus:outline-none"
                  />
                </div>
                <div className="flex justify-between text-xs font-bold text-[#0b1322]">
                  <span>ប្រាក់អាប់:</span>
                  <span>${changeAmount.toLocaleString()}</span>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={cart.length === 0 || submitting}
            onClick={handleCheckout}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0b1322] border border-[#d4af37]/50 py-3 text-sm font-bold text-white hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 disabled:border-slate-200 transition shadow-sm"
          >
            <Printer className="h-4 w-4 text-[#d4af37]" />
            <span>
              {submitting
                ? 'កំពុងរក្សាទុក...'
                : hasRepairInCart
                ? 'ទូទាត់រួម & ប្រគល់ម៉ាស៊ីន'
                : 'ទូទាត់ប្រាក់ & ចេញវិក្កយបត្រ'}
            </span>
          </button>
        </div>
      </div>

      {/* Popup QR Code */}
      {showQrModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl space-y-4 text-center border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-[#0b1322] text-base">ស្កេនបង់ប្រាក់ (KHQR)</h3>
              <button
                type="button"
                onClick={() => setShowQrModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-0.5">
              <p className="text-sm font-bold text-[#0b1322]">ហាង ហ៊ា ម៉ៅ (HM Phone Shop)</p>
              <p className="text-2xl font-bold text-[#b88b1e]">${totalAmount.toLocaleString()}</p>
              <p className="text-xs text-slate-500">≈ {totalKHR.toLocaleString()} ៛</p>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {BANK_QR_LIST.map((bank) => {
                const isActive = selectedBank.id === bank.id;
                return (
                  <button
                    key={bank.id}
                    type="button"
                    onClick={() => setSelectedBank(bank)}
                    className={`rounded-xl py-2 px-2 text-xs font-bold border transition ${
                      isActive
                        ? 'bg-[#0b1322] text-[#fceabb] border-[#d4af37] shadow-sm'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {bank.label}
                  </button>
                );
              })}
            </div>

            <div className="mx-auto w-full max-w-64 rounded-2xl border-2 border-[#d4af37]/40 bg-slate-50 p-3 shadow-inner">
              <img
                key={selectedBank.id}
                src={selectedBank.file}
                alt={`${selectedBank.label} KHQR ហាង ហ៊ា ម៉ៅ`}
                className="w-full h-60 rounded-xl object-contain bg-white"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = 'none';
                }}
              />
              <p className="mt-2.5 text-[11px] font-semibold text-slate-600">
                {selectedBank.label} —{' '}
                <span className="font-normal text-slate-400">
                  <code>public{selectedBank.file}</code>
                </span>
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowQrModal(false)}
              className="w-full rounded-xl bg-[#0b1322] border border-[#d4af37]/50 py-2.5 text-sm font-bold text-[#fceabb] hover:bg-slate-800 transition"
            >
              បិទផ្ទាំង QR
            </button>
          </div>
        </div>
      )}

      {/* Popup Print Invoice */}
      {invoiceData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div
            id="printable-invoice"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4 border border-slate-200 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between border-b border-dashed border-slate-300 pb-4">
              <div className="flex items-center gap-3">
                <img
                  src="/logo.jpg"
                  alt="HM Phone Shop"
                  className="h-12 w-12 rounded-full object-cover shrink-0 border border-[#d4af37]/50"
                />
                <div>
                  <h3 className="font-bold text-[#0b1322] text-base">ហាង ហ៊ា ម៉ៅ</h3>
                  <p className="text-[11px] font-medium text-[#b88b1e]">HM Phone Shop</p>
                  <p className="text-[10px] text-slate-500">វិក្កយបត្រលក់ទំនិញ & សេវាកម្ម</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInvoiceData(null)}
                className="no-print p-1 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 border-b border-dashed border-slate-300 pb-3">
              <div>
                <p>
                  <span className="text-slate-400">លេខវិក្កយបត្រ:</span>{' '}
                  <span className="font-mono font-bold text-[#0b1322]">{invoiceData.invoiceNo}</span>
                </p>
                <p>
                  <span className="text-slate-400">កាលបរិច្ឆេទ:</span> {invoiceData.dateStr}
                </p>
                <p>
                  <span className="text-slate-400">អ្នកលក់:</span> {invoiceData.salesperson}
                </p>
              </div>
              <div className="text-right">
                <p>
                  <span className="text-slate-400">អតិថិជន:</span>{' '}
                  <span className="font-bold text-[#0b1322]">{invoiceData.customerName}</span>
                </p>
                {invoiceData.customerPhone && (
                  <p>
                    <span className="text-slate-400">ទូរស័ព្ទ:</span> {invoiceData.customerPhone}
                  </p>
                )}
                {invoiceProductItems.some((i) => i.item_type === 'phone') && (
                  <p>
                    <span className="text-slate-400">ធានាទូរស័ព្ទ:</span>{' '}
                    <span className="font-semibold text-[#0b1322]">
                      {invoiceData.warrantyMonths === '0'
                        ? 'គ្មានធានា'
                        : `${invoiceData.warrantyMonths} ខែ`}
                    </span>
                  </p>
                )}
              </div>
            </div>

            {/* ផ្នែកទី ១: ទំនិញដែលបានទិញ */}
            {invoiceProductItems.length > 0 && (
              <div className="space-y-2 border-b border-dashed border-slate-300 pb-3">
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                  ទំនិញដែលបានទិញ
                </p>
                {invoiceProductItems.map((item) => {
                  const badge = BADGE_STYLE[item.category_badge];
                  return (
                    <div key={item.key} className="flex items-start justify-between text-xs gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                          <p className="font-bold text-[#0b1322]">
                            {item.title}{' '}
                            {item.item_type === 'accessory' ? `x${item.qty}` : ''}
                          </p>
                        </div>
                        <p className="text-[10px] text-slate-500 mt-0.5">{item.subtitle}</p>
                        {item.imei && (
                          <p className="text-[10px] font-mono text-slate-400">IMEI: {item.imei}</p>
                        )}
                      </div>
                      <p className="font-bold text-[#0b1322] shrink-0">
                        ${Number(item.sell_price * item.qty).toLocaleString()}
                      </p>
                    </div>
                  );
                })}
                {invoiceData.freebiesNote && (
                  <p className="text-[11px] text-slate-600 pt-1 italic">
- កាដូថែម/ចំណាំ: {invoiceData.freebiesNote}
                  </p>
                )}
              </div>
            )}

            {/* ផ្នែកទី ២: សេវាកម្មជួសជុល */}
            {invoiceRepairItems.length > 0 && (
              <div className="space-y-2 border-b border-dashed border-slate-300 pb-3">
                <p className="text-[11px] font-bold text-amber-800 uppercase tracking-wide">
                  សេវាកម្មជួសជុល
                </p>
                {invoiceRepairItems.map((item) => (
                  <div key={item.key} className="flex items-start justify-between text-xs gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${BADGE_STYLE.repair.className}`}
                        >
                          {BADGE_STYLE.repair.label}
                        </span>
                        <p className="font-bold text-[#0b1322]">{item.title}</p>
                      </div>
                      <p className="text-[10px] text-slate-500 mt-0.5">{item.subtitle}</p>
                      {typeof item.repair_total === 'number' && (
                        <p className="text-[10px] text-amber-700 font-medium">
                          តម្លៃដើម: ${item.repair_total.toLocaleString()} • កក់រួច: $
                          {Number(item.repair_deposit || 0).toLocaleString()}
                        </p>
                      )}
                    </div>
                    <p className="font-bold text-[#0b1322] shrink-0">
                      ${Number(item.sell_price).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>សរុបបឋម:</span>
                <span>${invoiceData.subtotal.toLocaleString()}</span>
              </div>
              {invoiceData.discount > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>បញ្ចុះតម្លៃ:</span>
                  <span>-${invoiceData.discount.toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between items-center text-base font-bold text-[#0b1322] pt-2 border-t border-slate-200">
                <span>សរុបត្រូវបង់:</span>
                <div className="text-right">
                  <p className="text-[#b88b1e]">${invoiceData.totalAmount.toLocaleString()}</p>
                  <p className="text-[10px] font-normal text-slate-400">
                    ≈ {invoiceData.totalKHR.toLocaleString()} ៛
                  </p>
                </div>
              </div>
              <div className="flex justify-between text-[11px] text-slate-500 pt-1">
                <span>ទូទាត់តាម:</span>
                <span className="font-medium text-[#0b1322] text-right">
                  {invoiceData.paymentLabel}
                </span>
              </div>
              {invoiceData.paymentMethod === 'cash' && invoiceData.receivedAmount > 0 && (
                <>
                  <div className="flex justify-between text-[11px] text-slate-500">
                    <span>ប្រាក់ទទួល:</span>
                    <span>${invoiceData.receivedAmount.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-[11px] font-bold text-[#0b1322]">
                    <span>ប្រាក់អាប់:</span>
                    <span>${invoiceData.changeAmount.toLocaleString()}</span>
                  </div>
                </>
              )}
            </div>

            <p className="text-center text-[10px] text-slate-400 pt-2 border-t border-dashed border-slate-300">
              សូមអរគុណដែលបានគាំទ្រ ហាង ហ៊ា ម៉ៅ (HM Phone Shop) 🙏
            </p>

            <div className="no-print flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                onClick={handleCopyInvoice}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
              >
                {copiedInvoice ? (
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
                onClick={() => setInvoiceData(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                បិទ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Popup ស្កេន IMEI */}
      {showScanner && (
        <ImeiScannerModal
          onScan={handleCameraScan}
          onClose={() => setShowScanner(false)}
        />
      )}
    </div>
  );
}