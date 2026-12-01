'use client';

import { fmtEur } from '@/lib/api';

export interface CardDetailData {
  name: string;
  image_url: string;
  price_eur: number;
  price_usd: number;
  avg30: number;
  number?: string;
  set_name?: string;
  grade?: string;
}

export default function CardDetail({
  card,
  onBack,
  onAdd,
  onDelete,
}: {
  card: CardDetailData;
  onBack: () => void;
  onAdd?: (card: CardDetailData) => void;
  onDelete?: () => void;
}) {
  const price = card.price_eur > 0 ? card.price_eur : card.price_usd;
  const avg30 = card.avg30 || 0;
  const change = avg30 > 0 ? ((price - avg30) / avg30) * 100 : 0;
  const absChange = avg30 > 0 ? price - avg30 : 0;
  const down = change < 0;

  return (
    <div className="mt-6 px-4 pb-5">
      <div className="mb-4 flex items-center gap-3">
        <button onClick={onBack} className="text-sm font-semibold text-[#34C4A4]">
          ←
        </button>
        <h3 className="flex-1 truncate text-center text-lg font-bold">{card.name}</h3>
        <span className="w-6" />
      </div>

      <div className="flex justify-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={card.image_url} alt={card.name} className="w-60 rounded-xl" />
      </div>

      {(card.number || card.set_name || card.grade) && (
        <div className="mt-3 text-center text-xs text-[#8E8E93]">
          {[card.number, card.set_name, card.grade].filter(Boolean).join(' · ')}
        </div>
      )}

      <div className="mt-4 flex items-center justify-between">
        <span className="text-sm font-semibold text-[#8E8E93]">Preise</span>
        <span className="rounded bg-[#E5484D]/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#E5484D]">
          Live
        </span>
      </div>

      <div className="mt-2 rounded-xl border border-[#232329] bg-[#141416] p-4">
        <div className="flex items-center justify-between">
          <span className="text-sm text-[#8E8E93]">Ø Preis</span>
          <span className="text-xl font-bold">{price > 0 ? fmtEur(price) : '—'}</span>
        </div>
        <div className="mt-3 flex items-center justify-between">
          <span
            className={`rounded px-2 py-1 text-xs font-semibold ${
              down
                ? 'bg-[#E5484D]/15 text-[#E5484D]'
                : 'bg-[#34C48C]/15 text-[#34C48C]'
            }`}
          >
            {down ? '↓' : '↑'} {down ? '-' : '+'}
            {fmtEur(Math.abs(absChange))} ({change.toFixed(0)}%)
          </span>
          <span className="text-xs text-[#8E8E93]">letzte 30 Tage</span>
        </div>
      </div>

      {onAdd && (
        <button
          onClick={() => onAdd(card)}
          className="mt-4 w-full rounded-xl bg-[#34C4A4] py-3 text-base font-bold text-black"
        >
          Zur Sammlung hinzufügen
        </button>
      )}
      {onDelete && (
        <button
          onClick={onDelete}
          className="mt-3 w-full rounded-xl border border-[#E5484D]/40 py-3 text-base font-bold text-[#E5484D]"
        >
          Aus Sammlung entfernen
        </button>
      )}
    </div>
  );
}
