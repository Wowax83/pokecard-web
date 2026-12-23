'use client';

import { useEffect, useState } from 'react';
import { getCardInfo, type CardInfo } from '@/lib/api';

export default function CardInfoBox({ cardId }: { cardId: string }) {
  const [info, setInfo] = useState<CardInfo | null>(null);

  useEffect(() => {
    let alive = true;
    getCardInfo(cardId)
      .then((d) => {
        if (alive) setInfo(d);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [cardId]);

  if (!info || !info.ok) return null;
  const rows: [string, string][] = (
    [
      ['Set', info.set_name || info.set_name_en || ''],
      ['Serie', info.serie_name || ''],
      ['Nummer', info.number || ''],
      ['Seltenheit', info.rarity || ''],
      ['Karten im Set', info.card_count ? String(info.card_count) : ''],
      ['Release', info.release_date || ''],
      ['Sprache', (info.lang || 'de').toUpperCase()],
    ] as [string, string][]
  ).filter(([, v]) => !!v);

  if (rows.length === 0) return null;
  return (
    <div className="mt-4 rounded-2xl border border-edge bg-surface p-3.5">
      <div className="text-sm font-semibold text-foreground">Karteninfo</div>
      <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
        {rows.map(([k, v]) => (
          <div key={k} className="min-w-0">
            <dt className="text-[10px] font-bold uppercase tracking-wider text-dim">{k}</dt>
            <dd className="truncate font-semibold text-foreground">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
