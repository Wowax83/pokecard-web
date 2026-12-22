'use client';

import { useRef, useState } from 'react';
import { AlertTriangle, ArrowLeft, Camera, Info, RotateCcw, Sparkles, Video } from 'lucide-react';
import { pregradeCards, type PregradeResult } from '@/lib/api';
import BackButton from '@/components/BackButton';

/** EXIF-Orientierung (Tag 0x0112) aus JPEG lesen. */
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

/**
 * Foto robust geraderücken + auf max. 2000 px verkleinern.
 * EXIF-Orientierung wird selbst angewandt (unabhängig davon, ob der Browser sie
 * beim Decodieren schon anwendet oder nicht) → nie mehr verdrehte Bilder.
 */
async function normalizeImage(f: File): Promise<File> {
  try {
    const orient = await getExifOrientation(f);
    let bmp: ImageBitmap;
    let alreadyOriented = false;
    try {
      // 'none' = Rohbytes ohne EXIF-Drehung
      bmp = await createImageBitmap(f, { imageOrientation: 'none' });
    } catch {
      bmp = await createImageBitmap(f);
      alreadyOriented = true;
    }
    const swap = orient >= 5 && orient <= 8;
    // Falls der Browser die EXIF-Drehung trotzdem angewandt hat: Seitenverhältnis verrät es
    if (swap && bmp.height > bmp.width) alreadyOriented = true;
    const eff = alreadyOriented ? 1 : orient;
    const swapEff = eff >= 5 && eff <= 8;
    const ow = swapEff ? bmp.height : bmp.width;
    const oh = swapEff ? bmp.width : bmp.height;
    const maxSide = 2000;
    const scale = Math.min(1, maxSide / Math.max(ow, oh));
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

/** Bild um 180° drehen (z. B. Rückseite verkehrt fotografiert). */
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

function VideoBox({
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
        <div className="overflow-hidden rounded-2xl border border-edge bg-surface">
          <video src={url} className="h-40 w-full bg-black object-contain" controls muted playsInline />
          <div className="flex gap-2 border-t border-edge p-2">
            <button
              onClick={() => ref.current?.click()}
              className="flex-1 rounded-lg bg-surface-light py-2 text-xs font-semibold"
            >
              Ersetzen
            </button>
            <button
              onClick={onClear}
              className="flex-1 rounded-lg bg-loss/15 py-2 text-xs font-semibold text-loss"
            >
              Entfernen
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => ref.current?.click()}
          className="flex h-28 w-full flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-edge bg-surface text-dim transition active:scale-[0.99]"
        >
          <Video size={20} />
          <span className="text-xs font-semibold text-foreground/80">Video aufnehmen</span>
          <span className="px-5 text-center text-[10px] leading-snug">
            Karte flach halten, Handy leicht kippen, Licht bewegen · 5–8 s
          </span>
        </button>
      )}
    </div>
  );
}

function ScoreBar({ value }: { value: number }) {
  const pct = Math.max(0, Math.min(100, value * 10));
  const color =
    value >= 9 ? 'bg-gain' : value >= 7 ? 'bg-primary' : value >= 5 ? 'bg-amber-400' : 'bg-loss';
  return (
    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-light">
      <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

function UploadBox({
  label,
  hint,
  file,
  onPick,
  onClear,
  small = false,
}: {
  label: string;
  hint: string;
  file: File | null;
  onPick: (f: File) => void;
  onClear: () => void;
  small?: boolean;
}) {
  const ref = useRef<HTMLInputElement | null>(null);
  const url = file ? URL.createObjectURL(file) : null;
  return (
    <div>
      {label && <div className="mb-1.5 text-sm font-semibold">{label}</div>}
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
        <div className="relative overflow-hidden rounded-2xl border border-edge bg-surface">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt={label} className={`${small ? 'h-28' : 'h-44'} w-full object-contain`} />
          <div className="flex gap-2 border-t border-edge p-2">
            <button
              onClick={() => ref.current?.click()}
              className="flex-1 rounded-lg bg-surface-light py-2 text-xs font-semibold"
            >
              Ersetzen
            </button>
            <button
              onClick={async () => {
                if (file) onPick(await rotate180(file));
              }}
              className="flex-1 rounded-lg bg-surface-light py-2 text-xs font-semibold"
            >
              Drehen
            </button>
            <button
              onClick={onClear}
              className="flex-1 rounded-lg bg-loss/15 py-2 text-xs font-semibold text-loss"
            >
              Entfernen
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => ref.current?.click()}
          className={`flex ${
            small ? 'h-28' : 'h-44'
          } w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-edge bg-surface text-dim transition active:scale-[0.99]`}
        >
          <Camera size={small ? 18 : 26} />
          <span className="text-xs font-semibold text-foreground/80">{hint}</span>
          {!small && (
            <span className="px-6 text-center text-[10px] leading-snug">
              Dunkler Untergrund · ohne Sleeve · gerade von oben · ganzes Bild
            </span>
          )}
        </button>
      )}
    </div>
  );
}

export default function PreGrading({ onBack }: { onBack: () => void }) {
  const [front, setFront] = useState<File | null>(null);
  const [back, setBack] = useState<File | null>(null);
  const [surfaceShot, setSurfaceShot] = useState<File | null>(null);
  const [surfaceLeft, setSurfaceLeft] = useState<File | null>(null);
  const [surfaceRight, setSurfaceRight] = useState<File | null>(null);
  const [precise, setPrecise] = useState(false);
  const [video, setVideo] = useState<File | null>(null);
  const [corners, setCorners] = useState<(File | null)[]>([null, null, null, null]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<PregradeResult | null>(null);

  async function run() {
    const photosComplete = !!(front && back);
    if (!photosComplete && !video) {
      setError('Bitte Vorder- und Rückseite fotografieren – oder ein Video aufnehmen.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      const res = await pregradeCards(front, back, {
        surface: surfaceShot,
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
    setSurfaceShot(null);
    setSurfaceLeft(null);
    setSurfaceRight(null);
    setCorners([null, null, null, null]);
    setVideo(null);
  }

  return (
    <div className="px-4 pb-28 pt-4">
      <BackButton onClick={onBack} label="Home" />
      <div className="mt-2 flex items-start gap-2 px-1">
        <div className="flex-1">
          <h1 className="flex items-center gap-2 text-[22px] font-extrabold tracking-tight">
            Pre-Grading
            <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary">
              Beta
            </span>
          </h1>
          <p className="mt-0.5 text-xs text-dim">
            Schätze Zustand, Zentrierung und mögliche Note – bevor du die Karte einschickst.
          </p>
        </div>
      </div>

      {!result && (
        <div className="mt-5 space-y-4 rounded-3xl border border-edge/80 bg-surface/50 p-4">
          <UploadBox
            label="Vorderseite *"
            hint="Vorderseite fotografieren"
            file={front}
            onPick={async (f) => setFront(await normalizeImage(f))}
            onClear={() => setFront(null)}
          />
          <UploadBox
            label="Rückseite *"
            hint="Rückseite fotografieren"
            file={back}
            onPick={async (f) => setBack(await normalizeImage(f))}
            onClear={() => setBack(null)}
          />
          <div>
            <div className="mb-1.5 flex items-center gap-2 text-sm font-semibold">
              Oberflächen-Fotos
              <span className="rounded-full bg-surface-light px-1.5 py-0.5 text-[9px] font-bold uppercase text-dim">
                optional
              </span>
            </div>
            <div className="mb-2 text-[11px] leading-snug text-dim">
              Karte flach hinlegen, Licht flach von links und von rechts (Schräglicht) – so werden
              Kratzer, Printlines und Dellen sichtbar. Zwei Fotos (links/rechts) erlauben einen
              Relief-Abgleich.
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <div className="mb-1 text-[11px] font-semibold text-dim">Schräglicht links</div>
                <UploadBox
                  label=""
                  hint="Von links beleuchten"
                  file={surfaceLeft}
                  onPick={async (f) => setSurfaceLeft(await normalizeImage(f))}
                  onClear={() => setSurfaceLeft(null)}
                  small
                />
              </div>
              <div>
                <div className="mb-1 text-[11px] font-semibold text-dim">Schräglicht rechts</div>
                <UploadBox
                  label=""
                  hint="Von rechts beleuchten"
                  file={surfaceRight}
                  onPick={async (f) => setSurfaceRight(await normalizeImage(f))}
                  onClear={() => setSurfaceRight(null)}
                  small
                />
              </div>
            </div>
          </div>

          {/* Optionales Video für Oberfläche/Relief */}
          <div>
            <div className="mb-1.5 flex items-center gap-2 text-sm font-semibold">
              Video
              <span className="rounded-full bg-surface-light px-1.5 py-0.5 text-[9px] font-bold uppercase text-dim">
                optional
              </span>
            </div>
            <div className="mb-2 text-[11px] leading-snug text-dim">
              5–8 Sekunden Clip: Karte flach auf dunklem Untergrund, kurz{' '}
              <span className="font-semibold text-foreground/80">Vorder- und Rückseite</span> zeigen,
              Handy leicht kippen und Licht von der Seite bewegen – daraus ziehen wir die
              schärfsten Frames, erkennen beide Seiten automatisch und prüfen Oberfläche/Relief
              über alle Winkel.
            </div>
            <VideoBox file={video} onPick={setVideo} onClear={() => setVideo(null)} />
          </div>

          {/* Präzisionsmodus: 4 Ecken-Nahaufnahmen */}
          <div className="rounded-2xl border border-edge bg-surface-light/40 p-3">
            <div className="flex items-center justify-between">
              <div className="pr-3">
                <div className="text-sm font-semibold">Präzisionsmodus</div>
                <div className="text-[11px] leading-snug text-dim">
                  Zusätzlich 4 Nahaufnahmen der Ecken – verbessert die Ecken-Bewertung deutlich.
                </div>
              </div>
              <button
                onClick={() => setPrecise((v) => !v)}
                role="switch"
                aria-checked={precise}
                aria-label="Präzisionsmodus"
                className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                  precise ? 'bg-primary' : 'bg-edge'
                }`}
              >
                <span
                  className={`absolute top-0.5 h-6 w-6 rounded-full bg-foreground shadow transition-all ${
                    precise ? 'left-[22px]' : 'left-0.5'
                  }`}
                />
              </button>
            </div>
            {precise && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                {(['links oben', 'rechts oben', 'links unten', 'rechts unten'] as const).map(
                  (nm, i) => (
                    <div key={nm}>
                      <div className="mb-1 text-[11px] font-semibold text-dim">Ecke {nm}</div>
                      <UploadBox
                        label=""
                        hint="Ecke nah fotografieren"
                        file={corners[i]}
                        onPick={async (f) => {
                          const nf = await normalizeImage(f);
                          setCorners((prev) => prev.map((c, idx) => (idx === i ? nf : c)));
                        }}
                        onClear={() =>
                          setCorners((prev) => prev.map((c, idx) => (idx === i ? null : c)))
                        }
                        small
                      />
                    </div>
                  ),
                )}
              </div>
            )}
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl bg-loss/15 px-3 py-2.5 text-xs text-loss">
              <AlertTriangle size={15} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {(!front || !back) && !video && (
            <div className="rounded-xl bg-surface-light px-3 py-2 text-[11px] text-dim">
              Für die Vorbewertung brauchst du{' '}
              <span className="font-semibold text-foreground/80">beide Seiten</span> (Vorder- und
              Rückseite) – oder nimm ein Video auf, dann geht es auch ohne Fotos.
            </div>
          )}
          {(!front || !back) && video && (
            <div className="rounded-xl bg-primary/10 px-3 py-2 text-[11px] text-primary">
              Video-Bewertung aktiv: die Karte wird aus dem schärfsten Frame bewertet — für die
              Rückseiten-Zentrierung zusätzlich ein Rückseiten-Foto ergänzen.
            </div>
          )}

          <button
            onClick={run}
            disabled={((!front || !back) && !video) || busy}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-bold text-background disabled:opacity-40"
          >
            <Sparkles size={16} />
            {busy ? 'Analysiere Karte …' : 'Vorbewertung starten'}
          </button>

          <div className="flex items-start gap-2 text-[11px] leading-snug text-dim">
            <Info size={14} className="mt-0.5 shrink-0" />
            <span>
              Heuristische Schätzung anhand des Fotos – ersetzt kein professionelles Grading.
              Finale Note bestimmt die Grading-Firma.
            </span>
          </div>
        </div>
      )}

      {result && result.ok && (
        <div className="mt-5 space-y-4">
          <div className="rounded-3xl border border-edge/80 bg-surface/60 p-5 text-center">
            <div className="text-[11px] font-bold uppercase tracking-wide text-dim">
              Geschätzte Note
            </div>
            <div className="mt-1 text-5xl font-extrabold tracking-tight text-primary">
              {result.grade_range || result.estimated_grade}
            </div>
            <div className="mt-1 text-xs text-dim">
              Wahrscheinlichste Note: PSA {result.estimated_grade}
            </div>
          </div>

          {result.centering && (
            <div className="rounded-2xl border border-edge bg-surface p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">Zentrierung</span>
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
              </div>
              <div className="mt-3 space-y-2.5 text-xs">
                <div>
                  <div className="mb-1 flex justify-between">
                    <span className="text-dim">Vorderseite · Links / Rechts</span>
                    <span className="font-bold">
                      {Math.round(result.centering.left)} / {Math.round(result.centering.right)}
                    </span>
                  </div>
                  <div className="flex h-2 overflow-hidden rounded-full bg-surface-light">
                    <div
                      className="bg-primary"
                      style={{ width: `${result.centering.left}%` }}
                    />
                    <div
                      className="bg-foreground/30"
                      style={{ width: `${result.centering.right}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="mb-1 flex justify-between">
                    <span className="text-dim">Vorderseite · Oben / Unten</span>
                    <span className="font-bold">
                      {Math.round(result.centering.top)} / {Math.round(result.centering.bottom)}
                    </span>
                  </div>
                  <div className="flex h-2 overflow-hidden rounded-full bg-surface-light">
                    <div className="bg-primary" style={{ width: `${result.centering.top}%` }} />
                    <div
                      className="bg-foreground/30"
                      style={{ width: `${result.centering.bottom}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {result.back && (
            <div className="rounded-2xl border border-edge bg-surface p-4">
              <div className="text-sm font-semibold">Rückseite · Zentrierung</div>
              {!result.back.centering ? (
                <div className="mt-2 text-xs text-dim">
                  Nicht erkannt – bitte Rückseite gerade, ganz im Bild und ohne Reflexion fotografieren
                  (dunkler, matter Untergrund). Die Ecken/Kanten der Rückseite werden trotzdem
                  bewertet.
                </div>
              ) : (
              <div className="mt-3 space-y-2.5 text-xs">
                <div>
                  <div className="mb-1 flex justify-between">
                    <span className="text-dim">Links / Rechts</span>
                    <span className="font-bold">
                      {Math.round(result.back.centering.left)} /{' '}
                      {Math.round(result.back.centering.right)}
                    </span>
                  </div>
                  <div className="flex h-2 overflow-hidden rounded-full bg-surface-light">
                    <div
                      className="bg-primary"
                      style={{ width: `${result.back.centering.left}%` }}
                    />
                    <div
                      className="bg-foreground/30"
                      style={{ width: `${result.back.centering.right}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="mb-1 flex justify-between">
                    <span className="text-dim">Oben / Unten</span>
                    <span className="font-bold">
                      {Math.round(result.back.centering.top)} /{' '}
                      {Math.round(result.back.centering.bottom)}
                    </span>
                  </div>
                  <div className="flex h-2 overflow-hidden rounded-full bg-surface-light">
                    <div
                      className="bg-primary"
                      style={{ width: `${result.back.centering.top}%` }}
                    />
                    <div
                      className="bg-foreground/30"
                      style={{ width: `${result.back.centering.bottom}%` }}
                    />
                  </div>
                </div>
                <div className="text-[10px] text-dim">
                  Toleranz Rückseite: PSA 10 ≤ 75/25 · PSA 9 ≤ 90/10
                </div>
              </div>
              )}
            </div>
          )}

          <div className="rounded-2xl border border-edge bg-surface p-4">
            <div className="text-sm font-semibold">Teilbewertung (0–10, schlechtere Seite)</div>
            <div className="mt-3 space-y-2.5 text-xs">
              {[
                ['Zentrierung', result.combined?.centering_score ?? result.centering_score],
                ['Ecken', result.combined?.corner_score ?? result.corner_score],
                ['Kanten', result.combined?.edge_score ?? result.edge_score],
                ['Oberfläche', result.combined?.surface ?? result.surface],
              ].map(([label, val]) => (
                <div key={String(label)} className="flex items-center gap-3">
                  <span className="w-24 shrink-0 text-dim">{label}</span>
                  <ScoreBar value={Number(val ?? 0)} />
                  <span className="w-9 shrink-0 text-right font-bold">
                    {val == null ? '—' : Number(val).toFixed(1)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {result.video && (
            <div className="rounded-2xl border border-edge bg-surface p-4 text-xs">
              <div className="text-sm font-semibold">Video-Analyse</div>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-dim">
                <span>
                  Frames genutzt: <span className="font-bold text-foreground">{result.video.frames_used}</span> /{' '}
                  {result.video.frames_sampled}
                </span>
                <span>
                  Relief: <span className="font-bold text-foreground">{result.video.relief}</span>
                </span>
                <span>
                  Oberfläche Video:{' '}
                  <span className="font-bold text-foreground">{result.video.surface}/10</span>
                </span>
                {(result.video.frames_front !== undefined || result.video.frames_back !== undefined) && (
                  <span>
                    Vorne/Hinten:{' '}
                    <span className="font-bold text-foreground">
                      {result.video.frames_front ?? 0} / {result.video.frames_back ?? 0} Frames
                    </span>
                  </span>
                )}
              </div>
            </div>
          )}

          {result.warnings && result.warnings.length > 0 && (
            <div className="rounded-2xl border border-edge bg-surface p-4">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <AlertTriangle size={15} className="text-amber-400" /> Hinweise
              </div>
              <ul className="mt-2 space-y-1.5 text-xs text-foreground/85">
                {result.warnings.map((w, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="text-dim">•</span>
                    <span>{w}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex items-start gap-2 px-1 text-[11px] leading-snug text-dim">
            <Info size={14} className="mt-0.5 shrink-0" />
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

      {/* Hinweis: so machst du gute Fotos */}
      <div className="mt-4 rounded-2xl border border-edge bg-surface p-4">
        <h2 className="text-sm font-bold">So machst du gute Fotos</h2>
        <div className="mt-3 space-y-3 text-xs leading-relaxed text-foreground/85">
          <div>
            <div className="font-semibold">Bildausschnitt</div>
            <p className="mt-0.5 text-dim">
              Die ganze Karte, schnurgerade, bildfüllend und flach auf einem einfarbigen dunklen
              Untergrund. Halte das Handy parallel zur Karte, direkt darüber.
            </p>
          </div>
          <div>
            <div className="font-semibold">Zentrierung</div>
            <p className="mt-0.5 text-dim">
              Wir vergleichen die Randbreiten: links gegen rechts (A und B), oben gegen unten. Für
              eine 10 toleriert PSA 55/45 auf der Vorderseite und 75/25 auf der Rückseite. Der
              ganze Rand muss sichtbar, scharf und ohne Spiegelung sein.
            </p>
          </div>
          <ul className="list-disc space-y-1.5 pl-4 text-dim">
            <li>Vorder- UND Rückseite: Die Note ist global, eine Seite allein reicht nicht.</li>
            <li>Karte ohne Hülle, Toploader oder Slab.</li>
            <li>
              Einfarbiger, matter Hintergrund, am besten dunkel oder farbig (kein Weiß – die
              Kartenränder gehen darin unter), weiches Licht, keine Reflexe.
            </li>
            <li>
              Ganze Karte im Bild, flach liegend, von oben fotografiert, ohne Neigung – ein
              schräges oder abgeschnittenes Foto lässt sich nicht auswerten.
            </li>
            <li>Scharfes, unbearbeitetes Foto in höchster verfügbarer Auflösung.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
