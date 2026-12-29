'use client';

import { useEffect, useState } from 'react';
import { fmtEur, getPriceCompare, type PriceCompareSource } from '@/lib/api';

export default function PriceCompare({ tcg, cardId }: { tcg: 'pokemon' | 'op' | 'mtg'; cardId: string }) {
  const [sources, setSources] = useState<PriceCompareSource[]>([]);

  useEffect(() => {
    if (!cardId) return;
    let alive = true;
    getPriceCompare(tcg, cardId)
      .then((r) => { if (alive) setSources((r.sources || []).filter((x) => x.eur > 0)); })
      .catch(() => { if (alive) setSources([]); });
    return () => { alive = false; };
  }, [tcg, cardId]);

  if (sources.length < 2) return null;
  return (
    <div className="mt-2 rounded-xl border border-edge bg-surface p-2.5">
      <div className="mb-1.5 text-[10px] font-bold text-foreground/60">Preisvergleich</div>
      <div className="space-y-1">
        {sources.map((x, i) => (
          <div key={x.id} className="flex items-center justify-between gap-2 text-[10px]">
            <span className={`min-w-0 truncate ${i === 0 ? 'font-extrabold text-emerald-400' : 'text-foreground/60'}`}>
              {x.label}{x.note ? ` · ${x.note}` : ''}{i === 0 ? ' · günstigster' : ''}
            </span>
            <span className={`shrink-0 tabular-nums ${i === 0 ? 'font-extrabold text-emerald-400' : 'font-bold text-foreground/75'}`}>
              {fmtEur(x.eur)}
              {x.usd ? <span className="ml-1 text-[8px] font-semibold text-foreground/35">(${x.usd.toFixed(2)})</span> : null}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
