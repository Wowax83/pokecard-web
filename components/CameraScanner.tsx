'use client';

import { useEffect, useRef, useState } from 'react';
import { SearchResult } from '@/types';
import { scanCard, scanMulti, fmtEur, type MultiScanItem } from '@/lib/api';
import { enqueueScan, flushScanQueue, getQueuedScanCount } from '@/lib/scanQueue';
import AddCardSheet from '@/components/AddCardSheet';

// Kamera-Stream über Tab-Wechsel hinweg behalten: Berechtigung muss dann nur einmal
// erteilt werden (bis die App/Seite geschlossen wird).
let cachedCameraStream: MediaStream | null = null;
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', () => {
    cachedCameraStream?.getTracks().forEach((t) => t.stop());
    cachedCameraStream = null;
  });
}
import { useLanguage } from '@/lib/i18n';
import { X, ChevronLeft, History, Image as ImageIcon, Zap, HelpCircle, Heart, Plus } from 'lucide-react';

const ZOOM_SCALE: Record<string, number> = {
  '.6x': 0.6,
  '1x': 1,
  '2x': 2,
  '3x': 3,
};

export default function CameraScanner({
  onResult,
  onAddMany,
  onClose,
  scanOverride,
  scanMultiOverride,
  queueTcg = 'pokemon',
}: {
  onResult: (r: SearchResult, opts?: { language?: string; condition?: string; quantity?: number; grade?: string; wishlist?: boolean; edition?: string; variant?: string; stamp?: string; purchasePrice?: number; sealed?: boolean }) => void;
  onAddMany?: (
    items: { card: SearchResult; opts?: { language?: string; condition?: string; quantity?: number; grade?: string; wishlist?: boolean; edition?: string; variant?: string; stamp?: string; purchasePrice?: number; sealed?: boolean } }[],
  ) => Promise<void> | void;
  onClose?: () => void;
  scanOverride?: (blob: Blob) => Promise<SearchResult>;
  scanMultiOverride?: (blob: Blob) => Promise<{ cards: MultiScanItem[]; detected: number }>;
  queueTcg?: 'pokemon' | 'op' | 'mtg';
}) {
  const { tr } = useLanguage();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const probingRef = useRef(false);
  const lastProbeRef = useRef(0);
  const lastAutoMatchRef = useRef<{ id: string; at: number } | null>(null);
  const autoHitsRef = useRef<{ id: string; count: number; firstAt: number; lastAt: number } | null>(null);
  const readyTimerRef = useRef<number | null>(null);
  const [running, setRunning] = useState(false);
  const [torch, setTorch] = useState(false);
  const [status, setStatus] = useState(tr(tr("Karte in den Rahmen halten")));
  const [zoom, setZoom] = useState('1x');
  const [count, setCount] = useState(0);
  const [pendingCard, setPendingCard] = useState<SearchResult | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [shotUrl, setShotUrl] = useState<string | null>(null);
  const [scanProgress, setScanProgress] = useState(0);
  const [autoBusy, setAutoBusy] = useState(false);
  const [autoCardSeen, setAutoCardSeen] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  type ScanEntry = {
    ts: number;
    card: SearchResult;
    opts?: { language?: string; condition?: string; quantity?: number; grade?: string; wishlist?: boolean; edition?: string; purchasePrice?: number; sealed?: boolean };
  };
  const HIST_KEY = 'pokecard_scan_history';
  const [historyOpen, setHistoryOpen] = useState(false);
  const [history, setHistory] = useState<ScanEntry[]>([]);

  // Mehrere Karten scannen (Binder/Stapel)
  const rootRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<'single' | 'multi'>('single');
  const [multiItems, setMultiItems] = useState<MultiScanItem[]>([]);
  const [multiBusy, setMultiBusy] = useState(false);
  const [multiAdding, setMultiAdding] = useState(false);
  const [multiOverview, setMultiOverview] = useState(false);
  const [multiFast, setMultiFast] = useState(false);
  const [multiPicks, setMultiPicks] = useState<Record<string, { sel: boolean; cond: string; lang: string }>>({});
  const [multiSel, setMultiSel] = useState<MultiScanItem | null>(null);
  const [multiPct, setMultiPct] = useState<100 | 90 | 80 | 70>(100);
  const multiRef = useRef(false);
  const multiPausedRef = useRef(false);
  const multiLastRef = useRef(0);
  const [multiInfo, setMultiInfo] = useState('');
  const [offlineCount, setOfflineCount] = useState(0);

  const withScanTimeout = <T,>(p: Promise<T>, ms: number): Promise<T> =>
    new Promise<T>((resolve, reject) => {
      const t = window.setTimeout(() => reject(new Error('Scan dauert zu lange – bitte ruhiger halten und erneut versuchen')), ms);
      p.then((v) => { window.clearTimeout(t); resolve(v); },
             (e) => { window.clearTimeout(t); reject(e); });
    });

  useEffect(() => {
    multiPausedRef.current = !!multiSel || !!pendingCard || !!shotUrl;
  }, [multiSel, pendingCard, shotUrl]);

  // Fortschritt während der Analyse (Kreis): 8 % → 92 %, Abschluss bei Ergebnis
  useEffect(() => {
    if (!shotUrl && !autoBusy) return;
    setScanProgress(8);
    const iv = window.setInterval(() => {
      setScanProgress((p) => (p >= 92 ? 92 : Math.min(92, p + 3 + Math.round(Math.random() * 5))));
    }, 170);
    return () => window.clearInterval(iv);
  }, [shotUrl, autoBusy]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(HIST_KEY);
      if (raw) setHistory(JSON.parse(raw));
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    let alive = true;
    const refreshCount = async () => {
      const n = await getQueuedScanCount();
      if (alive) setOfflineCount(n);
    };
    const flush = async () => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      const r = await flushScanQueue(queueTcg);
      if (!alive) return;
      setOfflineCount(r.remaining);
      if (r.single.length > 0) {
        const last = r.single[r.single.length - 1];
        setPendingCard(last);
        setStatus(`${tr("Offline-Scan nachgeholt:")} ${last.name} · ${last.set_name}`);
      }
      if (r.multi.length > 0) {
        const merged = r.multi.flat();
        if (merged.length > 0) {
          setMultiItems((prev) => [...merged, ...prev.filter((x) => !merged.some((m) => m.card.id === x.card.id))]);
          setMultiInfo(`${merged.length} ${merged.length === 1 ? 'Karte' : 'Karten'} aus Offline-Warteschlange erkannt`);
        }
      }
    };
    refreshCount();
    flush();
    window.addEventListener('online', flush);
    return () => {
      alive = false;
      window.removeEventListener('online', flush);
    };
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
      // Stream bewusst nicht stoppen → beim nächsten Öffnen keine erneute Kamera-Freigabe nötig
      if (videoRef.current) {
        try { videoRef.current.srcObject = null; } catch { /* ignore */ }
      }
      streamRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Automatischer Scan: alle ~1,5 s einen verkleinerten Ausschnitt aus dem Rahmen an
  // /api/scan schicken. Treffer → Rahmen zieht sich zusammen (ready) und der Vorschlag
  // mit Bild öffnet sich. (Vorherige Schärfe-Heuristik war auf texturiertem Hintergrund
  // unzuverlässig — jetzt entscheidet die echte Erkennung.)
  useEffect(() => {
    if (!running || mode !== 'single') return;
    const timer = window.setInterval(async () => {
      if (probingRef.current || busy || pendingCard) return;
      if (Date.now() - lastProbeRef.current < 300) return;
      const video = videoRef.current;
      if (!video || video.readyState < 2 || !video.videoWidth) return;
      lastProbeRef.current = Date.now();
      probingRef.current = true;
      setAutoBusy(true);
      try {
        const blob = await grabBlob(900, 0.78, true);
        if (!blob) return;
        const result = await withScanTimeout(scanOverride ? scanOverride(blob) : scanCard(blob), 15000);
        const now = Date.now();
        setAutoCardSeen(true);
        const conf = result.confidence ?? 0;
        // Stabilisator: gleiche Karte muss über mehrere Proben stabil erkannt werden
        // (2× mit guter Konfidenz ≥ 0,72 ODER 3× mit ≥ 0,6), statt sofort beim ersten Treffer.
        const h = autoHitsRef.current;
        const same = !!h && h.id === result.id && now - h.lastAt < 7000;
        const hits = same ? h!.count + 1 : 1;
        const firstAt = same ? h!.firstAt : now;
        autoHitsRef.current = { id: result.id, count: hits, firstAt, lastAt: now };
        const stableEnough = now - firstAt >= 1200;
        // 2× gleiche Karte mit guter Konfidenz und mindestens 1,2 s stabil (nicht zu empfindlich, nicht zu träge)
        const confirmed = hits >= 2 && conf >= 0.78 && stableEnough;
        if (confirmed) {
          autoHitsRef.current = null;
          if (readyTimerRef.current) { window.clearTimeout(readyTimerRef.current); readyTimerRef.current = null; }
          setScanProgress(100);
          setAutoBusy(false);
          setReady(true);
          setStatus(`${tr("Erkannt:")} ${result.name} · ${result.set_name}`);
          setCount((c) => c + 1);
          setPendingCard(result);
        }
      } catch {
        lastAutoMatchRef.current = null;
        // Rahmen nicht sofort zurücksetzen (verhindert Flackern bei einem Fehlversuch)
        if (readyTimerRef.current) window.clearTimeout(readyTimerRef.current);
        readyTimerRef.current = window.setTimeout(() => {
          setReady(false);
          setAutoCardSeen(false);
          autoHitsRef.current = null;
        }, 1200);
        setScanProgress(0);
      } finally {
        probingRef.current = false;
        setAutoBusy(false);
      }
    }, 220);
    return () => window.clearInterval(timer);
  }, [running, busy, pendingCard, mode]);

  async function runMulti(manual = false) {
    if (multiRef.current) return;
    if (!manual && multiPausedRef.current) return;
    if (!manual && Date.now() - multiLastRef.current < 1200) return;
    const video = videoRef.current;
    if (!video || video.readyState < 2 || !video.videoWidth) return;
    multiRef.current = true;
    multiLastRef.current = Date.now();
    if (manual) setMultiBusy(true);
    let blob: Blob | null = null;
    try {
      blob = manual ? await grabBlob(2200, 0.92, false) : await grabBlob(1800, 0.9, false);
      if (!blob) return;
      const res = await withScanTimeout(scanMultiOverride ? scanMultiOverride(blob) : scanMulti(blob, multiFast), 25000);
      let items = res.cards || [];
      if (!manual && items.length < 2) {
        // Im Auto-Modus keine Einzelkarten übernehmen: sonst pausiert der Scan nach der
        // ersten zufälligen Karte und die restliche Binder-Seite wird nie erfasst.
        items = [];
      }
      if (items.length > 0 || manual) {
        setMultiItems(items);
        setMultiInfo(
          items.length > 0
            ? `${items.length} ${items.length === 1 ? 'Karte' : 'Karten'} erkannt`
            : 'Keine Karten erkannt – Binder näher/ruhiger halten',
        );
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      const offline = (typeof navigator !== 'undefined' && navigator.onLine === false) || /fetch|network|offline|timeout/i.test(msg);
      if (manual && offline && blob) {
        try {
          await enqueueScan('multi', blob, queueTcg);
          setOfflineCount(await getQueuedScanCount());
          setMultiInfo(tr(tr("Offline – Binder-Scan gespeichert, wird automatisch nachgeholt")));
          return;
        } catch {
          /* Queue nicht verfügbar → normaler Fehler */
        }
      }
      if (manual) setMultiInfo(msg || tr(tr("Scan fehlgeschlagen")));
    } finally {
      multiRef.current = false;
      if (manual) setMultiBusy(false);
    }
  }

  useEffect(() => {
    if (!running || mode !== 'multi' || multiItems.length > 0 || multiOverview) return;
    const timer = window.setInterval(() => {
      runMulti(false);
    }, 2200);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, mode, multiItems.length]);

  function mapBox(box: [number, number, number, number]) {
    const v = videoRef.current;
    const root = rootRef.current;
    if (!v || !root || !v.videoWidth) return null;
    const rw = root.clientWidth;
    const rh = root.clientHeight;
    const s = Math.max(rw / v.videoWidth, rh / v.videoHeight);
    const dw = v.videoWidth * s;
    const dh = v.videoHeight * s;
    const ox = (rw - dw) / 2;
    const oy = (rh - dh) / 2;
    const [x, y, w, h] = box;
    return { left: ox + x * dw, top: oy + y * dh, width: w * dw, height: h * dh };
  }

  function switchMode(m: 'single' | 'multi') {
    setMode(m);
    setReady(false);
    clearShot();
    setAutoBusy(false);
    setAutoCardSeen(false);
    setScanProgress(0);
    setBusy(false);
    setMultiOverview(false);
    autoHitsRef.current = null;
    setMultiItems([]);
    setMultiSel(null);
    setMultiInfo('');
    setZoom('1x');
    lastProbeRef.current = Date.now() + (m === 'multi' ? 0 : 600);
    if (m === 'multi') {
      setStatus(tr(tr("Binder-Seite (9 Karten) ins Bild halten")));
      window.setTimeout(() => runMulti(true), 350);
    } else {
      setStatus(tr(tr("Karte in den Rahmen halten")));
    }
  }

  function detectedLang(card: MultiScanItem['card']): string {
    const h = card.scan_hints || {};
    const raw = (h.language || card.lang || 'de').toString().toLowerCase();
    if (raw === 'en') return 'EN';
    if (raw === 'ja' || raw === 'jp') return 'JP';
    if (raw === 'ko' || raw === 'kr') return 'KR';
    if (raw === 'zh-cn' || raw === 'cn') return 'CN';
    if (raw === 'zh-tw' || raw === 'tw') return 'TW';
    return 'DE';
  }

  async function addMultiSelection(selected: { it: MultiScanItem; cond: string; lang: string }[]) {
    if (!onAddMany || selected.length === 0 || multiAdding) return;
    setMultiAdding(true);
    try {
      const payload = selected.map(({ it, cond, lang }) => {
        const h = it.card.scan_hints || {};
        return {
          card: it.card,
          opts: {
            language: lang,
            condition: cond,
            quantity: 1,
            grade: '',
            variant: h.variant || '',
            edition: h.edition || (h.first_edition ? '1st' : ''),
            stamp: h.stamp || (h.promo_stamp?.present ? 'promo' : ''),
          },
        };
      });
      await onAddMany(payload);
      setMultiItems([]);
      setMultiOverview(false);
      setMultiInfo(`${payload.length} Karten hinzugefügt`);
    } catch (e) {
      setMultiInfo(e instanceof Error ? e.message : tr(tr("Hinzufügen fehlgeschlagen")));
    } finally {
      setMultiAdding(false);
    }
  }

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
      let stream = cachedCameraStream;
      if (!stream || !stream.getVideoTracks().some((t) => t.readyState === 'live')) {
      // höhere Auflösung + Autofokus, sonst ist das Kamerabild weich
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
          // @ts-expect-error non-standard constraint (Chrome Android)
          focusMode: 'continuous',
        },
      });
      cachedCameraStream = stream;
      }
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      await applyBestFocus();
      setRunning(true);
      setStatus(tr(tr("Karte in den Rahmen halten")));
    } catch (e) {
      const name = e instanceof Error ? e.name : 'unbekannt';
      setStatus(name === 'NotAllowedError' ? 'Kamera-Zugriff im Browser erlauben (einmalig)' : `Kamera nicht verfügbar (${name})`);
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
    setStatus(tr(tr("Erkenne Karte …")));
    setBusy(true);
    try {
      const result = await withScanTimeout(scanOverride ? scanOverride(blob) : scanCard(blob), 20000);
      setStatus(`${tr("Erkannt:")} ${result.name} · ${result.set_name}`);
      setCount((c) => c + 1);
      setPendingCard(result);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      const offline = (typeof navigator !== 'undefined' && navigator.onLine === false) || /fetch|network|offline|timeout/i.test(msg);
      if (offline) {
        try {
          await enqueueScan('single', blob, queueTcg);
          setOfflineCount(await getQueuedScanCount());
          setStatus(tr(tr("Offline – Scan gespeichert, wird automatisch nachgeholt")));
          return;
        } catch {
          /* Queue nicht verfügbar → normaler Fehler */
        }
      }
      setStatus(`Fehler: ${msg}`);
    } finally {
      setBusy(false);
    }
  }

  function clearShot() {
    setShotUrl((u) => {
      if (u) URL.revokeObjectURL(u);
      return null;
    });
  }

  // Kamera aus, solange die Auswahl-Übersicht offen ist (kein Hintergrund-Kamerabild nötig)
  useEffect(() => {
    if (multiOverview) {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      cachedCameraStream = null;
      if (videoRef.current) {
        try { videoRef.current.srcObject = null; } catch { /* ignore */ }
      }
    } else if (running) {
      start();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [multiOverview]);

  useEffect(() => {
    const next: Record<string, { sel: boolean; cond: string; lang: string }> = {};
    multiItems.forEach((it, i) => {
      const k = `${it.card.id}-${i}`;
      next[k] = { sel: true, cond: 'NM', lang: detectedLang(it.card) };
    });
    setMultiPicks(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [multiItems]);

  useEffect(() => {
    if (pendingCard) { setAutoBusy(false); setAutoCardSeen(false); clearShot(); }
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
    setStatus(tr(tr("Foto wird aufgenommen …")));
    const blob = await grabBlob(1400, 0.9, true);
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
      setStatus(tr(tr("Taschenlampe wird von diesem Gerät nicht unterstützt")));
    }
  }

  const cornerBase =
    'absolute h-12 w-9 border-white/90 transition-colors duration-300';
  const cornerReady = ready ? 'border-primary' : '';

  return (
    <div ref={rootRef} className="fixed inset-0 z-[60] h-[100dvh] w-full touch-none select-none overflow-hidden overscroll-none bg-black">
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
      <div className="absolute inset-x-0 top-0 z-20 flex items-center gap-2 px-3 pt-4">
        <button
          onClick={onClose}
          aria-label={tr("Schließen")}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-black/45 text-white ring-1 ring-white/10 backdrop-blur-sm"
        >
          <ChevronLeft size={22} />
        </button>
        <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden rounded-full bg-black/45 px-3 py-2 text-[12px] font-medium text-white ring-1 ring-white/10 backdrop-blur-sm">
          <span
            className={`h-1.5 w-1.5 shrink-0 rounded-full transition-colors ${
              ready ? 'bg-primary' : 'bg-white'
            }`}
          />
          <span className="truncate">{status}</span>
          {offlineCount > 0 && (
            <span className="ml-auto shrink-0 rounded-full bg-amber-400/15 px-2 py-0.5 text-[9px] font-extrabold text-amber-300">
              Offline: {offlineCount}
            </span>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            onClick={() => setHistoryOpen(true)}
            aria-label={tr("Scan-Verlauf")}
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
            aria-label={tr("Hilfe")}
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
            className="max-h-[70vh] w-full max-w-md overscroll-y-contain overflow-y-auto rounded-t-3xl border-t border-primary/25 bg-gradient-to-b from-[#0a1526]/98 to-[#050a14]/98 px-5 pb-7 pt-3 text-foreground shadow-[0_-18px_50px_-12px_rgba(46,230,214,0.25)] backdrop-blur-2xl md:max-h-[80vh] md:rounded-3xl md:border md:border-primary/25"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-surface-light" />
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-bold">{tr("Zuletzt gescannt")}</h2>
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
      {mode === 'single' && (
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
      )}

      {/* Scan-Rahmen: 4 L-Ecken; zieht sich leicht zusammen wenn die Karte passt */}
      <div
        ref={frameRef}
        style={{ display: mode === 'multi' ? 'none' : undefined }}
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

      {mode === 'multi' && (
        <div className="absolute inset-x-0 top-[64px] z-20 flex justify-center px-3">
          <div className="flex items-center rounded-full border border-white/15 bg-black/60 p-1 text-[11px] font-bold text-white backdrop-blur-md">
            <button
              onClick={() => { if (multiFast) { setMultiFast(false); setMultiItems([]); setMultiInfo(''); multiLastRef.current = 0; } }}
              className={`rounded-full px-3 py-1.5 transition ${!multiFast ? 'bg-emerald-500 text-black shadow' : 'text-white/65'}`}
            >
              Binder · genau
            </button>
            <button
              onClick={() => { if (!multiFast) { setMultiFast(true); setMultiItems([]); setMultiInfo(''); multiLastRef.current = 0; } }}
              className={`rounded-full px-3 py-1.5 transition ${multiFast ? 'bg-amber-400 text-black shadow' : 'text-white/65'}`}
            >
              Messe · schnell
            </button>
          </div>
        </div>
      )}

      {/* Multi-Overlay: grüne Boxen + Preis/Name */}
      {mode === 'multi' && multiItems.length > 0 && (
        <div className="pointer-events-none absolute inset-0 z-10">
          {multiItems.map((it, i) => {
            const st = mapBox(it.box);
            if (!st) return null;
            return (
              <button
                key={`${it.card.id}-${i}`}
                onClick={() => {
                  setMultiSel(it);
                  setMultiPct(100);
                }}
                style={st}
                className="pointer-events-auto absolute rounded-xl border-2 border-emerald-400/90 bg-emerald-400/[0.07] shadow-[0_0_18px_-4px_rgba(16,185,129,0.9)]"
              >
                <span className="absolute inset-x-1 bottom-1 flex items-center justify-between gap-1 rounded-md bg-black/80 px-1.5 py-0.5 text-[10px] font-extrabold leading-tight text-white backdrop-blur-sm">
                  <span className="truncate">{it.card.name}</span>
                  <span className="shrink-0 text-emerald-300">
                    {it.card.price_eur > 0 ? fmtEur(it.card.price_eur) : '—'}
                  </span>
                </span>
                {it.owned > 0 && (
                  <span className="absolute right-1 top-1 rounded-full bg-emerald-500 px-1.5 py-0.5 text-[8px] font-extrabold text-black">
                    {it.owned}×
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {multiInfo && mode === 'multi' && (
        <div className="pointer-events-none absolute inset-x-0 top-[112px] z-10 flex flex-col items-center gap-2">
          <div className="pointer-events-auto flex items-center gap-1.5 rounded-full bg-black/60 p-1 pl-3 text-[11px] font-semibold text-white ring-1 ring-white/10 backdrop-blur-sm">
            <span>{multiInfo}</span>
            {multiItems.length > 0 && (
              <button
                onClick={() => {
                  setMultiItems([]);
                  setMultiInfo('');
                  setMultiOverview(false);
                  multiLastRef.current = 0;
                  setReady(false);
                }}
                className="rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-bold text-white"
              >
                Neu scannen
              </button>
            )}
          </div>

        </div>
      )}

      {!running && (
        <button
          onClick={start}
          className="absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2 rounded-xl bg-primary px-5 py-3 text-[15px] font-bold text-background"
        >
          Kamera starten
        </button>
      )}

      {/* Unterer Bereich: Zähler · Karte/Album · Steuerkapsel */}
      <div className="absolute inset-x-0 bottom-[calc(8.75rem+env(safe-area-inset-bottom,0px))] z-20 flex flex-col items-center gap-3">
        {running && !shotUrl && !pendingCard && (!autoBusy || !autoCardSeen) && mode === 'single' && (
          <span className="flex items-center gap-2 rounded-full bg-black/50 px-3 py-1.5 text-[11px] font-semibold text-white ring-1 ring-white/10 backdrop-blur-sm">
            <span className="relative flex h-4 w-4 items-center justify-center">
              <svg viewBox="0 0 20 20" className={`h-4 w-4 ${ready ? 'animate-spin' : ''}`}>
                <circle cx="10" cy="10" r="8" fill="none" stroke={ready ? 'var(--primary)' : 'rgba(255,255,255,0.35)'} strokeWidth="2.2" strokeDasharray={ready ? '16 34.3' : '50.3'} strokeLinecap="round" />
              </svg>
            </span>
            {ready ? 'Stillhalten – Karte wird geprüft …' : 'Karte ruhig im Rahmen halten'}
          </span>
        )}

        {count > 0 && (
          <span className="rounded-full bg-black/45 px-3 py-1 text-[11px] font-semibold text-white ring-1 ring-white/10 backdrop-blur-sm">
            {count} gescannt
          </span>
        )}

        <div className="flex items-center rounded-full bg-black/45 p-1 text-[12px] font-semibold ring-1 ring-white/10 backdrop-blur-sm">
          <button
            onClick={() => switchMode('single')}
            className={`rounded-full px-3.5 py-1.5 text-white ${
              mode === 'single' ? 'bg-white/20' : 'text-white/70'
            }`}
          >
            Karte
          </button>
          <button
            onClick={() => switchMode('multi')}
            className={`rounded-full px-3.5 py-1.5 text-white ${
              mode === 'multi' ? 'bg-emerald-500/30 text-emerald-200' : 'text-white/70'
            }`}
          >
            Mehrere
          </button>
          <button
            onClick={() => fileRef.current?.click()}
            className="rounded-full px-3.5 py-1.5 text-white/70"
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
            aria-label={tr("Foto auswählen")}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white"
          >
            <ImageIcon size={20} />
          </button>

          {/* Großer Auslöser */}
          <button
            onClick={() => {
              if (mode === 'multi' && multiItems.length > 0) setMultiOverview(true);
              else if (mode === 'multi') runMulti(true);
              else snap();
            }}
            disabled={busy || multiBusy}
            aria-label={mode === 'multi' && multiItems.length > 0 ? 'Karten auswählen und hinzufügen' : tr("Karte scannen")}
            className={`relative flex h-[70px] w-[70px] items-center justify-center overflow-hidden rounded-full border-2 transition-transform active:scale-95 ${
              mode === 'multi' && multiItems.length > 0 ? 'border-emerald-300/80 bg-emerald-500/25 shadow-[0_0_24px_-4px_rgba(16,185,129,0.8)]' : 'border-white/40'
            } ${busy || multiBusy ? 'opacity-60' : ''}`}
          >
            {mode === 'multi' && multiItems.length > 0 ? (
              <span className="flex flex-col items-center leading-tight text-emerald-100">
                <span className="text-[11px] font-black">Hinzufügen</span>
                <span className="text-[9px] font-bold text-emerald-300/90">{multiItems.length} Karten</span>
              </span>
            ) : (
              <span
                className={`block h-[54px] w-[54px] rounded-full transition-colors ${
                  ready ? 'bg-primary' : 'bg-white'
                }`}
              />
            )}
          </button>

          <button
            onClick={toggleTorch}
            aria-label={tr("Taschenlampe")}
            className={`flex h-11 w-11 items-center justify-center rounded-full ${
              torch ? 'bg-[#F5C518] text-black' : 'bg-white/10 text-white'
            }`}
          >
            <Zap size={20} />
          </button>
        </div>
      </div>

      {/* Automatischer Scan läuft: Fortschrittskreis + Stillhalten */}
      {autoBusy && autoCardSeen && !shotUrl && !pendingCard && (
        <div className="pointer-events-none absolute inset-x-0 bottom-[calc(15.5rem+env(safe-area-inset-bottom,0px))] z-30 flex justify-center">
          <div className="flex items-center gap-2.5 rounded-full bg-black/65 px-3.5 py-2 text-white ring-1 ring-white/15 backdrop-blur-sm">
            <span className="relative flex h-9 w-9 items-center justify-center">
              <svg viewBox="0 0 36 36" className="h-9 w-9 -rotate-90">
                <circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="3" />
                <circle cx="18" cy="18" r="15" fill="none" stroke="var(--primary)" strokeWidth="3" strokeLinecap="round"
                  strokeDasharray={`${(scanProgress / 100) * 94.25} 94.25`} className="transition-all duration-200" />
              </svg>
              <span className="absolute text-[8px] font-extrabold tabular-nums">{scanProgress}%</span>
            </span>
            <span className="flex flex-col leading-tight">
              <span className="text-[13px] font-extrabold">Stillhalten …</span>
              <span className="text-[10px] font-medium text-white/65">Karte wird erkannt</span>
            </span>
          </div>
        </div>
      )}

      {/* Aufgenommenes Foto während der Analyse */}
      {shotUrl && (
        <div className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-black/70 p-6 backdrop-blur-sm">
          {/* Nur der Kartenausschnitt (zentriert, 63:88) statt des ganzen Kamerabilds */}
          <div className="aspect-[63/88] h-[52vh] max-h-[62%] max-w-full overflow-hidden rounded-2xl border border-white/20 shadow-2xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={shotUrl}
              alt="Kartenausschnitt"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="flex items-center gap-2.5 rounded-full bg-black/55 px-3.5 py-2 text-sm font-semibold text-white ring-1 ring-white/15 backdrop-blur-sm">
            <span className="relative flex h-9 w-9 items-center justify-center">
              <svg viewBox="0 0 36 36" className="h-9 w-9 -rotate-90">
                <circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="3" />
                <circle
                  cx="18" cy="18" r="15" fill="none" stroke="var(--primary)" strokeWidth="3"
                  strokeLinecap="round" strokeDasharray={`${(scanProgress / 100) * 94.25} 94.25`}
                  className="transition-all duration-200"
                />
              </svg>
              <span className="absolute text-[8px] font-extrabold tabular-nums">{scanProgress}%</span>
            </span>
            <span className="flex flex-col leading-tight">
              <span className="text-[13px] font-extrabold">Stillhalten …</span>
              <span className="text-[10px] font-medium text-white/65">{scanProgress < 55 ? 'Karte wird aufgenommen' : 'Karte wird erkannt'}</span>
            </span>
          </div>
        </div>
      )}

      {multiOverview && multiItems.length > 0 && (
        <div className="absolute inset-0 z-50 flex items-end justify-center bg-black/65 md:items-center" onClick={() => setMultiOverview(false)}>
          <div
            className="flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[28px] border-t border-emerald-400/30 bg-gradient-to-b from-[#0d1b2e]/98 via-[#081120]/98 to-[#040810]/98 text-foreground shadow-[0_-24px_70px_-14px_rgba(16,185,129,0.4)] backdrop-blur-2xl md:rounded-[28px] md:border md:border-emerald-400/30"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="shrink-0 px-4 pb-2 pt-2.5">
              <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-white/15" />
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[15px] font-extrabold">Karten auswählen</div>
                  <div className="text-[10px] text-dim">Zustand & Sprache pro Karte · {multiItems.length} erkannt</div>
                </div>
                <button onClick={() => setMultiOverview(false)} className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white"><X size={15} /></button>
              </div>
            </div>
            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-4 pb-3">
              {multiItems.map((it, i) => {
                const k = `${it.card.id}-${i}`;
                const pick = multiPicks[k] || { sel: true, cond: 'NM', lang: detectedLang(it.card) };
                return (
                  <div key={k} className={`flex items-center gap-3 rounded-2xl border p-2.5 transition ${pick.sel ? 'border-emerald-400/45 bg-gradient-to-r from-emerald-400/[0.12] to-white/[0.03] shadow-[0_10px_26px_-18px_rgba(16,185,129,0.9)]' : 'border-white/10 bg-white/[0.02] opacity-55'}`}>
                    <button
                      onClick={() => setMultiPicks((p) => ({ ...p, [k]: { ...pick, sel: !pick.sel } }))}
                      aria-label="Auswählen"
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-[12px] font-black transition ${pick.sel ? 'border-emerald-300 bg-emerald-400 text-black shadow-[0_0_14px_-2px_rgba(16,185,129,0.9)]' : 'border-white/25 bg-white/5 text-transparent'}`}
                    >
                      ✓
                    </button>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={it.card.image_url} alt={it.card.name} className="h-[70px] w-[50px] shrink-0 rounded-xl border border-white/15 object-cover shadow-[0_10px_20px_-12px_rgba(0,0,0,0.9)]" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13px] font-extrabold">{it.card.name}</div>
                      <div className="mt-0.5 truncate text-[10px] text-foreground/50">{it.card.set_name} · #{it.card.number}</div>
                      <div className="mt-1 inline-flex rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-extrabold tabular-nums text-primary">{it.card.price_eur > 0 ? fmtEur(it.card.price_eur) : '—'}</div>
                    </div>
                    <div className="flex shrink-0 flex-col gap-1">
                      <select
                        value={pick.cond}
                        onChange={(e) => setMultiPicks((p) => ({ ...p, [k]: { ...pick, cond: e.target.value } }))}
                        className="rounded-xl border border-white/15 bg-white/[0.06] px-2 py-1.5 text-[11px] font-bold text-foreground outline-none"
                        aria-label="Zustand"
                      >
                        {['NM', 'M', 'EX', 'GD', 'LP', 'PL', 'PO'].map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                      <select
                        value={pick.lang}
                        onChange={(e) => setMultiPicks((p) => ({ ...p, [k]: { ...pick, lang: e.target.value } }))}
                        className="rounded-xl border border-emerald-400/40 bg-emerald-400/15 px-2 py-1.5 text-[11px] font-extrabold text-emerald-300 outline-none"
                        aria-label="Sprache"
                      >
                        {['DE', 'EN', 'JP', 'KR', 'CN', 'TW'].map((l) => (
                          <option key={l} value={l}>{l}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="shrink-0 space-y-2 border-t border-white/10 bg-[#050a14]/95 px-4 pb-[calc(0.85rem+env(safe-area-inset-bottom,0px))] pt-2.5">
              <div className="flex gap-2">
                <button
                  onClick={() => setMultiPicks(Object.fromEntries(multiItems.map((it, i) => [`${it.card.id}-${i}`, { sel: true, cond: multiPicks[`${it.card.id}-${i}`]?.cond || 'NM', lang: multiPicks[`${it.card.id}-${i}`]?.lang || detectedLang(it.card) }])))}
                  className="flex-1 rounded-full border border-white/15 bg-white/5 py-2 text-[10px] font-bold text-dim"
                >
                  Alle auswählen
                </button>
                <button
                  onClick={() => setMultiPicks(Object.fromEntries(multiItems.map((it, i) => [`${it.card.id}-${i}`, { sel: false, cond: multiPicks[`${it.card.id}-${i}`]?.cond || 'NM', lang: multiPicks[`${it.card.id}-${i}`]?.lang || detectedLang(it.card) }])))}
                  className="flex-1 rounded-full border border-white/15 bg-white/5 py-2 text-[10px] font-bold text-dim"
                >
                  Auswahl aufheben
                </button>
              </div>
              {(() => {
                const chosen = multiItems.map((it, i) => { const k = `${it.card.id}-${i}`; return { it, cond: multiPicks[k]?.cond || 'NM', lang: multiPicks[k]?.lang || detectedLang(it.card), sel: multiPicks[k]?.sel !== false }; }).filter((x) => x.sel);
                return (
                  <>
                    <button
                      onClick={() => addMultiSelection(chosen)}
                      disabled={multiAdding || chosen.length === 0}
                      className="w-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-400 py-3.5 text-[14px] font-black text-black shadow-[0_14px_30px_-12px_rgba(16,185,129,0.9)] transition active:scale-[0.99] disabled:opacity-40"
                    >
                      {multiAdding ? 'Füge hinzu …' : `Ausgewählte (${chosen.length}) hinzufügen`}
                    </button>
                    <button
                      onClick={() => addMultiSelection(multiItems.map((it) => ({ it, cond: 'NM', lang: detectedLang(it.card) })))}
                      disabled={multiAdding}
                      className="w-full rounded-full border border-emerald-400/35 bg-emerald-400/[0.08] py-2.5 text-[11px] font-extrabold text-emerald-300 transition hover:bg-emerald-400/15 disabled:opacity-40"
                    >
                      Alle ({multiItems.length}) direkt hinzufügen (NM)
                    </button>
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {multiSel && (
        <div
          className="absolute inset-0 z-40 flex items-end justify-center bg-black/60 md:items-center"
          onClick={() => setMultiSel(null)}
        >
          <div
            className="max-h-[82vh] w-full max-w-md overscroll-y-contain overflow-y-auto rounded-t-3xl border-t border-emerald-400/25 bg-gradient-to-b from-[#0a1526]/98 to-[#050a14]/98 p-5 text-foreground shadow-[0_-18px_50px_-12px_rgba(16,185,129,0.25)] backdrop-blur-2xl md:rounded-3xl md:border md:border-emerald-400/25"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/15" />
            <div className="flex items-start gap-3">
              {multiSel.card.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={multiSel.card.image_url}
                  alt={multiSel.card.name}
                  className="h-36 w-[104px] shrink-0 rounded-xl border border-white/10 object-cover"
                />
              ) : null}
              <div className="min-w-0 flex-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-dim">
                  {multiSel.owned > 0
                    ? `Im Besitz${multiSel.owned > 1 ? ` (${multiSel.owned}×)` : ''}`
                    : multiSel.wishlisted
                      ? tr("Wunschliste")
                      : 'Fehlt'}
                </div>
                <div className="mt-0.5 truncate text-[18px] font-extrabold">
                  {multiSel.card.name}
                </div>
                <div className="truncate text-[11px] text-dim">
                  {multiSel.card.set_name} #{multiSel.card.number}
                </div>
                <div className="mt-2 text-[26px] font-extrabold leading-none tabular-nums">
                  {multiSel.card.price_eur > 0
                    ? fmtEur((multiSel.card.price_eur * multiPct) / 100)
                    : '—'}
                </div>
                <div className="mt-2 inline-flex rounded-full border border-white/10 bg-white/5 p-1">
                  {([100, 90, 80, 70] as const).map((p) => (
                    <button
                      key={p}
                      onClick={() => setMultiPct(p)}
                      className={`rounded-full px-2.5 py-1 text-[10px] font-bold transition ${
                        multiPct === p ? 'bg-emerald-400 text-black' : 'text-dim'
                      }`}
                    >
                      {p === 100 ? 'Markt' : `${p}%`}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <button
                onClick={() => {
                  const c = multiSel.card;
                  setMultiSel(null);
                  setPendingCard(c);
                }}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-primary to-emerald-400 py-3 text-[13px] font-extrabold text-background"
              >
                <Plus size={15} /> Zur Sammlung
              </button>
              <button
                onClick={() => setMultiSel(null)}
                className="rounded-full border border-white/10 bg-white/5 px-4 py-3 text-[13px] font-bold text-dim"
              >
                Schließen
              </button>
            </div>
            {multiSel.wishlisted && (
              <div className="mt-2 flex items-center justify-center gap-1.5 text-[10px] font-semibold text-rose-300">
                <Heart size={12} className="fill-rose-400 text-rose-400" /> auf deiner Wunschliste
              </div>
            )}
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