'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Printer } from 'lucide-react';
import PokeLogo from '@/components/PokeLogo';
import { getSharedCollection, fmtEur, type SharedCollection } from '@/lib/api';

export default function SharedCollectionPage() {
  const params = useParams<{ token: string }>();
  const token = Array.isArray(params?.token) ? params?.token[0] : params?.token;
  const [data, setData] = useState<SharedCollection | null>(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!token) return;
    getSharedCollection(String(token))
      .then(setData)
      .catch(() => setErr('Link ungültig oder Sammlung nicht gefunden.'));
  }, [token]);

  if (err) {
    return (
      <div className="mx-auto max-w-md px-5 pt-20 text-center text-sm text-dim">{err}</div>
    );
  }
  if (!data) {
    return (
      <div className="mx-auto max-w-md px-5 pt-20 text-center text-sm text-dim">Lade Sammlung…</div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 pb-16 pt-8">
      <div className="rounded-3xl border border-edge bg-surface p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            {data.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={data.avatar_url}
                alt={data.username || 'Profilbild'}
                className="h-11 w-11 shrink-0 rounded-full border border-edge object-cover"
              />
            ) : (
              <PokeLogo size={42} />
            )}
            <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-dim">PokéScan-Sammlung</div>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight">{data.username || 'Sammlung'}</h1>
            <div className="mt-0.5 text-xs text-dim">
              {data.count} Karten ({data.units} Stück) · Stand {data.updated}
            </div>
            {data.bio && <div className="mt-2 max-w-xl whitespace-pre-wrap text-xs text-foreground/85">{data.bio}</div>}
            {data.reputation && (data.reputation.trades_done > 0 || data.reputation.rating_count > 0) && (
              <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] font-bold text-dim">
                {data.reputation.rating_count > 0 && (
                  <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-amber-300">
                    ★ {data.reputation.rating_avg.toFixed(1).replace('.', ',')} ({data.reputation.rating_count} Bewertungen)
                  </span>
                )}
                {data.reputation.trades_done > 0 && (
                  <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-emerald-300">
                    ✓ {data.reputation.trades_done} abgeschlossene Trades
                  </span>
                )}
              </div>
            )}
            {data.stats && (
              <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] font-bold">
                <span className="rounded-full bg-white/5 px-2 py-0.5 text-dim">Sets {data.stats.sets}</span>
                <span className="rounded-full bg-white/5 px-2 py-0.5 text-dim">Gegradet {data.stats.graded}</span>
                {Object.entries(data.stats.languages || {}).map(([lg, n]) => (
                  <span key={lg} className="rounded-full bg-white/5 px-2 py-0.5 text-dim">
                    {lg} {n}
                  </span>
                ))}
              </div>
            )}
            </div>
          </div>
          <button
            onClick={() => window.print()}
            className="flex shrink-0 items-center gap-1.5 rounded-full bg-primary px-3.5 py-2 text-xs font-bold text-background print:hidden"
          >
            <Printer size={14} /> Drucken / PDF
          </button>
        </div>
        {(data.show_value !== false) && (
          <>
            <div className="mt-4 text-[34px] font-extrabold leading-none tracking-tight tabular-nums">
              {fmtEur(data.total)}
            </div>
            <div className="mt-1 text-[11px] text-dim">Gesamtwert der Sammlung</div>
          </>
        )}
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {data.cards.map((c, i) => (
          <div
            key={`${c.card_id}-${i}`}
            className="overflow-hidden rounded-2xl border border-edge bg-surface"
          >
            <div className="flex aspect-[3/4] items-center justify-center bg-background p-1.5">
              {c.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={c.image_url} alt={c.name_en || c.name} className="h-full w-full rounded-md object-contain" />
              ) : (
                <span className="text-[11px] text-dim">{c.name}</span>
              )}
            </div>
            <div className="px-2.5 pb-2.5 pt-2">
              <div className="truncate text-xs font-bold">{c.name_en || c.name}</div>
              <div className="truncate text-[10px] text-dim">
                {c.set_name}
                {c.number ? ` · ${c.number}` : ''}
                {c.grade ? ` · ${c.grade}` : ''}
                {c.quantity > 1 ? ` · ${c.quantity}×` : ''}
              </div>
              <div className="mt-1 text-xs font-bold tabular-nums text-primary">
                {c.value_eur > 0 ? fmtEur(c.value_eur) : '—'}
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-6 flex items-center justify-center gap-2 text-[10px] text-dim">
        <PokeLogo size={20} /> Bereitgestellt mit PokéScan
      </div>
    </div>
  );
}
