'use client';

import { Card, TimeRange } from '@/types';
import { fmtEur, effectiveValue } from '@/lib/api';
import Sparkline from './Sparkline';

const PILLS: TimeRange[] = ['7D', '1M', '3M', '6M', 'All'];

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

  const points =
    activePill === '7D'
      ? [avg7, total].filter((v) => v > 0)
      : [avg30, avg7, total].filter((v) => v > 0);

  return (
    <header className="px-5 pt-12 pb-2 text-center">
      <h1 className="text-5xl font-extrabold tracking-tight">{fmtEur(total)}</h1>
      <div className={`mt-1 text-[15px] font-semibold ${trendClass}`}>
        {trendText}
      </div>
      {points.length >= 2 && (
        <Sparkline
          points={points}
          height={84}
          dot
          className="mx-auto mt-2 w-full max-w-[560px]"
        />
      )}
      <div className="mt-4 flex justify-center gap-1.5">
        {PILLS.map((p) => (
          <button
            key={p}
            onClick={() => onTimeRangeChange(p)}
            className={`rounded-full px-4 py-1.5 text-[13px] font-semibold ${
              activePill === p ? 'bg-foreground text-background' : 'bg-surface-light text-foreground'
            }`}
          >
            {p}
          </button>
        ))}
      </div>
    </header>
  );
}
