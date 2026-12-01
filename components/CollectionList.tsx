'use client';

import { Card, SortMode } from '@/types';
import { fmtEur, effectivePrice, imageUrl } from '@/lib/api';
import Sparkline from './Sparkline';

const SORTS: { id: SortMode; label: string }[] = [
  { id: 'value', label: 'Wert' },
  { id: 'name', label: 'Name' },
  { id: 'new', label: 'Neu' },
];

function miniPoints(c: Card): number[] {
  return [c.avg30, c.avg7, effectivePrice(c)].filter((v) => v > 0);
}

export default function CollectionList({
  cards,
  sortMode,
  onSort,
  withDelete,
  onDelete,
}: {
  cards: Card[];
  sortMode: SortMode;
  onSort: (s: SortMode) => void;
  withDelete: boolean;
  onDelete: (id: number) => void;
}) {
  const sorted = [...cards].sort((a, b) => {
    if (sortMode === 'value') return effectivePrice(b) - effectivePrice(a);
    if (sortMode === 'name') return (a.name || '').localeCompare(b.name || '');
    return b.id - a.id;
  });

  if (!cards.length) {
    return (
      <div className="px-5 py-10 text-center text-[15px] text-[#8E8E93]">
        Noch keine Karten.
      </div>
    );
  }

  return (
    <div>
      {withDelete && (
        <div className="flex gap-1.5 px-5 pt-2">
          {SORTS.map(({ id, label }) => (
            <button
              key={id}
              onClick={() => onSort(id)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                sortMode === id
                  ? 'border-[#1C1C1F] bg-[#1C1C1F] text-white'
                  : 'border-[#232329] text-[#8E8E93]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      <div className="px-4 pt-2 pb-5">
        {sorted.map((c) => {
          const p = effectivePrice(c);
          const priceText =
            p > 0 ? fmtEur(p) : c.price_usd > 0 ? `$${c.price_usd.toFixed(2)}` : '—';
          const meta = [c.set_name, c.number, c.grade].filter(Boolean).join(' · ');
          const pts = miniPoints(c);
          return (
            <div
              key={c.id}
              className="mb-2.5 flex items-center gap-3 rounded-2xl border border-[#232329] bg-[#141416] px-3.5 py-3"
            >
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold">{c.name}</div>
                {meta && (
                  <div className="mt-0.5 text-[11px] text-[#8E8E93]">{meta}</div>
                )}
              </div>
              <div className="shrink-0 text-[15px] font-bold">{priceText}</div>
              {pts.length >= 2 && (
                <Sparkline points={pts} width={46} height={22} />
              )}
              {c.card_id && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={imageUrl(c.card_id)}
                  alt={c.name}
                  loading="lazy"
                  className="h-[60px] w-[44px] shrink-0 rounded-md bg-black object-contain shadow-md"
                />
              )}
              {withDelete && (
                <button
                  onClick={() => onDelete(c.id)}
                  aria-label="Entfernen"
                  className="px-1 text-lg text-[#8E8E93]"
                >
                  ✕
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
