'use client';

import { Card } from '@/types';
import { fmtEur, effectivePrice } from '@/lib/api';
import Sparkline from './Sparkline';

const PILLS = ['7D', '1M', '3M', '6M', 'All'];

export default function PortfolioHeader({ cards }: { cards: Card[] }) {
  const total = cards.reduce((s, c) => s + effectivePrice(c), 0);
  const avg7 = cards.reduce((s, c) => s + c.avg7, 0);
  const avg30 = cards.reduce((s, c) => s + c.avg30, 0);

  let trendClass = 'text-[#8E8E93]';
  let trendText = '→ €0,00 (0%)';
  if (avg30 > 0) {
    const abs = total - avg30;
    const pct = (abs / avg30) * 100;
    if (pct > 1) {
      trendClass = 'text-[#34C48C]';
      trendText = `↗ +${fmtEur(abs)} (+${pct.toFixed(1)}%)`;
    } else if (pct < -1) {
      trendClass = 'text-[#E5484D]';
      trendText = `↘ -${fmtEur(Math.abs(abs))} (${pct.toFixed(1)}%)`;
    } else {
      trendText = `→ ${fmtEur(abs)} (${pct.toFixed(1)}%)`;
    }
  }

  const points =
    avg30 > 0 && avg7 > 0 && total > 0
      ? [avg30, avg7, total]
      : total > 0
        ? [total, total]
        : [];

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
          className="mx-auto mt-2 w-full max-w-[560px]"
        />
      )}
      <div className="mt-4 flex justify-center gap-1.5">
        {PILLS.map((p, i) => (
          <button
            key={p}
            className={`rounded-full px-4 py-1.5 text-[13px] font-semibold ${
              i === 1 ? 'bg-white text-black' : 'bg-[#1C1C1F] text-white'
            }`}
          >
            {p}
          </button>
        ))}
      </div>
    </header>
  );
}
