'use client';

import { useEffect, useRef, useState } from 'react';
import { getCardHistory, fmtEur, type HistoryPoint } from '@/lib/api';
import { useLanguage } from '@/lib/i18n';

const RANGES = [
  { id: '1W', days: 7 },
  { id: '1M', days: 30 },
  { id: '3M', days: 90 },
  { id: '6M', days: 180 },
  { id: '1J', days: 365 },
  { id: 'MAX', days: 730 },
] as const;

type RangeId = (typeof RANGES)[number]['id'];

function axisFmt(v: number) {
  return `${Math.round(v)} €`;
}

const COND_FACTORS: Record<string, number> = { M: 1, NM: 1, EX: 0.85, GD: 0.7, LP: 0.5, PL: 0.3, PO: 0.15 };
const COND_LABELS: [string, string][] = [
  ['NM', 'NM'], ['EX', 'EX'], ['GD', 'GD'], ['LP', 'LP'], ['PL', 'PL'], ['PO', 'PO'],
];

export default function PriceChart({
  cardId,
  language,
  value,
  grade,
  condition,
}: {
  cardId: string;
  language?: string;
  value?: number;
  grade?: string;
  condition?: string;
}) {
  const [condView, setCondView] = useState<string>((condition || 'NM').toUpperCase());
  const [range, setRange] = useState<RangeId>('1M');
  const [history, setHistory] = useState<HistoryPoint[]>([]);
  const { t } = useLanguage();
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    if (condition && !grade) setCondView((condition || 'NM').toUpperCase());
  }, [condition, grade]);

  useEffect(() => {
    let cancelled = false;
    const days = RANGES.find((r) => r.id === range)?.days || 30;
    getCardHistory(cardId, days, grade)
      .then((h) => {
        if (!cancelled) setHistory(h);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [cardId, range, grade]);

  const rawVals = history
    .map((h) => {
      const base =
        language === 'EN' && h.price_en > 0
          ? h.price_en
          : language === 'DE' && h.price_de > 0
            ? h.price_de
            : h.price_eur;
      if (grade) return base;
      const cv = condView.toUpperCase();
      if (cv === 'LP' && (h.price_lp || 0) > 0) return h.price_lp || 0;
      if (cv === 'PL' && (h.price_pl || 0) > 0) return h.price_pl || 0;
      if (cv === 'PO' && (h.price_po || 0) > 0) return h.price_po || 0;
      if (cv === 'NM' && (h.price_nm || 0) > 0) return h.price_nm || 0;
      return base * (COND_FACTORS[cv] ?? 1);
    })
    .filter((v) => v > 0);

  if (rawVals.length < 2) {
    if (grade) {
      // Graded-Verlauf wird erst seit Kurzem aufgezeichnet (Tages-Snapshots + PMC-Anker)
      return (
        <div className="mt-4 rounded-2xl border border-dashed border-edge bg-surface p-4 text-center">
          <div className="text-sm font-semibold text-foreground">{t('detail.priceHistory')}</div>
          <div className="mt-1 text-xs text-dim">
            Graded-Verlauf ({grade}) wird täglich aufgebaut – hier erscheint die Kurve, sobald
            mindestens zwei Tageswerte vorliegen.
          </div>
        </div>
      );
    }
    return null;
  }

  // Auf den aktuell angezeigten Kartenwert skalieren (kann durch Zustand/Sprache/
  // manuellen Graded-Preis vom reinen Marktpreis abweichen) — sonst zeigt der Chart
  // einen anderen Preis als die Detailansicht.
  const lastRaw = rawVals[rawVals.length - 1];
  const scale = value && value > 0 && lastRaw > 0 ? value / lastRaw : 1;
  const vals = rawVals.map((v) => v * scale);

  const current = vals[vals.length - 1];
  const first = vals[0];
  const abs = current - first;
  const pct = first > 0 ? (abs / first) * 100 : 0;
  const up = abs >= 0;

  // Chart-Geometrie
  const W = 320;
  const H = 170;
  const padL = 44;
  const padR = 14;
  const padT = 12;
  const padB = 26;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const spread = max - min || 1;
  const yMin = min - spread * 0.12;
  const yMax = max + spread * 0.12;

  const x = (i: number) => padL + (innerW * i) / (vals.length - 1);
  const y = (v: number) => padT + innerH - ((v - yMin) / (yMax - yMin)) * innerH;

  const pts = vals.map((v, i) => [x(i), y(v)] as [number, number]);

  // Catmull-Rom -> kubische Bezier
  let pathD = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    pathD += ` C${c1x},${c1y} ${c2x},${c2y} ${p2[0]},${p2[1]}`;
  }
  const areaD = `${pathD} L${pts[pts.length - 1][0]},${padT + innerH} L${pts[0][0]},${padT + innerH} Z`;

  const tickCount = 4;
  const ticks = Array.from(
    { length: tickCount + 1 },
    (_, i) => yMin + ((yMax - yMin) * i) / tickCount,
  );

  const dates = history.map((h) => h.date);
  const fmtDate = (d: string) => {
    const dt = new Date(d);
    return dt.toLocaleDateString('de-DE', { day: 'numeric', month: 'short' });
  };
  const xLabels = [0, Math.floor((dates.length - 1) / 2), dates.length - 1];

  // Scrubbing: Punkt per Ziehen/Tippen entlang der Kurve auswählen
  const activeIdx = active != null && active >= 0 && active < vals.length ? active : null;
  const pickAt = (clientX: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const r = svg.getBoundingClientRect();
    if (!r.width) return;
    const sx = ((clientX - r.left) / r.width) * W;
    const t = (sx - padL) / innerW;
    setActive(Math.max(0, Math.min(vals.length - 1, Math.round(t * (vals.length - 1)))));
  };

  const sel = activeIdx ?? vals.length - 1;
  const selPt = pts[sel];
  const selVal = vals[sel];
  const selY = y(selVal);
  const selLabel = activeIdx != null && dates[sel] ? `${fmtDate(dates[sel])} · ${fmtEur(selVal)}` : fmtEur(selVal);
  const pillW = activeIdx != null ? 128 : 68;
  const pillX = Math.max(padL + 2, Math.min(W - padR - pillW, selPt[0] - pillW / 2));
  const pillY = selPt[1] < padT + 30 ? selPt[1] + 12 : selPt[1] - 28;

  return (
    <div className="mt-4 overflow-hidden rounded-2xl border border-edge bg-surface p-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-foreground">{t('detail.priceHistory')}</span>
        <span className="text-xs">{language === 'EN' ? '🇬🇧' : '🇩🇪'}</span>
      </div>

      <div className="mt-2">
        <div className="text-2xl font-bold text-foreground">{fmtEur(current)}</div>
        <div className={`text-xs font-semibold ${up ? 'text-gain' : 'text-loss'}`}>
          {up ? '+' : ''}
          {fmtEur(abs)} ({up ? '+' : ''}
          {pct.toFixed(1)} %) · {range}
        </div>
      </div>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="mt-2 w-full touch-pan-y select-none"
        onPointerDown={(e) => pickAt(e.clientX)}
        onPointerMove={(e) => {
          if (active != null) pickAt(e.clientX);
        }}
        onPointerLeave={(e) => {
          if (e.pointerType === 'mouse') setActive(null);
        }}
      >
        <defs>
          <linearGradient id="pcFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#34c48c" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#34c48c" stopOpacity="0" />
          </linearGradient>
        </defs>

        {ticks.map((tv, i) => (
          <g key={i}>
            <line x1={padL} y1={y(tv)} x2={W - padR} y2={y(tv)} stroke="var(--edge)" strokeWidth={1} />
            <text x={padL - 5} y={y(tv) + 3} textAnchor="end" fontSize={9} fill="var(--dim)">
              {axisFmt(tv)}
            </text>
          </g>
        ))}

        {activeIdx != null && (
          <line
            x1={selPt[0]}
            y1={padT}
            x2={selPt[0]}
            y2={padT + innerH}
            stroke="var(--foreground)"
            strokeOpacity={0.35}
            strokeWidth={1}
            strokeDasharray="3 3"
          />
        )}

        <line
          x1={padL}
          y1={selY}
          x2={W - padR}
          y2={selY}
          stroke="#f5a623"
          strokeWidth={1}
          strokeDasharray="4 4"
        />

        <path d={areaD} fill="url(#pcFill)" />
        <path d={pathD} fill="none" stroke="#34c48c" strokeWidth={2} strokeLinecap="round" />

        <circle cx={selPt[0]} cy={selPt[1]} r={4} fill="#f5a623" />
        <rect x={pillX} y={pillY} width={pillW} height={18} rx={9} fill="#f5a623" />
        <text
          x={pillX + pillW / 2}
          y={pillY + 13}
          textAnchor="middle"
          fontSize={10}
          fontWeight={700}
          fill="#1a1a1a"
        >
          {selLabel}
        </text>

        {xLabels.map((idx) => (
          <text
            key={idx}
            x={x(idx)}
            y={H - 8}
            textAnchor={idx === 0 ? 'start' : idx === dates.length - 1 ? 'end' : 'middle'}
            fontSize={9}
            fill="var(--dim)"
          >
            {fmtDate(dates[idx])}
          </text>
        ))}
      </svg>

      <div className="mt-3 flex gap-1.5">
        {RANGES.map((r) => (
          <button
            key={r.id}
            onClick={() => setRange(r.id)}
            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
              range === r.id ? 'bg-surface-light text-foreground' : 'text-dim'
            }`}
          >
            {r.id}
          </button>
        ))}
      </div>
      {!grade && (
        <div className="mt-2 flex flex-wrap items-center gap-1">
          <span className="mr-1 text-[10px] font-bold uppercase tracking-wide text-dim">Zustand</span>
          {COND_LABELS.map(([code, label]) => (
            <button
              key={code}
              onClick={() => setCondView(code)}
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold transition ${
                condView === code ? 'bg-primary text-background' : 'bg-white/5 text-dim'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
