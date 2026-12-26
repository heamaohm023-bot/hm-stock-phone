'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { X, Camera } from 'lucide-react';

interface ImeiScannerModalProps {
  onScan: (decodedText: string) => void;
  onClose: () => void;
}

export default function ImeiScannerModal({ onScan, onClose }: ImeiScannerModalProps) {
  const rawId = useId().replace(/:/g, '');
  const elementId = `imei-reader-${rawId}`;
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const closingRef = useRef(false);
  const [error, setError] = useState<string>('');

  async function stopCameraCompletely() {
    if (closingRef.current) return;
    closingRef.current = true;

    const scanner = scannerRef.current;
    scannerRef.current = null;

    if (scanner) {
      try {
        if (scanner.isScanning) {
          await scanner.stop();
        }
      } catch {
        // ignore
      }
      try {
        scanner.clear();
      } catch {
        // ignore
      }
    }

    const container = document.getElementById(elementId);
    if (container) {
      container.querySelectorAll('video').forEach((video) => {
        const mediaStream = video.srcObject as MediaStream | null;
        if (mediaStream) {
          mediaStream.getTracks().forEach((track) => track.stop());
        }
        video.srcObject = null;
      });
      container.innerHTML = '';
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }

  async function handleClose() {
    await stopCameraCompletely();
    onClose();
  }

  useEffect(() => {
    let cancelled = false;
    closingRef.current = false;

    const container = document.getElementById(elementId);
    if (container) {
      container.innerHTML = '';
    }

    const html5QrCode = new Html5Qrcode(elementId, { verbose: false });
    scannerRef.current = html5QrCode;

    async function startScanner() {
      try {
        const devices = await Html5Qrcode.getCameras();
        if (cancelled) return;

        const backCamera =
          devices.find((d) => /back|rear|environment/i.test(d.label)) || devices[0];

        if (!backCamera) {
          setError('រកមិនឃើញកាមេរ៉ានៅលើឧបករណ៍នេះទេ');
          return;
        }

        await html5QrCode.start(
          backCamera.id,
          {
            fps: 10,
            qrbox: { width: 240, height: 130 },
            aspectRatio: 4 / 3,
          },
          async (decodedText) => {
            if (cancelled) return;
            await stopCameraCompletely();
            onScan(decodedText.trim());
          },
          () => {}
        );

        if (!cancelled) {
          const videoEl = document.querySelector(`#${elementId} video`) as HTMLVideoElement | null;
          if (videoEl?.srcObject instanceof MediaStream) {
            streamRef.current = videoEl.srcObject;
          }
        }
      } catch {
        if (!cancelled) {
          setError(
            'មិនអាចបើកកាមេរ៉ាបានទេ សូមពិនិត្យសិទ្ធិអនុញ្ញាតកាមេរ៉ា (Camera Permission) នៅលើ Browser'
          );
        }
      }
    }

    startScanner();

    return () => {
      cancelled = true;
      void stopCameraCompletely();
    };
  }, [elementId, onScan]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-xs">
      <style jsx global>{`
        #${elementId} video {
          width: 100% !important;
          height: 260px !important;
          object-fit: cover !important;
          display: block !important;
        }
        #${elementId} canvas {
          display: none !important;
        }
      `}</style>

      <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Camera className="h-5 w-5 text-[#b88b1e]" />
            <h3 className="font-bold text-[#0b1322] text-base">ស្កេនបាកូដ IMEI</h3>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-hidden rounded-xl border-2 border-[#d4af37]/50 bg-black min-h-[260px] flex items-center justify-center">
          <div id={elementId} className="w-full" />
        </div>

        {error ? (
          <p className="text-xs text-red-600 text-center bg-red-50 rounded-lg p-2.5 border border-red-100">
            {error}
          </p>
        ) : (
          <p className="text-xs text-slate-500 text-center">
            តម្រង់កាមេរ៉ាឱ្យចំបាកូដលេខ <b>IMEI</b> នៅលើប្រអប់ទូរស័ព្ទ
          </p>
        )}

        <button
          type="button"
          onClick={handleClose}
          className="w-full rounded-xl bg-[#0b1322] py-2.5 text-sm font-bold text-[#fceabb] hover:bg-slate-800 transition"
        >
          បិទកាមេរ៉ា
        </button>
      </div>
    </div>
  );
}