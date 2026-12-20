'use client';

import { useEffect, useState } from 'react';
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

export default function PriceChart({
  cardId,
  language,
  value,
}: {
  cardId: string;
  language?: string;
  value?: number;
}) {
  const [range, setRange] = useState<RangeId>('1M');
  const [history, setHistory] = useState<HistoryPoint[]>([]);
  const { t } = useLanguage();

  useEffect(() => {
    let cancelled = false;
    const days = RANGES.find((r) => r.id === range)?.days || 30;
    getCardHistory(cardId, days)
      .then((h) => {
        if (!cancelled) setHistory(h);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [cardId, range]);

  const rawVals = history
    .map((h) => {
      if (language === 'EN' && h.price_en > 0) return h.price_en;
      if (language === 'DE' && h.price_de > 0) return h.price_de;
      return h.price_eur;
    })
    .filter((v) => v > 0);

  if (rawVals.length < 2) return null;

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

  const curY = y(current);
  const last = pts[pts.length - 1];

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

      <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 w-full">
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

        <line
          x1={padL}
          y1={curY}
          x2={W - padR}
          y2={curY}
          stroke="#f5a623"
          strokeWidth={1}
          strokeDasharray="4 4"
        />

        <path d={areaD} fill="url(#pcFill)" />
        <path d={pathD} fill="none" stroke="#34c48c" strokeWidth={2} strokeLinecap="round" />

        <circle cx={last[0]} cy={last[1]} r={4} fill="#f5a623" />
        <rect
          x={last[0] - 34}
          y={last[1] - 28}
          width={68}
          height={18}
          rx={9}
          fill="#f5a623"
        />
        <text
          x={last[0]}
          y={last[1] - 15}
          textAnchor="middle"
          fontSize={10}
          fontWeight={700}
          fill="#1a1a1a"
        >
          {fmtEur(current)}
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
    </div>
  );
}
