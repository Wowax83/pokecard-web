'use client';

import { useEffect, useRef, useState } from 'react';
import { SearchResult } from '@/types';
import { scanCard } from '@/lib/api';
import AddCardSheet from '@/components/AddCardSheet';
import { X, Image as ImageIcon, Zap, ChevronDown, ChevronRight } from 'lucide-react';

const ZOOM_SCALE: Record<string, number> = {
  '.6x': 0.6,
  '1x': 1,
  '2x': 2,
  '3x': 3,
};

export default function CameraScanner({
  onResult,
  onClose,
}: {
  onResult: (r: SearchResult, opts?: { language?: string; condition?: string; quantity?: number; grade?: string; wishlist?: boolean; edition?: string; purchasePrice?: number }) => void;
  onClose?: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [running, setRunning] = useState(false);
  const [torch, setTorch] = useState(false);
  const [status, setStatus] = useState('Keine gescannten Karten');
  const [zoom, setZoom] = useState('1x');
  const [count, setCount] = useState(0);
  const [pendingCard, setPendingCard] = useState<SearchResult | null>(null);

  useEffect(() => {
    start();
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function start() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setRunning(true);
      setStatus('Karte in den Rahmen halten');
    } catch (e) {
      const name = e instanceof Error ? e.name : 'unbekannt';
      setStatus(`Kamera nicht verfügbar (${name})`);
    }
  }

  async function recognize(blob: Blob) {
    setStatus('Erkenne Karte …');
    try {
      const result = await scanCard(blob);
      setStatus(`Erkannt: ${result.name} · ${result.set_name}`);
      setCount((c) => c + 1);
      setPendingCard(result);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setStatus(`Fehler: ${msg}`);
    }
  }

  async function snap() {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d')?.drawImage(video, 0, 0);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.9),
    );
    if (!blob) {
      setStatus('Fehler: Bild konnte nicht erstellt werden.');
      return;
    }
    await recognize(blob);
  }

  async function toggleTorch() {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return;
    try {
      await track.applyConstraints({ advanced: [{ torch: !torch } as unknown as MediaTrackConstraintSet] });
      setTorch(!torch);
    } catch {
      setStatus('Taschenlampe wird von diesem Gerät nicht unterstützt');
    }
  }

  return (
    <div className="relative h-screen w-full overflow-hidden bg-black">
      {/* Kamera */}
      <video
        ref={videoRef}
        playsInline
        muted
        style={{
          transform: `scale(${ZOOM_SCALE[zoom] || 1})`,
          transformOrigin: 'center',
        }}
        className="absolute inset-0 h-full w-full object-cover"
      />

      {/* Roter Scan-Rahmen */}
      <div className="pointer-events-none absolute left-1/2 top-[40%] h-[42%] w-[80%] -translate-x-1/2 -translate-y-1/2 rounded-3xl border-[3px] border-loss" />

      {/* Topbar */}
      <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-4 pt-4">
        <button
          onClick={onClose}
          aria-label="Schließen"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-black/40 text-white"
        >
          <X size={20} />
        </button>
        <button className="flex items-center gap-2 rounded-full bg-black/40 px-4 py-2 text-[15px] font-semibold text-white">
          Pokémon
          <ChevronDown size={16} className="text-white/70" />
        </button>
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-black/40 text-sm">
          🇩🇪
        </span>
      </div>

      {/* Zoom-Pills */}
      <div className="absolute left-1/2 top-[66%] z-10 flex -translate-x-1/2 gap-2">
        {['.6x', '1x', '2x', '3x'].map((z) => (
          <button
            key={z}
            onClick={() => setZoom(z)}
            className={`rounded-full px-3 py-1.5 text-[13px] font-semibold ${
              zoom === z ? 'bg-[#F5C518] text-black' : 'bg-black/40 text-white'
            }`}
          >
            {z}
          </button>
        ))}
      </div>

      {/* Status-Box */}
      {!running && (
        <button
          onClick={start}
          className="absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 rounded-xl bg-primary px-5 py-3 text-[15px] font-bold text-background"
        >
          Kamera starten
        </button>
      )}
      <div className="absolute inset-x-4 top-[72%] z-10 rounded-xl bg-black/50 px-4 py-3 text-center text-sm text-white">
        {status}
      </div>

      {/* Untere Leiste */}
      <div className="absolute inset-x-0 bottom-24 z-10 flex items-center justify-between px-4">
        <div className="flex gap-3">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) recognize(f);
              e.target.value = '';
            }}
          />
          <button
            onClick={() => fileRef.current?.click()}
            aria-label="Foto auswählen"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-black/40 text-white"
          >
            <ImageIcon size={20} />
          </button>
          <button
            onClick={toggleTorch}
            aria-label="Taschenlampe"
            className={`flex h-11 w-11 items-center justify-center rounded-full ${
              torch ? 'bg-[#F5C518] text-black' : 'bg-black/40 text-white'
            }`}
          >
            <Zap size={20} />
          </button>
        </div>
        <button
          onClick={snap}
          className="flex items-center gap-2 rounded-full bg-[#F5C518] px-4 py-2.5 text-sm font-bold text-black"
        >
          {count} Karten
          <ChevronRight size={16} />
        </button>
      </div>
      {pendingCard && (
        <AddCardSheet
          card={pendingCard}
          onClose={() => setPendingCard(null)}
          onConfirm={(opts) => {
            onResult(pendingCard, opts);
            setPendingCard(null);
          }}
        />
      )}
    </div>
  );
}
