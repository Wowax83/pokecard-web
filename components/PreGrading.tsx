'use client';

import { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  ChevronDown,
  ChevronUp,
  Info,
  RotateCcw,
  Sparkles,
  Video,
} from 'lucide-react';
import { pregradeCards, type PregradeResult } from '@/lib/api';
import BackButton from '@/components/BackButton';

/* ------------------------------------------------------------------ */
/* Bild-Orientierung                                                   */
/* ------------------------------------------------------------------ */
async function getExifOrientation(file: File): Promise<number> {
  try {
    const buf = await file.slice(0, 256 * 1024).arrayBuffer();
    const dv = new DataView(buf);
    if (dv.byteLength < 4 || dv.getUint16(0) !== 0xffd8) return 1;
    let off = 2;
    while (off + 4 <= dv.byteLength) {
      const marker = dv.getUint16(off);
      if (marker === 0xffe1) {
        const size = dv.getUint16(off + 2);
        if (off + 10 < dv.byteLength && dv.getUint32(off + 4) === 0x45786966) {
          const tiff = off + 10;
          const little = dv.getUint16(tiff) === 0x4949;
          const u16 = (o: number) => dv.getUint16(o, little);
          const u32 = (o: number) => dv.getUint32(o, little);
          const ifd0 = tiff + u32(tiff + 4);
          const count = u16(ifd0);
          for (let i = 0; i < count; i++) {
            const e = ifd0 + 2 + i * 12;
            if (u16(e) === 0x0112) return u16(e + 8);
          }
        }
        off += 2 + size;
        continue;
      }
      if (marker === 0xffda) break;
      off += 2 + dv.getUint16(off + 2);
    }
  } catch {
    /* ignore */
  }
  return 1;
}

/** Foto robust geraderücken (EXIF selbst anwenden) + auf max. 2000 px verkleinern. */
async function normalizeImage(f: File): Promise<File> {
  try {
    const orient = await getExifOrientation(f);
    let bmp: ImageBitmap;
    let alreadyOriented = false;
    try {
      bmp = await createImageBitmap(f, { imageOrientation: 'none' });
    } catch {
      bmp = await createImageBitmap(f);
      alreadyOriented = true;
    }
    const swap = orient >= 5 && orient <= 8;
    if (swap && bmp.height > bmp.width) alreadyOriented = true;
    const eff = alreadyOriented ? 1 : orient;
    const swapEff = eff >= 5 && eff <= 8;
    const ow = swapEff ? bmp.height : bmp.width;
    const oh = swapEff ? bmp.width : bmp.height;
    const scale = Math.min(1, 2000 / Math.max(ow, oh));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(ow * scale));
    canvas.height = Math.max(1, Math.round(oh * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return f;
    ctx.scale(scale, scale);
    switch (eff) {
      case 2:
        ctx.transform(-1, 0, 0, 1, ow, 0);
        break;
      case 3:
        ctx.transform(-1, 0, 0, -1, ow, oh);
        break;
      case 4:
        ctx.transform(1, 0, 0, -1, 0, oh);
        break;
      case 5:
        ctx.transform(0, 1, 1, 0, 0, 0);
        break;
      case 6:
        ctx.transform(0, 1, -1, 0, oh, 0);
        break;
      case 7:
        ctx.transform(0, -1, -1, 0, oh, ow);
        break;
      case 8:
        ctx.transform(0, -1, 1, 0, 0, ow);
        break;
      default:
        break;
    }
    ctx.drawImage(bmp, 0, 0);
    bmp.close?.();
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', 0.92));
    if (!blob) return f;
    return new File([blob], f.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
  } catch {
    return f;
  }
}

async function rotate180(f: File): Promise<File> {
  try {
    const bmp = await createImageBitmap(f);
    const canvas = document.createElement('canvas');
    canvas.width = bmp.width;
    canvas.height = bmp.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return f;
    ctx.translate(bmp.width, bmp.height);
    ctx.rotate(Math.PI);
    ctx.drawImage(bmp, 0, 0);
    bmp.close?.();
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', 0.92));
    if (!blob) return f;
    return new File([blob], f.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
  } catch {
    return f;
  }
}

/* ------------------------------------------------------------------ */
/* UI-Bausteine                                                        */
/* ------------------------------------------------------------------ */
function UploadTile({
  label,
  file,
  onPick,
  onClear,
  compact = false,
}: {
  label: string;
  file: File | null;
  onPick: (f: File) => void;
  onClear: () => void;
  compact?: boolean;
}) {
  const ref = useRef<HTMLInputElement | null>(null);
  const url = file ? URL.createObjectURL(file) : null;
  const h = compact ? 'h-24' : 'h-40';
  return (
    <div>
      <input
        ref={ref}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onPick(f);
        }}
      />
      {file && url ? (
        <div className="overflow-hidden panel">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt={label} className={`${h} w-full bg-black object-contain`} />
          <div className="flex gap-1 border-t border-edge p-1.5">
            <button
              onClick={() => ref.current?.click()}
              className="flex-1 rounded-md bg-surface-light py-1.5 text-[11px] font-semibold"
            >
              Ersetzen
            </button>
            <button
              onClick={async () => {
                if (file) onPick(await rotate180(file));
              }}
              className="flex-1 rounded-md bg-surface-light py-1.5 text-[11px] font-semibold"
            >
              Drehen
            </button>
            <button
              onClick={onClear}
              className="flex-1 rounded-md bg-loss/15 py-1.5 text-[11px] font-semibold text-loss"
            >
              Weg
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => ref.current?.click()}
          className={`flex ${h} w-full flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-primary/35 bg-primary/[0.06] text-dim transition hover:border-primary/60 hover:bg-primary/10 active:scale-[0.98]`}
        >
          <Camera size={compact ? 18 : 24} />
          <span className="text-[11px] font-semibold text-foreground/80">{label}</span>
        </button>
      )}
    </div>
  );
}

function VideoTile({
  file,
  onPick,
  onClear,
}: {
  file: File | null;
  onPick: (f: File) => void;
  onClear: () => void;
}) {
  const ref = useRef<HTMLInputElement | null>(null);
  const url = file ? URL.createObjectURL(file) : null;
  return (
    <div>
      <input
        ref={ref}
        type="file"
        accept="video/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onPick(f);
        }}
      />
      {file && url ? (
        <div className="overflow-hidden panel">
          <video src={url} className="h-32 w-full bg-black object-contain" controls muted playsInline />
          <div className="flex gap-1 border-t border-edge p-1.5">
            <button
              onClick={() => ref.current?.click()}
              className="flex-1 rounded-md bg-surface-light py-1.5 text-[11px] font-semibold"
            >
              Ersetzen
            </button>
            <button
              onClick={onClear}
              className="flex-1 rounded-md bg-loss/15 py-1.5 text-[11px] font-semibold text-loss"
            >
              Weg
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => ref.current?.click()}
          className="flex h-20 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-edge bg-surface text-[11px] font-semibold text-foreground/80"
        >
          <Video size={16} /> Video aufnehmen (5–8 s)
        </button>
      )}
    </div>
  );
}

function Collapsible({
  title,
  badge,
  open,
  onToggle,
  children,
}: {
  title: string;
  badge?: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-edge bg-surface">
      <button
        onClick={onToggle}
        className="flex w-full items-center justify-between px-3.5 py-3 text-left"
      >
        <span className="flex items-center gap-2 text-sm font-semibold">
          {title}
          {badge && (
            <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-bold text-primary">
              {badge}
            </span>
          )}
        </span>
        {open ? (
          <ChevronUp size={16} className="text-dim" />
        ) : (
          <ChevronDown size={16} className="text-dim" />
        )}
      </button>
      {open && <div className="border-t border-edge px-3.5 py-3">{children}</div>}
    </div>
  );
}

function CentRow({ label, a, b }: { label: string; a: number; b: number }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-[11px]">
        <span className="text-dim">{label}</span>
        <span className="font-bold">
          {Math.round(a)} / {Math.round(b)}
        </span>
      </div>
      <div className="flex h-2 gap-px overflow-hidden rounded-full">
        <div className="bg-primary" style={{ width: `${a}%` }} />
        <div className="bg-foreground/25" style={{ width: `${b}%` }} />
      </div>
    </div>
  );
}

const SCORE_COLORS: [number, string][] = [
  [9, 'bg-gain'],
  [7, 'bg-primary'],
  [5, 'bg-amber-400'],
  [0, 'bg-loss'],
];

/* ------------------------------------------------------------------ */
/* Hauptkomponente                                                     */
/* ------------------------------------------------------------------ */
export default function PreGrading({ onBack }: { onBack: () => void }) {
  const [front, setFront] = useState<File | null>(null);
  const [back, setBack] = useState<File | null>(null);
  const [video, setVideo] = useState<File | null>(null);
  const [surfaceLeft, setSurfaceLeft] = useState<File | null>(null);
  const [surfaceRight, setSurfaceRight] = useState<File | null>(null);
  const [precise, setPrecise] = useState(false);
  const [corners, setCorners] = useState<(File | null)[]>([null, null, null, null]);

  const [extraOpen, setExtraOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<PregradeResult | null>(null);

  const photosDone = !!(front && back);
  const canStart = photosDone || !!video;
  const extrasCount =
    (video ? 1 : 0) +
    (surfaceLeft ? 1 : 0) +
    (surfaceRight ? 1 : 0) +
    (precise ? corners.filter(Boolean).length : 0);

  async function run() {
    if (!canStart) {
      setError('Bitte Vorder- und Rückseite fotografieren – oder ein Video aufnehmen.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      const res = await pregradeCards(front, back, {
        surfaceLeft,
        surfaceRight,
        corners: precise ? corners : undefined,
        video,
      });
      if (!res.ok) {
        setError(res.hint ? `${res.error} ${res.hint}` : res.error || 'Analyse fehlgeschlagen');
        setResult(null);
      } else {
        setResult(res);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Analyse fehlgeschlagen');
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    setResult(null);
    setError('');
    setFront(null);
    setBack(null);
    setVideo(null);
    setSurfaceLeft(null);
    setSurfaceRight(null);
    setCorners([null, null, null, null]);
  }

  const guide = (
    <div className="space-y-3 text-[11px] leading-relaxed text-dim">
      <div>
        <div className="font-semibold text-foreground/85">Bildausschnitt</div>
        <p className="mt-0.5">
          Die ganze Karte, schnurgerade, bildfüllend und flach auf einem einfarbigen dunklen
          Untergrund. Handy parallel zur Karte, direkt darüber.
        </p>
      </div>
      <div>
        <div className="font-semibold text-foreground/85">Zentrierung</div>
        <p className="mt-0.5">
          Gemessen werden die Randbreiten links/rechts und oben/unten. PSA 10 toleriert 55/45 vorne
          (75/25 hinten), PSA 9 60/40 (90/10). Der ganze Rand muss sichtbar, scharf und ohne
          Spiegelung sein.
        </p>
      </div>
      <ul className="list-disc space-y-1 pl-4">
        <li>Vorder- UND Rückseite: die Note ist global.</li>
        <li>Ohne Hülle, Toploader oder Slab.</li>
        <li>Matt, dunkel/farbig (kein Weiß), weiches Licht, keine Reflexe.</li>
        <li>Flach liegend, von oben, ohne Neigung.</li>
        <li>Scharfes, unbearbeitetes Foto in höchster Auflösung.</li>
      </ul>
    </div>
  );

  return (
    <div className="mx-auto max-w-lg px-4 pb-28 pt-4">
      <BackButton onClick={onBack} label="Home" />

      <div className="relative mt-2 overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-primary/25 via-surface to-surface p-4 shadow-[0_22px_50px_-30px_rgba(0,0,0,0.95)]">
        <div aria-hidden className="pointer-events-none absolute -right-10 -top-14 h-40 w-40 rounded-full bg-primary/30 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-primary/40 bg-primary/20 text-primary shadow-[0_0_24px_-6px_var(--primary)]">
            <Sparkles size={22} />
          </span>
          <div className="min-w-0">
            <h1 className="flex items-center gap-2 text-[22px] font-black tracking-tight">
              Pre-Grading
              <span className="rounded-full bg-primary/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary">Beta</span>
            </h1>
            <p className="mt-1 text-[12px] font-medium leading-snug text-foreground/75">
              Zustand, Zentrierung &amp; mögliche Note schätzen – bevor du einschickst.
            </p>
          </div>
        </div>
      </div>

      {/* ---------------- Eingabe ---------------- */}
      {!result && (
        <div className="mt-4 space-y-3">
          <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-white/[0.05] to-white/[0.015] p-4 shadow-[0_14px_32px_-24px_rgba(0,0,0,0.9)]">
            <div className="mb-2.5 flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-primary to-primary/70 text-[11px] font-black text-background shadow-[0_0_14px_-2px_var(--primary)]">
                1
              </span>
              <span className="text-sm font-bold">Kartenfotos</span>
              <span className="text-[11px] text-dim">Vorder- + Rückseite</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <UploadTile
                label="Vorderseite *"
                file={front}
                onPick={async (f) => setFront(await normalizeImage(f))}
                onClear={() => setFront(null)}
              />
              <UploadTile
                label="Rückseite *"
                file={back}
                onPick={async (f) => setBack(await normalizeImage(f))}
                onClear={() => setBack(null)}
              />
            </div>
            <div className="mt-2 text-[11px] leading-snug text-foreground/65">
              Dunkler, matter Untergrund · ohne Sleeve · gerade von oben · ganze Karte im Bild
            </div>
          </div>

          <Collapsible
            title="2 · Zusatzfotos & Video"
            badge={extrasCount > 0 ? `${extrasCount} gewählt` : 'optional'}
            open={extraOpen}
            onToggle={() => setExtraOpen((v) => !v)}
          >
            <div className="space-y-4">
              <div>
                <div className="mb-1.5 text-xs font-semibold">Video (5–8 s)</div>
                <div className="mb-2 text-[10px] leading-snug text-dim">
                  Karte kurz{' '}
                  <span className="font-semibold text-foreground/80">Vorder- und Rückseite</span>{' '}
                  zeigen, leicht kippen, Licht von der Seite bewegen. Daraus ziehen wir die
                  schärfsten Frames und prüfen Oberfläche/Relief.
                </div>
                <VideoTile file={video} onPick={setVideo} onClear={() => setVideo(null)} />
              </div>

              <div>
                <div className="mb-1.5 text-xs font-semibold">Schräglicht-Fotos (links / rechts)</div>
                <div className="mb-2 text-[10px] leading-snug text-dim">
                  Karte flach, Licht flach von links und rechts → Kratzer, Printlines und Dellen
                  werden sichtbar.
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <UploadTile
                    label="Von links"
                    compact
                    file={surfaceLeft}
                    onPick={async (f) => setSurfaceLeft(await normalizeImage(f))}
                    onClear={() => setSurfaceLeft(null)}
                  />
                  <UploadTile
                    label="Von rechts"
                    compact
                    file={surfaceRight}
                    onPick={async (f) => setSurfaceRight(await normalizeImage(f))}
                    onClear={() => setSurfaceRight(null)}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <div className="pr-3">
                    <div className="text-xs font-semibold">Präzisionsmodus</div>
                    <div className="text-[10px] leading-snug text-dim">
                      4 Nahaufnahmen der Ecken – bessere Ecken-Erkennung
                    </div>
                  </div>
                  <button
                    onClick={() => setPrecise((v) => !v)}
                    role="switch"
                    aria-checked={precise}
                    aria-label="Präzisionsmodus"
                    className={`relative h-6 w-10 shrink-0 rounded-full transition-colors ${
                      precise ? 'bg-primary' : 'bg-edge'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 h-5 w-5 rounded-full bg-foreground shadow transition-all ${
                        precise ? 'left-[18px]' : 'left-0.5'
                      }`}
                    />
                  </button>
                </div>
                {precise && (
                  <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                    {(['links oben', 'rechts oben', 'links unten', 'rechts unten'] as const).map(
                      (nm, i) => (
                        <UploadTile
                          key={nm}
                          label={`Ecke ${nm}`}
                          compact
                          file={corners[i]}
                          onPick={async (f) => {
                            const nf = await normalizeImage(f);
                            setCorners((prev) => prev.map((c, idx) => (idx === i ? nf : c)));
                          }}
                          onClear={() =>
                            setCorners((prev) => prev.map((c, idx) => (idx === i ? null : c)))
                          }
                        />
                      ),
                    )}
                  </div>
                )}
              </div>
            </div>
          </Collapsible>

          {!canStart && (
            <div className="rounded-xl bg-surface-light px-3 py-2 text-[11px] text-dim">
              Für die Vorbewertung fehlen noch{' '}
              <span className="font-semibold text-foreground/80">Vorder- und Rückseite</span> – oder
              nimm ein Video auf.
            </div>
          )}
          {!photosDone && video && (
            <div className="rounded-xl bg-primary/10 px-3 py-2 text-[11px] text-primary">
              Video-Bewertung aktiv – die Karte wird aus den schärfsten Frames bewertet.
            </div>
          )}
          {error && (
            <div className="flex items-start gap-2 rounded-xl bg-loss/15 px-3 py-2.5 text-[11px] text-loss">
              <AlertTriangle size={14} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            onClick={run}
            disabled={!canStart || busy}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-primary to-primary/75 py-4 text-[15px] font-black text-background shadow-[0_16px_34px_-14px_var(--primary)] transition active:scale-[0.99] disabled:opacity-40"
          >
            <Sparkles size={16} />
            {busy ? 'Analysiere Karte …' : 'Vorbewertung starten'}
          </button>

          <Collapsible
            title="So machst du gute Fotos"
            open={guideOpen}
            onToggle={() => setGuideOpen((v) => !v)}
          >
            {guide}
          </Collapsible>

          <div className="flex items-start gap-2 px-1 text-[10px] leading-snug text-dim">
            <Info size={13} className="mt-0.5 shrink-0" />
            <span>Heuristische Schätzung (Beta) – ersetzt kein professionelles Grading.</span>
          </div>
        </div>
      )}

      {/* ---------------- Ergebnis ---------------- */}
      {result && result.ok && (
        <div className="mt-4 space-y-3">
          <div className="rounded-2xl border border-primary/30 bg-gradient-to-b from-primary/15 to-surface p-5 text-center">
            <div className="text-[10px] font-bold uppercase tracking-widest text-dim">
              Geschätzte Note
            </div>
            <div className="mt-0.5 text-5xl font-extrabold leading-none tracking-tight text-primary">
              {result.grade_range || result.estimated_grade}
            </div>
            <div className="mt-1.5 text-[11px] text-dim">
              Wahrscheinlichste Note: PSA {result.estimated_grade}
              {result.front_from_video ? ' · aus Video-Frame' : ''}
            </div>
          </div>

          {(result.centering || result.back) && (
            <div className="rounded-2xl border border-edge bg-surface p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold">Zentrierung</span>
                {result.centering && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      result.centering.worst_side <= 55
                        ? 'bg-gain/15 text-gain'
                        : result.centering.worst_side <= 60
                          ? 'bg-amber-400/15 text-amber-400'
                          : 'bg-loss/15 text-loss'
                    }`}
                  >
                    {result.centering.worst_side <= 55
                      ? 'PSA-10-tauglich'
                      : result.centering.worst_side <= 60
                        ? 'PSA-9-Bereich'
                        : 'Abzug wahrscheinlich'}
                  </span>
                )}
              </div>
              <div className="mt-3 space-y-3">
                {result.centering && (
                  <div>
                    <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-dim">
                      Vorderseite
                    </div>
                    <div className="space-y-2">
                      <CentRow
                        label="Links / Rechts"
                        a={result.centering.left}
                        b={result.centering.right}
                      />
                      <CentRow
                        label="Oben / Unten"
                        a={result.centering.top}
                        b={result.centering.bottom}
                      />
                    </div>
                  </div>
                )}
                {result.back?.centering ? (
                  <div className="border-t border-edge pt-3">
                    <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-dim">
                      Rückseite
                    </div>
                    <div className="space-y-2">
                      <CentRow
                        label="Links / Rechts"
                        a={result.back.centering.left}
                        b={result.back.centering.right}
                      />
                      <CentRow
                        label="Oben / Unten"
                        a={result.back.centering.top}
                        b={result.back.centering.bottom}
                      />
                    </div>
                  </div>
                ) : result.back ? (
                  <div className="border-t border-edge pt-3 text-[11px] text-dim">
                    Rückseite: Zentrierung nicht erkannt – bitte gerade, ganz im Bild und ohne
                    Reflexion fotografieren.
                  </div>
                ) : null}
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-edge bg-surface p-4">
            <div className="text-sm font-bold">Teilbewertung</div>
            <div className="mt-1 text-[10px] leading-snug text-dim">
              Schlechtere Seite zählt · Ecken/Kanten sind Info – die Note basiert auf Zentrierung +
              Oberfläche
            </div>
            <div className="mt-3 space-y-2.5 text-xs">
              {(
                [
                  ['Zentrierung', result.combined?.centering_score ?? result.centering_score],
                  ['Oberfläche', result.combined?.surface ?? result.surface],
                  ['Ecken (Info)', result.combined?.corner_score ?? result.corner_score],
                  ['Kanten (Info)', result.combined?.edge_score ?? result.edge_score],
                ] as [string, number | null | undefined][]
              ).map(([label, val]) => {
                const v = val == null ? null : Number(val);
                const color = v == null ? 'bg-edge' : SCORE_COLORS.find(([t]) => v >= t)?.[1];
                return (
                  <div key={label} className="flex items-center gap-3">
                    <span className="w-[6.5rem] shrink-0 text-[11px] text-dim">{label}</span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-light">
                      <div
                        className={`h-full rounded-full ${color}`}
                        style={{ width: `${(v ?? 0) * 10}%` }}
                      />
                    </div>
                    <span className="w-7 shrink-0 text-right font-bold">
                      {v == null ? '—' : v.toFixed(0)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {result.video && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl border border-edge bg-surface px-4 py-3 text-[11px] text-dim">
              <span className="font-bold text-foreground">Video</span>
              <span>
                Frames:{' '}
                <span className="font-bold text-foreground">{result.video.frames_used}</span>/
                {result.video.frames_sampled}
              </span>
              <span>
                Vorne/Hinten:{' '}
                <span className="font-bold text-foreground">
                  {result.video.frames_front ?? 0}/{result.video.frames_back ?? 0}
                </span>
              </span>
              <span>
                Oberfläche:{' '}
                <span className="font-bold text-foreground">{result.video.surface}/10</span>
              </span>
            </div>
          )}

          {result.warnings && result.warnings.length > 0 && (
            <div className="rounded-2xl border border-edge bg-surface p-4">
              <div className="flex items-center gap-2 text-sm font-bold">
                <AlertTriangle size={15} className="text-amber-400" /> Hinweise
                <span className="ml-auto text-[10px] font-semibold text-dim">
                  {result.warnings.length}
                </span>
              </div>
              <ul className="mt-2 max-h-44 space-y-1.5 overscroll-y-contain overflow-y-auto pr-1 text-[11px] leading-snug text-foreground/85">
                {result.warnings.map((w, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="text-dim">•</span>
                    <span>{w}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex items-start gap-2 px-1 text-[10px] leading-snug text-dim">
            <Info size={13} className="mt-0.5 shrink-0" />
            <span>{result.disclaimer}</span>
          </div>

          <div className="flex gap-2">
            <button
              onClick={reset}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-surface-light py-3 text-sm font-semibold"
            >
              <RotateCcw size={15} /> Neue Bewertung
            </button>
            <button
              onClick={onBack}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-bold text-background"
            >
              <ArrowLeft size={15} /> Zurück
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
