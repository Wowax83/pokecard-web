'use client';

import { useState } from 'react';
import { Card, SortMode, TimeRange } from '@/types';
import { fmtEur, effectivePrice, imageUrl } from '@/lib/api';
import CardDetail from '@/components/CardDetail';

const SORTS: { id: SortMode; label: string }[] = [
  { id: 'value', label: 'Wert' },
  { id: 'name', label: 'Name' },
  { id: 'new', label: 'Neu' },
];

export default function CollectionList({
  cards,
  sortMode,
  onSort,
  withDelete,
  onDelete,
  timeRange,
}: {
  cards: Card[];
  sortMode: SortMode;
  onSort: (s: SortMode) => void;
  withDelete: boolean;
  onDelete: (id: number) => void;
  timeRange: TimeRange;
}) {
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);

  if (selectedCard) {
    return (
      <CardDetail
        card={selectedCard}
        onBack={() => setSelectedCard(null)}
        onDelete={() => {
          onDelete(selectedCard.id);
          setSelectedCard(null);
        }}
      />
    );
  }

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
          const title = c.number ? `${c.name} | ${c.number}` : c.name;

          let trend: { cls: string; text: string } | null = null;
          const base = timeRange === '7D' ? c.avg7 : c.avg30;
          if (base > 0 && p > 0) {
            const pct = (p - base) / base * 100;
            const abs = p - base;
            if (pct > 1) {
              trend = { cls: 'up', text: `↗ +${fmtEur(abs)} (+${pct.toFixed(0)}%)` };
            } else if (pct < -1) {
              trend = { cls: 'down', text: `↘ ${fmtEur(abs)} (${pct.toFixed(0)}%)` };
            } else {
              trend = { cls: 'flat', text: '→ 0%' };
            }
          }

          const details = [c.grade, c.set_name].filter(Boolean).join(' · ');

          return (
            <div
              key={c.id}
              onClick={() => setSelectedCard(c)}
              className="mb-2.5 flex cursor-pointer items-center gap-3 rounded-2xl border border-[#232329] bg-[#141416] px-3.5 py-3"
            >
              {(c.image_url || c.card_id) && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={c.image_url || imageUrl(c.card_id || '')}
                  alt={c.name}
                  loading="lazy"
                  className="h-[64px] w-[46px] shrink-0 rounded-md bg-black object-contain shadow-md"
                />
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-[17px] font-bold">{priceText}</span>
                  {trend && (
                    <span
                      className={`rounded-lg px-2 py-0.5 text-[11px] font-bold ${
                        trend.cls === 'up'
                          ? 'bg-[#1E3A32] text-[#34C48C]'
                          : trend.cls === 'down'
                            ? 'bg-[#3A1E1E] text-[#E5484D]'
                            : 'bg-[#1C1C1F] text-[#8E8E93]'
                      }`}
                    >
                      {trend.text}
                    </span>
                  )}
                </div>
                <div className="mt-1 truncate text-sm font-semibold">{title}</div>
                {details && (
                  <div className="mt-0.5 text-[11px] text-[#8E8E93]">{details}</div>
                )}
              </div>
              {withDelete && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(c.id);
                  }}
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
