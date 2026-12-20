'use client';

import { useEffect, useRef, useState } from 'react';
import { SearchResult } from '@/types';
import { scanCard } from '@/lib/api';
import AddCardSheet from '@/components/AddCardSheet';
import { ChevronLeft, Image as ImageIcon, Zap, HelpCircle } from 'lucide-react';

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
  const probeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const [running, setRunning] = useState(false);
  const [torch, setTorch] = useState(false);
  const [status, setStatus] = useState('Karte in den Rahmen halten');
  const [zoom, setZoom] = useState('1x');
  const [count, setCount] = useState(0);
  const [pendingCard, setPendingCard] = useState<SearchResult | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    start();
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // "Karte richtig im Bild?" – grobe Schärfe-/Kontrastprüfung im Rahmenbereich.
  // Wenn sie passt, zieht sich der Rahmen leicht zusammen (CSS-Transition auf `ready`).
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      const video = videoRef.current;
      if (!video || video.readyState < 2 || !video.videoWidth) return;
      let canvas = probeCanvasRef.current;
      if (!canvas) {
        canvas = document.createElement('canvas');
        canvas.width = 96;
        canvas.height = 128;
        probeCanvasRef.current = canvas;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      // Rahmen-Rechteck (CSS-Pixel) in Video-Pixel umrechnen (object-cover berücksichtigen)
      const vw = video.videoWidth;
      const vh = video.videoHeight;
      const cw = video.clientWidth;
      const ch = video.clientHeight;
      const fr = frameRef.current?.getBoundingClientRect();
      let sx: number;
      let sy: number;
      let sw: number;
      let sh: number;
      if (fr && cw && ch) {
        const scale = Math.max(cw / vw, ch / vh);
        const offX = (cw - vw * scale) / 2;
        const offY = (ch - vh * scale) / 2;
        sx = (fr.left - offX) / scale;
        sy = (fr.top - offY) / scale;
        sw = fr.width / scale;
        sh = fr.height / scale;
      } else {
        sx = vw * 0.1;
        sy = vh * 0.2;
        sw = vw * 0.8;
        sh = vh * 0.5;
      }
      sx = Math.max(0, Math.min(vw - 1, sx));
      sy = Math.max(0, Math.min(vh - 1, sy));
      sw = Math.max(8, Math.min(vw - sx, sw));
      sh = Math.max(8, Math.min(vh - sy, sh));
      try {
        ctx.drawImage(video, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
      } catch {
        return;
      }
      const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const w = canvas.width;
      const h = canvas.height;
      const gray = new Float32Array(w * h);
      let sum = 0;
      for (let i = 0; i < w * h; i++) {
        const g = data[i * 4] * 0.299 + data[i * 4 + 1] * 0.587 + data[i * 4 + 2] * 0.114;
        gray[i] = g;
        sum += g;
      }
      const mean = sum / (w * h);
      let variance = 0;
      for (let i = 0; i < w * h; i++) variance += (gray[i] - mean) ** 2;
      variance /= w * h;
      const std = Math.sqrt(variance);
      // Laplacian-Varianz (Schärfe)
      let lapSum = 0;
      let lapSq = 0;
      let n = 0;
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const i = y * w + x;
          const lap = 4 * gray[i] - gray[i - 1] - gray[i + 1] - gray[i - w] - gray[i + w];
          lapSum += lap;
          lapSq += lap * lap;
          n++;
        }
      }
      const lapMean = lapSum / n;
      const lapVar = lapSq / n - lapMean * lapMean;
      const isReady = lapVar > 130 && std > 26 && mean > 50;
      setReady(isReady);
    }, 350);
    return () => window.clearInterval(timer);
  }, [running]);

  async function applyBestFocus() {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return;
    const caps = track.getCapabilities?.() as (MediaTrackCapabilities & { focusMode?: string[] }) | undefined;
    try {
      if (caps?.focusMode?.includes('continuous')) {
        await track.applyConstraints({ advanced: [{ focusMode: 'continuous' } as unknown as MediaTrackConstraintSet] });
      }
    } catch {
      /* Fokus-Modi nicht unterstützt */
    }
  }

  async function start() {
    try {
      // höhere Auflösung + Autofokus, sonst ist das Kamerabild weich
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
          // @ts-expect-error non-standard constraint (Chrome Android)
          focusMode: 'continuous',
        },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      await applyBestFocus();
      setRunning(true);
      setStatus('Karte in den Rahmen halten');
    } catch (e) {
      const name = e instanceof Error ? e.name : 'unbekannt';
      setStatus(`Kamera nicht verfügbar (${name})`);
    }
  }

  // Tippen aufs Bild: Einzel-Autofokus auslösen (falls unterstützt), danach wieder kontinuierlich
  async function focusHere() {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return;
    const caps = track.getCapabilities?.() as (MediaTrackCapabilities & { focusMode?: string[] }) | undefined;
    try {
      if (caps?.focusMode?.includes('single-shot')) {
        await track.applyConstraints({ advanced: [{ focusMode: 'single-shot' } as unknown as MediaTrackConstraintSet] });
        window.setTimeout(() => {
          applyBestFocus();
        }, 1200);
      }
    } catch {
      /* ignorieren */
    }
  }

  async function recognize(blob: Blob) {
    setStatus('Erkenne Karte …');
    setBusy(true);
    try {
      const result = await scanCard(blob);
      setStatus(`Erkannt: ${result.name} · ${result.set_name}`);
      setCount((c) => c + 1);
      setPendingCard(result);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setStatus(`Fehler: ${msg}`);
    } finally {
      setBusy(false);
    }
  }

  async function snap() {
    const video = videoRef.current;
    if (!video) return;
    // vor dem Auslösen scharf stellen (Einzel-Autofokus), falls das Gerät es kann
    const track = streamRef.current?.getVideoTracks()[0];
    const caps = track?.getCapabilities?.() as (MediaTrackCapabilities & { focusMode?: string[] }) | undefined;
    if (track && caps?.focusMode?.includes('single-shot')) {
      try {
        await track.applyConstraints({ advanced: [{ focusMode: 'single-shot' } as unknown as MediaTrackConstraintSet] });
        await new Promise((r) => window.setTimeout(r, 450));
      } catch {
        /* ignorieren */
      }
    }
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d')?.drawImage(video, 0, 0);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.92),
    );
    applyBestFocus();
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

  const cornerBase =
    'absolute h-12 w-9 border-white/90 transition-colors duration-300';
  const cornerReady = ready ? 'border-primary' : '';

  return (
    <div className="relative h-screen w-full overflow-hidden bg-black">
      {/* Kamera */}
      <video
        ref={videoRef}
        onClick={focusHere}
        playsInline
        muted
        style={{
          transform: `scale(${ZOOM_SCALE[zoom] || 1})`,
          transformOrigin: 'center',
        }}
        className="absolute inset-0 h-full w-full object-cover"
      />

      {/* Topbar: Zurück · Hinweis · Hilfe */}
      <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-3 px-4 pt-4">
        <button
          onClick={onClose}
          aria-label="Schließen"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-black/45 text-white ring-1 ring-white/10 backdrop-blur-sm"
        >
          <ChevronLeft size={22} />
        </button>
        <div className="flex min-w-0 items-center gap-2 rounded-full bg-black/45 px-4 py-2 text-[13px] font-medium text-white ring-1 ring-white/10 backdrop-blur-sm">
          <span
            className={`h-1.5 w-1.5 shrink-0 rounded-full transition-colors ${
              ready ? 'bg-primary' : 'bg-white'
            }`}
          />
          <span className="truncate">{status}</span>
        </div>
        <button
          onClick={() => setShowHelp((v) => !v)}
          aria-label="Hilfe"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-black/45 text-white ring-1 ring-white/10 backdrop-blur-sm"
        >
          <HelpCircle size={20} />
        </button>
      </div>

      {showHelp && (
        <div className="absolute right-4 top-16 z-20 w-64 rounded-2xl bg-black/60 p-4 text-[12px] leading-relaxed text-white ring-1 ring-white/10 backdrop-blur">
          Karte mittig in den Rahmen halten, sodass sie ihn gut ausfüllt. Wird sie als
          scharf und vollständig erkannt, zieht sich der Rahmen etwas zusammen und wird
          türkis. Dann mit dem weißen Knopf auslösen.
        </div>
      )}

      {/* Zoom-Pills */}
      <div className="absolute left-1/2 top-[68px] z-10 flex -translate-x-1/2 gap-1.5">
        {['.6x', '1x', '2x', '3x'].map((z) => (
          <button
            key={z}
            onClick={() => setZoom(z)}
            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 backdrop-blur-sm ${
              zoom === z
                ? 'bg-white text-black ring-white'
                : 'bg-black/40 text-white ring-white/10'
            }`}
          >
            {z}
          </button>
        ))}
      </div>

      {/* Scan-Rahmen: 4 L-Ecken; zieht sich leicht zusammen wenn die Karte passt */}
      <div
        ref={frameRef}
        className={`pointer-events-none absolute left-1/2 top-[42%] aspect-[63/88] w-[88%] -translate-x-1/2 -translate-y-1/2 transition-transform duration-300 ease-out ${
          ready ? 'scale-[0.94]' : 'scale-100'
        }`}
      >
        <span
          className={`${cornerBase} ${cornerReady} left-0 top-0 rounded-tl-2xl border-l-4 border-t-4 ${
            ready ? 'drop-shadow-[0_0_8px_rgba(52,196,164,0.85)]' : ''
          }`}
        />
        <span
          className={`${cornerBase} ${cornerReady} right-0 top-0 rounded-tr-2xl border-r-4 border-t-4 ${
            ready ? 'drop-shadow-[0_0_8px_rgba(52,196,164,0.85)]' : ''
          }`}
        />
        <span
          className={`${cornerBase} ${cornerReady} bottom-0 left-0 rounded-bl-2xl border-b-4 border-l-4 ${
            ready ? 'drop-shadow-[0_0_8px_rgba(52,196,164,0.85)]' : ''
          }`}
        />
        <span
          className={`${cornerBase} ${cornerReady} bottom-0 right-0 rounded-br-2xl border-b-4 border-r-4 ${
            ready ? 'drop-shadow-[0_0_8px_rgba(52,196,164,0.85)]' : ''
          }`}
        />
      </div>

      {!running && (
        <button
          onClick={start}
          className="absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2 rounded-xl bg-primary px-5 py-3 text-[15px] font-bold text-background"
        >
          Kamera starten
        </button>
      )}

      {/* Unterer Bereich: Zähler · Karte/Album · Steuerkapsel */}
      <div className="absolute inset-x-0 bottom-24 z-20 flex flex-col items-center gap-3">
        {count > 0 && (
          <span className="rounded-full bg-black/45 px-3 py-1 text-[11px] font-semibold text-white ring-1 ring-white/10 backdrop-blur-sm">
            {count} gescannt
          </span>
        )}

        <div className="flex items-center rounded-full bg-black/45 p-1 text-[12px] font-semibold ring-1 ring-white/10 backdrop-blur-sm">
          <button
            onClick={() => setStatus('Karte in den Rahmen halten')}
            className="rounded-full bg-white/20 px-4 py-1.5 text-white"
          >
            Karte
          </button>
          <button
            onClick={() => fileRef.current?.click()}
            className="rounded-full px-4 py-1.5 text-white/70"
          >
            Album
          </button>
        </div>

        <div className="flex w-[86%] max-w-md items-center justify-between rounded-full bg-black/45 px-3 py-2.5 ring-1 ring-white/15 backdrop-blur-sm">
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
            className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white"
          >
            <ImageIcon size={20} />
          </button>

          {/* Großer Auslöser */}
          <button
            onClick={snap}
            disabled={busy}
            aria-label="Karte scannen"
            className={`relative flex h-[70px] w-[70px] items-center justify-center rounded-full border-2 border-white/40 transition-transform active:scale-95 ${
              busy ? 'opacity-60' : ''
            }`}
          >
            <span
              className={`block h-[54px] w-[54px] rounded-full transition-colors ${
                ready ? 'bg-primary' : 'bg-white'
              }`}
            />
          </button>

          <button
            onClick={toggleTorch}
            aria-label="Taschenlampe"
            className={`flex h-11 w-11 items-center justify-center rounded-full ${
              torch ? 'bg-[#F5C518] text-black' : 'bg-white/10 text-white'
            }`}
          >
            <Zap size={20} />
          </button>
        </div>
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
