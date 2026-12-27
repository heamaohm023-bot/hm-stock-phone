'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { Lock, Mail, ShieldCheck, ArrowRight } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        throw new Error('អ៊ីមែល ឬពាក្យសម្ងាត់មិនត្រឹមត្រូវទេ');
      }

      router.replace('/');
      router.refresh();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'មិនអាចចូលប្រើបានទេ');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200/80 border-t-4 border-t-[#d4af37] shadow-lg p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-3.5">
          <img
            src="/logo.jpg"
            alt="HM Phone Shop"
            className="h-14 w-14 rounded-full object-cover border border-[#d4af37]/60 shrink-0"
          />
          <div>
            <h1 className="text-xl font-bold text-[#0b1322]">ហាង ហ៊ា ម៉ៅ</h1>
            <p className="text-xs font-semibold text-[#b88b1e]">HM Phone Shop — ចូលប្រព័ន្ធផ្ទៃក្នុង</p>
          </div>
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600">អ៊ីមែល (Email)</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="staff@hmphoneshop.com"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-10 pr-3.5 py-2.5 text-sm focus:bg-white focus:border-[#d4af37] focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600">ពាក្យសម្ងាត់ (Password)</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-10 pr-3.5 py-2.5 text-sm focus:bg-white focus:border-[#d4af37] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0b1322] border border-[#d4af37]/50 py-3 text-sm font-bold text-[#fceabb] hover:bg-slate-800 disabled:opacity-50 transition"
          >
            <span>{loading ? 'កំពុងផ្ទៀងផ្ទាត់...' : 'ចូលប្រើប្រព័ន្ធ (Sign In)'}</span>
            <ArrowRight className="h-4 w-4 text-[#d4af37]" />
          </button>
        </form>

        <div className="border-t border-slate-100 pt-4 flex items-center justify-between text-xs">
          <Link
            href="/warranty"
            className="inline-flex items-center gap-1.5 font-semibold text-[#9a6f1d] hover:underline"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>អតិថិជនឆែកធានា (/warranty)</span>
          </Link>
        </div>
      </div>
    </div>
  );
}