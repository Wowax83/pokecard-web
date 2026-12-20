'use client';

import { useEffect, useState } from 'react';
import { Card, TimeRange } from '@/types';
import {
  fmtEur,
  effectiveValue,
  getPortfolioHistory,
  type PortfolioHistoryPoint,
} from '@/lib/api';
import { useLanguage } from '@/lib/i18n';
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
  const { t } = useLanguage();
  const total = cards.reduce((s, c) => s + effectiveValue(c) * (c.quantity || 1), 0);
  const avg7 = cards.reduce((s, c) => s + c.avg7 * (c.quantity || 1), 0);
  const avg30 = cards.reduce((s, c) => s + c.avg30 * (c.quantity || 1), 0);
  const baseline = activePill === '7D' ? avg7 : avg30;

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

  const histPoints = history.map((h) => h.total_eur).filter((v) => v > 0);
  const points =
    histPoints.length >= 2
      ? histPoints
      : activePill === '7D'
        ? [avg7, total].filter((v) => v > 0)
        : [avg30, avg7, total].filter((v) => v > 0);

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
          <span className="rounded-full bg-surface-light px-2 py-0.5 text-[11px] font-bold text-dim">
            {activePill}
          </span>
        </div>

        <div className="mt-1.5 text-[38px] font-extrabold leading-none tracking-tight tabular-nums">
          {fmtEur(total)}
        </div>

        {hasTrend && (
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

        {points.length >= 2 && (
          <div className="mt-4">
            <Sparkline points={points} height={92} dot className="w-full" />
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
