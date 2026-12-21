'use client';

import { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Card, TimeRange } from '@/types';
import {
  fmtEur,
  effectiveValue,
  getPortfolioHistory,
  type PortfolioHistoryPoint,
} from '@/lib/api';
import { useLanguage } from '@/lib/i18n';

const PILLS: TimeRange[] = ['7D', '1M', '3M', '6M', 'All'];
const DAYS: Record<TimeRange, number> = { '7D': 7, '1M': 30, '3M': 90, '6M': 180, All: 365 };
const HIDE_KEY = 'pokecard_hideTotal';

function fmtShort(v: number) {
  if (v >= 10000) return `${Math.round(v / 1000)}k €`;
  if (v >= 1000) return `${(v / 1000).toFixed(1)}k €`;
  if (v >= 100) return `${Math.round(v)} €`;
  return `${v.toFixed(2)} €`;
}

function fmtDay(d: string) {
  if (!d) return '';
  const dt = new Date(d);
  return dt.toLocaleDateString('de-DE', { day: 'numeric', month: 'short' });
}

function PortfolioChart({
  points,
  dates,
  hidden,
}: {
  points: number[];
  dates: string[];
  hidden: boolean;
}) {
  const W = 320;
  const H = 132;
  const padL = hidden ? 8 : 44;
  const padR = 10;
  const padT = 14;
  const padB = 24;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const n = points.length;
  const first = points[0];
  const last = points[n - 1];
  const up = last >= first;
  const col = up ? 'var(--gain)' : 'var(--loss)';
  const min = Math.min(...points);
  const max = Math.max(...points);
  const spread = max - min;
  const yMin = spread > 0 ? min - spread * 0.18 : min * 0.98;
  const yMax = spread > 0 ? max + spread * 0.18 : max * 1.02 || min + 1;

  const x = (i: number) => padL + (innerW * i) / (n - 1);
  const y = (v: number) => padT + innerH - ((v - yMin) / (yMax - yMin || 1)) * innerH;

  const pts = points.map((v, i) => [x(i), y(v)] as [number, number]);

  // Geglättete Kurve (Catmull-Rom → kubische Bézier)
  let pathD = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < n - 1; i++) {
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
  const baseY = padT + innerH;
  const areaD = `${pathD} L${pts[n - 1][0]},${baseY} L${pts[0][0]},${baseY} Z`;

  const ticks = [yMax, (yMin + yMax) / 2, yMin];
  const gid = up ? 'pf-up' : 'pf-down';
  const lastPt = pts[n - 1];

  // Scrubbing: Punkt per Ziehen/Tippen entlang der Kurve auswählen
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [active, setActive] = useState<number | null>(null);
  const activeIdx = active != null && active >= 0 && active < n ? active : null;

  const pickAt = (clientX: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const r = svg.getBoundingClientRect();
    if (!r.width) return;
    const sx = ((clientX - r.left) / r.width) * W;
    const t = (sx - padL) / innerW;
    const i = Math.max(0, Math.min(n - 1, Math.round(t * (n - 1))));
    setActive(i);
  };

  const aPt = activeIdx != null ? pts[activeIdx] : null;
  const aVal = activeIdx != null ? points[activeIdx] : 0;
  const aDate = activeIdx != null ? dates[activeIdx] : '';
  const aUp = activeIdx != null && activeIdx > 0 ? aVal >= points[0] : true;
  const aCol = activeIdx != null && activeIdx > 0 ? (aUp ? 'var(--gain)' : 'var(--loss)') : col;

  const tipText =
    activeIdx != null
      ? `${aDate ? fmtDay(aDate) + ' · ' : ''}${hidden ? '•••• €' : fmtEur(aVal)}`
      : '';
  const tipW = hidden ? 82 : 118;
  const tipX =
    aPt != null ? Math.max(padL + 2, Math.min(W - padR - tipW, aPt[0] - tipW / 2)) : 0;
  const tipY = aPt != null ? (aPt[1] < padT + 30 ? aPt[1] + 14 : aPt[1] - 34) : 0;

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${W} ${H}`}
      className="mt-3 w-full touch-pan-y select-none overflow-visible"
      onPointerDown={(e) => {
        pickAt(e.clientX);
      }}
      onPointerMove={(e) => {
        if (active != null) pickAt(e.clientX);
      }}
      onPointerUp={(e) => {
        if (e.pointerType === 'mouse') {
          // Maus: Auswahl behalten, bis die Fläche verlassen wird
        }
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse') setActive(null);
      }}
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={col} stopOpacity="0.30" />
          <stop offset="100%" stopColor={col} stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* dezente Rasterlinien + Y-Beschriftung */}
      {ticks.map((tv, i) => (
        <g key={i}>
          <line
            x1={padL}
            y1={y(tv)}
            x2={W - padR}
            y2={y(tv)}
            stroke="var(--edge)"
            strokeWidth={1}
            strokeDasharray={i === 1 ? '2 4' : undefined}
            opacity={i === 1 ? 0.6 : 1}
          />
          {!hidden && (
            <text
              x={padL - 8}
              y={y(tv) + 3.5}
              textAnchor="end"
              fontSize={10}
              fill="var(--dim)"
            >
              {fmtShort(tv)}
            </text>
          )}
        </g>
      ))}

      {/* Fläche + Linie */}
      <path d={areaD} fill={`url(#${gid})`} />
      <path
        d={pathD}
        fill="none"
        stroke={col}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Aktiver Punkt (Crosshair) */}
      {activeIdx != null && aPt && (
        <>
          <line
            x1={aPt[0]}
            y1={padT}
            x2={aPt[0]}
            y2={baseY}
            stroke={aCol}
            strokeOpacity={0.5}
            strokeWidth={1}
            strokeDasharray="3 3"
          />
          <circle cx={aPt[0]} cy={aPt[1]} r={7} fill={aCol} opacity={0.2} />
          <circle cx={aPt[0]} cy={aPt[1]} r={3.6} fill={aCol} />
          <circle cx={aPt[0]} cy={aPt[1]} r={1.5} fill="var(--surface)" />
          <g pointerEvents="none">
            <rect
              x={tipX}
              y={tipY}
              width={tipW}
              height={20}
              rx={7}
              fill="var(--surface-light)"
              stroke="var(--edge)"
              strokeWidth={0.8}
            />
            <text
              x={tipX + tipW / 2}
              y={tipY + 13.5}
              textAnchor="middle"
              fontSize={9.5}
              fontWeight={700}
              fill="var(--foreground)"
            >
              {tipText}
            </text>
          </g>
        </>
      )}

      {/* Endpunkt (nur wenn kein Punkt ausgewählt) */}
      {activeIdx == null && (
        <>
          <circle cx={lastPt[0]} cy={lastPt[1]} r={6} fill={col} opacity={0.18} />
          <circle cx={lastPt[0]} cy={lastPt[1]} r={3.2} fill={col} />
          <circle cx={lastPt[0]} cy={lastPt[1]} r={1.3} fill="var(--surface)" />
        </>
      )}

      {/* X-Beschriftung: Start / Mitte / Ende */}
      {[0, Math.floor((n - 1) / 2), n - 1].map((idx, k) => (
        <text
          key={idx}
          x={x(idx)}
          y={H - 6}
          textAnchor={k === 0 ? 'start' : k === 2 ? 'end' : 'middle'}
          fontSize={10}
          fill="var(--dim)"
        >
          {dates[idx] ? fmtDay(dates[idx]) : ''}
        </text>
      ))}
    </svg>
  );
}

export default function PortfolioHeader({
  cards,
  activePill,
  onTimeRangeChange,
}: {
  cards: Card[];
  activePill: TimeRange;
  onTimeRangeChange: (t: TimeRange) => void;
}) {
  const { t } = useLanguage();
  const total = cards.reduce((s, c) => s + effectiveValue(c) * (c.quantity || 1), 0);
  const avg7 = cards.reduce((s, c) => s + c.avg7 * (c.quantity || 1), 0);
  const avg30 = cards.reduce((s, c) => s + c.avg30 * (c.quantity || 1), 0);
  const baseline = activePill === '7D' ? avg7 : avg30;

  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    try {
      setHidden(localStorage.getItem(HIDE_KEY) === '1');
    } catch {
      /* ignore */
    }
  }, []);
  const toggleHidden = () => {
    const next = !hidden;
    setHidden(next);
    try {
      localStorage.setItem(HIDE_KEY, next ? '1' : '0');
    } catch {
      /* ignore */
    }
  };

  const [history, setHistory] = useState<PortfolioHistoryPoint[]>([]);
  useEffect(() => {
    let cancelled = false;
    getPortfolioHistory(DAYS[activePill])
      .then((h) => {
        if (!cancelled) setHistory(h);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activePill, cards.length]);

  const hist = history.filter((h) => h.total_eur > 0);
  const histPoints = hist.map((h) => h.total_eur);
  const histDates = hist.map((h) => h.date);
  const points =
    histPoints.length >= 2
      ? histPoints
      : activePill === '7D'
        ? [avg7, total].filter((v) => v > 0)
        : [avg30, avg7, total].filter((v) => v > 0);
  const dates = histPoints.length >= 2 ? histDates : points.map(() => '');

  // Trend aus der echten Historie des gewählten Zeitraums; avg7/avg30 nur als Fallback
  let abs = 0;
  let pct = 0;
  let hasTrend = false;
  if (histPoints.length >= 2 && histPoints[0] > 0) {
    abs = histPoints[histPoints.length - 1] - histPoints[0];
    pct = (abs / histPoints[0]) * 100;
    hasTrend = true;
  } else if (baseline > 0) {
    abs = total - baseline;
    pct = (abs / baseline) * 100;
    hasTrend = true;
  }
  const up = abs >= 0;

  return (
    <header className="px-4 pt-7">
      <div className="rounded-3xl border border-edge bg-surface/80 p-5 shadow-[0_10px_40px_-20px_rgba(0,0,0,0.9)]">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-dim">
            {t('portfolio.total')}
          </span>
          <div className="flex items-center gap-1.5">
            <span className="rounded-full bg-surface-light px-2 py-0.5 text-[11px] font-bold text-dim">
              {activePill}
            </span>
            <button
              onClick={toggleHidden}
              aria-label={hidden ? t('portfolio.show') : t('portfolio.hide')}
              className="flex h-7 w-7 items-center justify-center rounded-full bg-surface-light text-dim transition-colors hover:text-foreground"
            >
              {hidden ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
        </div>

        <div className="mt-1.5 text-[38px] font-extrabold leading-none tracking-tight tabular-nums">
          {hidden ? '•••••• €' : fmtEur(total)}
        </div>

        {hasTrend && !hidden && (
          <div className="mt-2.5 flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${
                up ? 'bg-gain/15 text-gain' : 'bg-loss/15 text-loss'
              }`}
            >
              {up ? '▲' : '▼'} {fmtEur(Math.abs(abs))} ({Math.abs(pct).toFixed(1)}%)
            </span>
            <span className="text-xs text-dim">{activePill}</span>
          </div>
        )}

        {points.length >= 2 ? (
          <PortfolioChart points={points} dates={dates} hidden={hidden} />
        ) : (
          <div className="mt-4 rounded-2xl border border-dashed border-edge py-6 text-center text-xs text-dim">
            {t('portfolio.noHistory')}
          </div>
        )}

        <div className="mt-4 flex gap-1 rounded-full bg-surface-light/70 p-1">
          {PILLS.map((p) => (
            <button
              key={p}
              onClick={() => onTimeRangeChange(p)}
              className={`flex-1 rounded-full py-1.5 text-xs font-bold transition-colors ${
                activePill === p ? 'bg-primary text-background' : 'text-dim'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}
