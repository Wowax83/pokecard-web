'use client';

import { useEffect, useRef, useState } from 'react';
import { SearchResult } from '@/types';
import { scanCard } from '@/lib/api';
import AddCardSheet from '@/components/AddCardSheet';
import { ChevronLeft, History, Image as ImageIcon, Zap, HelpCircle } from 'lucide-react';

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
  onResult: (r: SearchResult, opts?: { language?: string; condition?: string; quantity?: number; grade?: string; wishlist?: boolean; edition?: string; purchasePrice?: number; sealed?: boolean }) => void;
  onClose?: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const probingRef = useRef(false);
  const lastProbeRef = useRef(0);
  const lastAutoMatchRef = useRef<{ id: string; at: number } | null>(null);
  const [running, setRunning] = useState(false);
  const [torch, setTorch] = useState(false);
  const [status, setStatus] = useState('Karte in den Rahmen halten');
  const [zoom, setZoom] = useState('1x');
  const [count, setCount] = useState(0);
  const [pendingCard, setPendingCard] = useState<SearchResult | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [shotUrl, setShotUrl] = useState<string | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  type ScanEntry = {
    ts: number;
    card: SearchResult;
    opts?: { language?: string; condition?: string; quantity?: number; grade?: string; wishlist?: boolean; edition?: string; purchasePrice?: number; sealed?: boolean };
  };
  const HIST_KEY = 'pokecard_scan_history';
  const [historyOpen, setHistoryOpen] = useState(false);
  const [history, setHistory] = useState<ScanEntry[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(HIST_KEY);
      if (raw) setHistory(JSON.parse(raw));
    } catch {
      /* ignore */
    }
  }, []);

  const pushHistory = (card: SearchResult, opts?: ScanEntry['opts']) => {
    setHistory((prev) => {
      const next = [{ ts: Date.now(), card, opts }, ...prev.filter((e) => e.card.id !== card.id)].slice(0, 20);
      try {
        localStorage.setItem(HIST_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  useEffect(() => {
    start();
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Automatischer Scan: alle ~1,5 s einen verkleinerten Ausschnitt aus dem Rahmen an
  // /api/scan schicken. Treffer → Rahmen zieht sich zusammen (ready) und der Vorschlag
  // mit Bild öffnet sich. (Vorherige Schärfe-Heuristik war auf texturiertem Hintergrund
  // unzuverlässig — jetzt entscheidet die echte Erkennung.)
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(async () => {
      if (probingRef.current || busy || pendingCard) return;
      if (Date.now() - lastProbeRef.current < 500) return;
      const video = videoRef.current;
      if (!video || video.readyState < 2 || !video.videoWidth) return;
      lastProbeRef.current = Date.now();
      probingRef.current = true;
      try {
        const blob = await grabBlob(1000, 0.82, true);
        if (!blob) return;
        const result = await scanCard(blob);
        const now = Date.now();
        const conf = result.confidence ?? 0;
        const prev = lastAutoMatchRef.current;
        // Unsichere Treffer (< 0.85) müssen sich kurz bestätigen (2× gleiche Karte),
        // damit zufällige Fehltreffer (Boden/Textur) nicht den Vorschlag öffnen.
        const confirmed = conf >= 0.8 || (!!prev && prev.id === result.id && now - prev.at < 8000);
        lastAutoMatchRef.current = { id: result.id, at: now };
        if (confirmed) {
          lastAutoMatchRef.current = null;
          setReady(true);
          setStatus(`Erkannt: ${result.name} · ${result.set_name}`);
          setCount((c) => c + 1);
          setPendingCard(result);
        }
      } catch {
        lastAutoMatchRef.current = null;
        setReady(false);
      } finally {
        probingRef.current = false;
      }
    }, 250);
    return () => window.clearInterval(timer);
  }, [running, busy, pendingCard]);

  function grabBlob(maxWidth: number, quality: number, cropToFrame: boolean): Promise<Blob | null> {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return Promise.resolve(null);
    const canvas = document.createElement('canvas');
    let sx = 0;
    let sy = 0;
    let sw = video.videoWidth;
    let sh = video.videoHeight;
    if (cropToFrame) {
      const fr = frameRef.current?.getBoundingClientRect();
      const cw = video.clientWidth;
      const ch = video.clientHeight;
      if (fr && cw && ch) {
        const scale = Math.max(cw / video.videoWidth, ch / video.videoHeight);
        const offX = (cw - video.videoWidth * scale) / 2;
        const offY = (ch - video.videoHeight * scale) / 2;
        const vx = (fr.left - offX) / scale;
        const vy = (fr.top - offY) / scale;
        const vw = fr.width / scale;
        const vh = fr.height / scale;
        const padx = vw * 0.1;
        const padTop = vh * 0.42; // Slab-Label sitzt oft über dem Rahmen
        const padBottom = vh * 0.1;
        sx = Math.max(0, vx - padx);
        sy = Math.max(0, vy - padTop);
        sw = Math.max(8, Math.min(video.videoWidth - sx, vw + 2 * padx));
        sh = Math.max(8, Math.min(video.videoHeight - sy, vh + padTop + padBottom));
      }
    }
    const ratio = Math.min(1, maxWidth / sw);
    canvas.width = Math.max(1, Math.round(sw * ratio));
    canvas.height = Math.max(1, Math.round(sh * ratio));
    canvas.getContext('2d')?.drawImage(video, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
    return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
  }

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

  async function takePhoto(): Promise<Blob | null> {
    // Wenn der Browser ImageCapture kann: echtes Foto in voller Kamera-Auflösung statt Videoframe
    const track = streamRef.current?.getVideoTracks()[0];
    try {
      const w = window as unknown as { ImageCapture?: new (t: MediaStreamTrack) => { takePhoto: () => Promise<Blob> } };
      if (track && w.ImageCapture) {
        const ic = new w.ImageCapture(track);
        const blob = await ic.takePhoto();
        if (blob && blob.size > 0) return blob;
      }
    } catch {
      /* ImageCapture nicht verfügbar/erlaubt → Videoframe-Fallback */
    }
    return grabBlob(1920, 0.92, false);
  }

  function clearShot() {
    setShotUrl((u) => {
      if (u) URL.revokeObjectURL(u);
      return null;
    });
  }

  useEffect(() => {
    if (pendingCard) clearShot();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingCard]);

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
    setStatus('Foto wird aufgenommen …');
    const blob = await takePhoto();
    applyBestFocus();
    if (!blob) {
      setStatus('Fehler: Bild konnte nicht erstellt werden.');
      return;
    }
    // Aufnahme während der Analyse anzeigen
    const url = URL.createObjectURL(blob);
    setShotUrl((old) => {
      if (old) URL.revokeObjectURL(old);
      return url;
    });
    await recognize(blob);
    // Kein Treffer → Bild nach kurzer Zeit ausblenden (bei Treffer schließt das Sheet es)
    window.setTimeout(() => {
      setShotUrl((u) => {
        if (u === url) {
          URL.revokeObjectURL(u);
          return null;
        }
        return u;
      });
    }, 2000);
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
        <div className="flex shrink-0 items-center gap-2">
          <button
            onClick={() => setHistoryOpen(true)}
            aria-label="Scan-Verlauf"
            className="relative flex h-10 w-10 items-center justify-center rounded-full bg-black/45 text-white ring-1 ring-white/10 backdrop-blur-sm"
          >
            <History size={20} />
            {history.length > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-primary px-1 text-[9px] font-extrabold text-black">
                {history.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setShowHelp((v) => !v)}
            aria-label="Hilfe"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-black/45 text-white ring-1 ring-white/10 backdrop-blur-sm"
          >
            <HelpCircle size={20} />
          </button>
        </div>
      </div>

      {historyOpen && (
        <div
          className="absolute inset-0 z-40 flex items-end justify-center bg-black/60 md:items-center"
          onClick={() => setHistoryOpen(false)}
        >
          <div
            className="max-h-[70vh] w-full max-w-md overflow-y-auto rounded-t-3xl border-t border-primary/25 bg-gradient-to-b from-[#0a1526]/98 to-[#050a14]/98 px-5 pb-7 pt-3 text-foreground shadow-[0_-18px_50px_-12px_rgba(46,230,214,0.25)] backdrop-blur-2xl md:max-h-[80vh] md:rounded-3xl md:border md:border-primary/25"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-surface-light" />
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-bold">Zuletzt gescannt</h2>
              <button
                onClick={() => setHistoryOpen(false)}
                className="rounded-full bg-surface-light px-3 py-1.5 text-xs font-bold text-dim"
              >
                Schließen
              </button>
            </div>
            {history.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-edge py-6 text-center text-xs text-dim">
                Noch keine Scans – die zuletzt erkannten Karten erscheinen hier (max. 20, nur auf diesem Gerät).
              </div>
            ) : (
              <div className="space-y-2">
                {history.map((h) => (
                  <button
                    key={`${h.card.id}-${h.ts}`}
                    onClick={() => {
                      setHistoryOpen(false);
                      onResult(h.card, h.opts);
                    }}
                    className="flex w-full items-center gap-3 rounded-xl border border-edge bg-surface px-3 py-2 text-left active:scale-[0.99]"
                  >
                    {h.card.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={h.card.image_url}
                        alt={h.card.name}
                        className="h-14 w-10 shrink-0 rounded bg-background object-contain"
                      />
                    ) : (
                      <span className="flex h-14 w-10 shrink-0 items-center justify-center rounded bg-background text-[9px] text-dim">
                        —
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold">{h.card.name}</span>
                      <span className="block truncate text-[11px] text-dim">
                        {h.card.set_name} {h.card.number ? `· ${h.card.number}` : ''} ·{' '}
                        {new Date(h.ts).toLocaleString('de-DE', {
                          day: '2-digit',
                          month: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {showHelp && (
        <div className="absolute right-4 top-16 z-20 w-64 rounded-2xl bg-black/60 p-4 text-[12px] leading-relaxed text-white ring-1 ring-white/10 backdrop-blur">
          Karte mittig in den Rahmen halten, sodass sie ihn gut ausfüllt. Bei gegradeten Karten
          darf das Slab-Label über dem Rahmen liegen (wird mitgelesen). Die App erkennt
          automatisch: Rahmen zieht sich kurz zusammen, dann öffnet sich der Vorschlag mit Bild.
          Der weiße Knopf geht auch manuell.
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

      {/* Aufgenommenes Foto während der Analyse */}
      {shotUrl && (
        <div className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-black/70 p-6 backdrop-blur-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={shotUrl}
            alt="Aufnahme"
            className="max-h-[62%] max-w-full rounded-2xl border border-white/20 object-contain shadow-2xl"
          />
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            Wird analysiert …
          </div>
        </div>
      )}

      {pendingCard && (
        <AddCardSheet
          card={pendingCard}
          onClose={() => {
            setPendingCard(null);
            setReady(false);
            lastProbeRef.current = Date.now() + 1500;
          }}
          onConfirm={(opts) => {
            pushHistory(pendingCard, opts);
            onResult(pendingCard, opts);
            setPendingCard(null);
            setReady(false);
            lastProbeRef.current = Date.now() + 1500;
          }}
        />
      )}
    </div>
  );
}