'use client';

import { Suspense, useEffect, useState } from 'react';
import { Kantumruy_Pro } from 'next/font/google';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import {
  LayoutGrid,
  ShoppingCart,
  Smartphone,
  PlusCircle,
  Headphones,
  Wrench,
  ShieldCheck,
  Menu,
  X,
  LogOut,
  Loader2,
} from 'lucide-react';
import './globals.css';

const kantumruy = Kantumruy_Pro({
  subsets: ['khmer', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-kantumruy',
});

const navItems = [
  { href: '/', label: 'ទំព័រដើម', icon: LayoutGrid },
  { href: '/pos', label: 'លក់ចេញ (POS)', icon: ShoppingCart },
  { href: '/stock', label: 'គ្រប់គ្រងស្តុក', icon: Smartphone },
  { href: '/stock-in', label: 'ទិញចូលស្តុក', icon: PlusCircle },
  { href: '/accessories', label: 'គ្រឿងបន្លាស់ & បរិក្ខារផ្ទះ', icon: Headphones },
  { href: '/repairs', label: 'ជួសជុល', icon: Wrench },
  { href: '/warranty', label: 'ធានា & វិក្កយបត្រ', icon: ShieldCheck },
];

function RootLayoutInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '';
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const isLoginPage = pathname === '/login';
  const isShopPage = pathname.startsWith('/shop');
  const isPublicRoute =
    isLoginPage || isShopPage || pathname.startsWith('/warranty');

  // បិទ Drawer ដោយស្វ័យប្រវត្តិពេលប្តូរទំព័រ
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  // ផ្ទៀងផ្ទាត់ Session របស់បុគ្គលិក
  useEffect(() => {
    let active = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        const authed = Boolean(data.session);
        setIsAuthenticated(authed);
        setCheckingAuth(false);
        if (!authed && !isPublicRoute) {
          router.replace('/login');
        }
      })
      .catch(() => {
        if (!active) return;
        setIsAuthenticated(false);
        setCheckingAuth(false);
        if (!isPublicRoute) {
          router.replace('/login');
        }
      });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      const authed = Boolean(session);
      setIsAuthenticated(authed);
      setCheckingAuth(false);
      if (!authed && !isPublicRoute) {
        router.replace('/login');
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [pathname, isPublicRoute, router]);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await supabase.auth.signOut();
      setMobileMenuOpen(false);
      router.replace('/login');
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  function renderNavContent() {
    return (
      <>
        {/* Logo Header */}
        <div className="flex items-center gap-3 px-5 py-6 border-b border-slate-800/70">
          <img
            src="/logo.jpg"
            alt="HM Phone Shop Logo"
            className="h-12 w-12 object-contain shrink-0 mix-blend-lighten"
          />
          <div className="min-w-0">
            <h1 className="text-lg font-bold leading-tight bg-gradient-to-b from-[#fceabb] via-[#d4af37] to-[#9a6f1d] bg-clip-text text-transparent truncate">
              ហាង ហ៊ា ម៉ៅ
            </h1>
            <p className="text-[11px] font-medium tracking-wide text-[#c5a059]">
              HM Phone Shop
            </p>
          </div>
        </div>

        {/* Menu */}
        <nav className="flex-1 px-3 py-5 space-y-1.5 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === '/'
                ? pathname === '/'
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                  isActive
                    ? 'bg-gradient-to-r from-[#d4af37]/20 to-transparent text-[#f0cf65] border-l-2 border-[#d4af37]'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                }`}
              >
                <Icon
                  className={`h-5 w-5 shrink-0 ${
                    isActive ? 'text-[#d4af37]' : 'text-slate-400'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Sign Out / Login Footer */}
        <div className="p-3 border-t border-slate-800/70">
          {isAuthenticated ? (
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-700/80 bg-slate-900/70 px-4 py-2.5 text-xs font-bold text-slate-200 hover:border-red-400/50 hover:bg-red-950/40 hover:text-red-200 disabled:opacity-50 transition"
            >
              {signingOut ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LogOut className="h-4 w-4 text-[#d4af37]" />
              )}
              <span>{signingOut ? 'កំពុងចាកចេញ...' : 'ចាកចេញ (Sign Out)'}</span>
            </button>
          ) : (
            <Link
              href="/login"
              className="w-full flex items-center justify-center gap-2 rounded-xl border border-[#d4af37]/50 bg-slate-900/70 px-4 py-2.5 text-xs font-bold text-[#fceabb] hover:bg-slate-800 transition"
            >
              <span>ចូលប្រព័ន្ធ (Sign In)</span>
            </Link>
          )}
        </div>
      </>
    );
  }

  const showShellChrome = !isLoginPage && !isShopPage && isAuthenticated;

  if (checkingAuth && !isPublicRoute) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f4f6f9]">
        <div className="flex items-center gap-2.5 rounded-2xl bg-white border border-slate-200 px-5 py-3.5 text-sm font-semibold text-[#0b1322] shadow-xs">
          <Loader2 className="h-4 w-4 animate-spin text-[#d4af37]" />
          <span>កំពុងផ្ទៀងផ្ទាត់សិទ្ធិ...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated && !isPublicRoute) {
    return null;
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {/* Mobile Top Bar */}
      {showShellChrome && (
        <header className="sticky top-0 z-40 flex md:hidden items-center justify-between bg-[#0b1322] text-white px-4 py-3 border-b border-slate-800/70">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/logo.jpg"
              alt="HM Phone Shop Logo"
              className="h-9 w-9 object-contain shrink-0 mix-blend-lighten"
            />
            <div className="min-w-0">
              <p className="text-sm font-bold leading-tight bg-gradient-to-b from-[#fceabb] via-[#d4af37] to-[#9a6f1d] bg-clip-text text-transparent truncate">
                ហាង ហ៊ា ម៉ៅ
              </p>
              <p className="text-[10px] text-[#c5a059]">HM Phone Shop</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="បើក ឬបិទម៉ឺនុយ"
            className="inline-flex items-center justify-center rounded-xl border border-[#d4af37]/40 bg-slate-900/70 p-2 text-[#f0cf65] hover:bg-slate-800 transition"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </header>
      )}

      {/* Mobile Drawer Sidebar */}
      {showShellChrome && mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[82vw] bg-[#0b1322] text-white flex flex-col border-r border-slate-800/60 shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="បិទម៉ឺនុយ"
              className="absolute right-3 top-3 rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition"
            >
              <X className="h-5 w-5" />
            </button>
            {renderNavContent()}
          </aside>
        </div>
      )}

      {/* Desktop Sidebar */}
      {showShellChrome && (
        <aside className="hidden md:flex w-64 shrink-0 bg-[#0b1322] text-white flex-col border-r border-slate-800/60">
          {renderNavContent()}
        </aside>
      )}

      {/* Main Content */}
      <main
        className={
          isShopPage
            ? 'min-w-0 flex-1 overflow-x-hidden'
            : 'min-w-0 flex-1 p-4 sm:p-6 md:p-8 overflow-x-hidden'
        }
      >
        <Suspense
          fallback={
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
              កំពុងផ្ទុក...
            </div>
          }
        >
          {children}
        </Suspense>
      </main>
    </div>
  );
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="km" className={kantumruy.variable}>
      <head>
        <title>ហាង ហ៊ា ម៉ៅ | HM Phone Shop</title>
        <meta
          name="description"
          content="មជ្ឈមណ្ឌលទូរស័ព្ទដៃ គ្រឿងបរិក្ខារផ្ទះទំនើប និងគ្រឿងបន្លាស់សុទ្ធ។ ធានាគុណភាពច្បាស់លាស់ សេវាបង់រំលស់រហ័ស និងជួសជុលដោយជាងជំនាញ។"
        />
        <link rel="icon" href="/logo.jpg" />
        <link rel="apple-touch-icon" href="/logo.jpg" />
        <meta property="og:title" content="ហាង ហ៊ា ម៉ៅ - HM Phone Shop" />
        <meta
          property="og:description"
          content="លក់ទូរស័ព្ទគ្រប់ប្រភេទ គ្រឿងបរិក្ខារផ្ទះទំនើប និងគ្រឿងបន្លាស់សុទ្ធ នៅភ្នំពេញ។"
        />
        <meta property="og:image" content="/logo.jpg" />
        <meta property="og:type" content="website" />
      </head>
      <body
        className={`${kantumruy.className} bg-[#f4f6f9] text-slate-900 antialiased overflow-x-hidden`}
      >
        <Suspense
          fallback={
            <div className="min-h-screen flex items-center justify-center bg-[#f4f6f9]">
              <div className="flex items-center gap-2.5 rounded-2xl bg-white border border-slate-200 px-5 py-3.5 text-sm font-semibold text-[#0b1322] shadow-xs">
                <Loader2 className="h-4 w-4 animate-spin text-[#d4af37]" />
                <span>កំពុងផ្ទុក...</span>
              </div>
            </div>
          }
        >
          <RootLayoutInner>{children}</RootLayoutInner>
        </Suspense>
      </body>
    </html>
  );
}