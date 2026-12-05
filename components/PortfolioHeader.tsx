'use client';

import { useEffect, useState } from 'react';
import { Card, TimeRange } from '@/types';
import { fmtEur, effectiveValue, getPortfolioHistory, type PortfolioHistoryPoint } from '@/lib/api';
import Sparkline from './Sparkline';

const PILLS: TimeRange[] = ['7D', '1M', '3M', '6M', 'All'];
const DAYS: Record<TimeRange, number> = { '7D': 7, '1M': 30, '3M': 90, '6M': 180, All: 365 };

export default function PortfolioHeader({
  cards,
  activePill,
  onTimeRangeChange,
}: {
  cards: Card[];
  activePill: TimeRange;
  onTimeRangeChange: (t: TimeRange) => void;
}) {
  const total = cards.reduce((s, c) => s + effectiveValue(c) * (c.quantity || 1), 0);
  const avg7 = cards.reduce((s, c) => s + c.avg7 * (c.quantity || 1), 0);
  const avg30 = cards.reduce((s, c) => s + c.avg30 * (c.quantity || 1), 0);

  const baseline = activePill === '7D' ? avg7 : avg30;

  let trendClass = 'text-dim';
  let trendText = '→ €0,00 (0%)';
  if (baseline > 0) {
    const abs = total - baseline;
    const pct = (abs / baseline) * 100;
    if (pct > 1) {
      trendClass = 'text-gain';
      trendText = `↗ +${fmtEur(abs)} (+${pct.toFixed(1)}%)`;
    } else if (pct < -1) {
      trendClass = 'text-loss';
      trendText = `↘ -${fmtEur(Math.abs(abs))} (${pct.toFixed(1)}%)`;
    } else {
      trendText = `→ ${fmtEur(abs)} (${pct.toFixed(1)}%)`;
    }
  }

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
  }, [activePill]);

  const histPoints = history.map((h) => h.total_eur);
  const points =
    histPoints.length >= 2
      ? histPoints
      : activePill === '7D'
        ? [avg7, total].filter((v) => v > 0)
        : [avg30, avg7, total].filter((v) => v > 0);

  return (
    <header className="px-5 pt-12 pb-2 text-center">
      <h1 className="text-5xl font-extrabold tracking-tight">{fmtEur(total)}</h1>
      <div className={`mt-1 text-[15px] font-semibold ${trendClass}`}>
        {trendText}
      </div>
      {points.length >= 2 && (
        <div className="mx-auto mt-3 w-full max-w-[560px] border-t border-gain/40 pt-3">
          <Sparkline points={points} height={84} dot className="w-full" />
        </div>
      )}
      <div className="mt-4 flex justify-center gap-1.5">
        {PILLS.map((p) => (
          <button
            key={p}
            onClick={() => onTimeRangeChange(p)}
            className={`rounded-full px-4 py-1.5 text-[13px] font-semibold ${
              activePill === p ? 'bg-surface-light text-foreground' : 'bg-surface text-dim'
            }`}
          >
            {p}
          </button>
        ))}
      </div>
    </header>
  );
}
