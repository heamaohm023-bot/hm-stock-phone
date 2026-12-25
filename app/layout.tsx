import type { Metadata } from 'next';
import Link from 'next/link';
import {
  LayoutDashboard,
  ShoppingCart,
  Smartphone,
  Headphones,
  PlusCircle,
  ShieldCheck,
} from 'lucide-react';
import './globals.css';

export const metadata: Metadata = {
  title: 'ហាង ហ៊ា ម៉ៅ - HM Stock Phone',
  description: 'ប្រព័ន្ធគ្រប់គ្រងស្តុកទូរស័ព្ទ និងការលក់ ហាង ហ៊ា ម៉ៅ',
};

const navItems = [
  { href: '/', label: 'ទំព័រដើម', icon: LayoutDashboard },
  { href: '/pos', label: 'លក់ចេញ', icon: ShoppingCart },
  { href: '/stock', label: 'ស្តុក', icon: Smartphone },
  { href: '/stock-in', label: 'ទិញចូល', icon: PlusCircle },
  { href: '/accessories', label: 'គ្រឿងបន្លាស់', icon: Headphones },
  { href: '/warranty', label: 'ធានា', icon: ShieldCheck },
];

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="km">
      <body className="bg-slate-50 text-slate-900 antialiased">
        <div className="flex min-h-screen flex-col md:flex-row">
          {/* Desktop Sidebar */}
          <aside className="hidden md:flex w-64 flex-col bg-slate-900 text-white p-4 shrink-0">
            <div className="mb-8 px-2 flex items-center gap-3">
              <img
                src="/logo.jpg"
                alt="ហាង ហ៊ា ម៉ៅ Logo"
                className="h-12 w-12 rounded-full object-contain border-2 border-amber-400 bg-white p-0.5 shrink-0 shadow-sm"
              />
              <div>
                <h1 className="text-lg font-bold leading-tight text-amber-400">
                  ហាង ហ៊ា ម៉ៅ
                </h1>
                <p className="text-xs text-slate-400">HM Phone Shop</p>
              </div>
            </div>
            <nav className="flex-1 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition"
                  >
                    <Icon className="h-5 w-5" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
            <div className="border-t border-slate-800 pt-4 px-2 text-xs text-slate-400">
              hm-stock-phone v1.0
            </div>
          </aside>

          {/* Mobile Top Header */}
          <header className="md:hidden sticky top-0 z-20 flex items-center justify-between bg-slate-900 text-white px-4 py-3 shadow-sm">
            <div className="flex items-center gap-2.5">
              <img
                src="/logo.jpg"
                alt="ហាង ហ៊ា ម៉ៅ Logo"
                className="h-10 w-10 rounded-full object-contain border-2 border-amber-400 bg-white p-0.5 shrink-0"
              />
              <div>
                <h1 className="text-base font-bold leading-tight text-amber-400">
                  ហាង ហ៊ា ម៉ៅ
                </h1>
                <p className="text-[11px] text-slate-400">HM Phone Shop</p>
              </div>
            </div>
            <Link
              href="/stock-in"
              className="flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white"
            >
              <PlusCircle className="h-4 w-4" />
              <span>ទិញចូល</span>
            </Link>
          </header>

          {/* Main Content */}
          <main className="flex-1 overflow-y-auto p-4 pb-24 md:p-8">
            {children}
          </main>

          {/* Mobile Bottom Navigation */}
          <nav className="md:hidden fixed bottom-0 left-0 right-0 z-20 flex items-center justify-around bg-white border-t border-slate-200 px-1 py-2 shadow-[0_-2px_10px_rgba(0,0,0,0.05)]">
            {navItems.slice(0, 5).map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex flex-col items-center gap-1 px-2 py-1 text-[10px] font-medium text-slate-600 hover:text-slate-900"
                >
                  <Icon className="h-5 w-5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </body>
    </html>
  );
}