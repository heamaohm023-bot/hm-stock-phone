'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { Upload, Copy, Check, ArrowLeft, Image as ImageIcon } from 'lucide-react';

interface TargetOption {
  id: string;
  label: string;
}

export default function AdminMediaPage() {
  const [folder, setFolder] = useState<'models' | 'accessories' | 'banners'>('models');
  const [targetTable, setTargetTable] = useState<'none' | 'models' | 'accessories'>('none');
  const [targetId, setTargetId] = useState('');
  const [options, setOptions] = useState<TargetOption[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    async function loadTargets() {
      setTargetId('');
      if (targetTable === 'none') {
        setOptions([]);
        return;
      }
      if (targetTable === 'models') {
        const { data } = await supabase
          .from('models')
          .select('id, brand, name')
          .order('brand', { ascending: true });
        setOptions(
          (data ?? []).map((m) => ({
            id: m.id,
            label: `${m.brand} ${m.name}`,
          }))
        );
      } else {
        const { data } = await supabase
          .from('accessories')
          .select('id, name')
          .order('name', { ascending: true });
        setOptions(
          (data ?? []).map((a) => ({
            id: a.id,
            label: a.name,
          }))
        );
      }
    }
    loadTargets();
  }, [targetTable]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0] || null;
    setFile(selected);
    setUploadedUrl(null);
    setErrorMsg(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(selected ? URL.createObjectURL(selected) : null);
  }

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      setErrorMsg('សូមជ្រើសរើសរូបភាពជាមុន');
      return;
    }

    setUploading(true);
    setErrorMsg(null);
    setCopied(false);

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;

      const body = new FormData();
      body.append('file', file);
      body.append('folder', folder);
      if (targetTable !== 'none' && targetId) {
        body.append('targetTable', targetTable);
        body.append('targetId', targetId);
      }

      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        body,
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json?.error || 'Upload failed');
      }

      setUploadedUrl(json.publicUrl);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'មានបញ្ហាក្នុងការ Upload');
    } finally {
      setUploading(false);
    }
  }

  async function handleCopy() {
    if (!uploadedUrl) return;
    await navigator.clipboard.writeText(uploadedUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 py-6 px-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0b1322]">Admin Media Upload</h1>
          <p className="text-xs text-slate-500">
            Upload រូបភាពពីក្រោយទៅ Supabase Storage ហើយភ្ជាប់ទៅទំនិញលើ Storefront
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>មើល Storefront</span>
        </Link>
      </div>

      <form
        onSubmit={handleUpload}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Folder ក្នុង Storage
            </label>
            <select
              value={folder}
              onChange={(e) =>
                setFolder(e.target.value as 'models' | 'accessories' | 'banners')
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="models">models (ទូរស័ព្ទ)</option>
              <option value="accessories">accessories (គ្រឿងបន្លាស់)</option>
              <option value="banners">banners (ផ្ទាំងផ្សាយ)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Update `image_url` ក្នុង DB
            </label>
            <select
              value={targetTable}
              onChange={(e) =>
                setTargetTable(e.target.value as 'none' | 'models' | 'accessories')
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="none">មិនបាច់ Update DB (យកតែ URL)</option>
              <option value="models">models (ម៉ូដែលទូរស័ព្ទ)</option>
              <option value="accessories">accessories (គ្រឿងបន្លាស់)</option>
            </select>
          </div>
        </div>

        {targetTable !== 'none' && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              ជ្រើសទំនិញ
            </label>
            <select
              value={targetId}
              onChange={(e) => setTargetId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="">— ជ្រើសរើស —</option>
              {options.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}

        <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 cursor-pointer hover:border-[#d4af37] transition">
          {previewUrl ? (
            <img
              src={previewUrl}
              alt="Preview"
              className="h-44 object-contain rounded-lg"
            />
          ) : (
            <div className="flex flex-col items-center text-slate-400">
              <ImageIcon className="h-8 w-8 mb-1.5" />
              <span className="text-xs font-medium">ចុចជ្រើសរូបភាព (JPG, PNG, WEBP ≤ 5MB)</span>
            </div>
          )}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>

        {errorMsg && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
            {errorMsg}
          </div>
        )}

        <button
          type="submit"
          disabled={uploading || !file}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0b1322] border border-[#d4af37]/50 py-3 text-sm font-bold text-[#fceabb] hover:bg-slate-800 disabled:opacity-50"
        >
          <Upload className="h-4 w-4 text-[#d4af37]" />
          <span>{uploading ? 'កំពុង Upload...' : 'Upload រូបភាព'}</span>
        </button>

        {uploadedUrl && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 space-y-2">
            <p className="text-xs font-bold text-emerald-800">Upload បានជោគជ័យ!</p>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={uploadedUrl}
                className="flex-1 rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-xs font-mono"
              />
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}