'use client';

import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { Printer } from 'lucide-react';
import PokeLogo from '@/components/PokeLogo';
import { getSharedDeck, fmtEur, type SharedDeck } from '@/lib/api';
import { getSharedDeck as getOpSharedDeck } from '@/lib/opApi';
import { getSharedDeck as getMtgSharedDeck } from '@/lib/mtgApi';

export default function SharedDeckPage() {
  const params = useParams<{ token: string }>();
  const sp = useSearchParams();
  const tcg = sp?.get('tcg') || '';
  const token = Array.isArray(params?.token) ? params?.token[0] : params?.token;
  const [data, setData] = useState<SharedDeck | null>(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!token) return;
    const load = tcg === 'op' ? getOpSharedDeck(String(token)) : tcg === 'mtg' ? getMtgSharedDeck(String(token)) : getSharedDeck(String(token));
    load.then(setData).catch(() => setErr('Deck-Link ungültig oder Deck nicht gefunden.'));
  }, [token, tcg]);

  if (err) return <div className="mx-auto max-w-md px-5 pt-20 text-center text-sm text-dim">{err}</div>;
  if (!data) return <div className="mx-auto max-w-md px-5 pt-20 text-center text-sm text-dim">Lade Deck…</div>;

  return (
    <div className="mx-auto max-w-3xl px-4 pb-16 pt-8">
      <div className="rounded-3xl border border-edge bg-surface p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <PokeLogo size={42} />
            <div>
              <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-dim">PokéScan · Deck</div>
              <h1 className="mt-1 text-2xl font-extrabold tracking-tight">{data.name}</h1>
              <div className="mt-0.5 text-xs text-dim">
                von {data.username || 'Trainer'} · {data.total_cards} Karten · {data.cards.length} Einträge
              </div>
              <div className="mt-1 text-lg font-extrabold tabular-nums text-primary">{fmtEur(data.total_value)}</div>
              <div className="text-[10px] text-dim">Gesamtwert (Marktpreis)</div>
            </div>
          </div>
          <button
            onClick={() => window.print()}
            className="flex shrink-0 items-center gap-1.5 rounded-full bg-primary px-3.5 py-2 text-xs font-bold text-background print:hidden"
          >
            <Printer size={14} /> Drucken / PDF
          </button>
        </div>
      </div>

      <div className="mt-4 space-y-1.5">
        {data.cards.map((c, i) => (
          <div key={`${c.name}-${i}`} className="flex items-center gap-2.5 rounded-xl border border-edge bg-surface p-2">
            {c.image_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={c.image_url} alt={c.name} className="h-14 w-10 shrink-0 rounded-md border border-white/10 object-cover" />
            ) : (
              <span className="flex h-14 w-10 shrink-0 items-center justify-center rounded-md bg-white/5 text-[8px] text-dim">Karte</span>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="rounded-md bg-primary/15 px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums text-primary">{c.quantity}×</span>
                <span className="truncate text-[12px] font-extrabold">{c.name}</span>
              </div>
              <div className="mt-0.5 truncate text-[10px] text-dim">
                {c.set_name}{c.number ? ` · ${c.number}` : ''} · {c.language || '—'} · {c.condition || 'NM'}{c.grade ? ` · ${c.grade}` : ''}
              </div>
            </div>
            <div className="shrink-0 text-right text-[11px] font-bold tabular-nums">
              {c.price_eur > 0 ? fmtEur(c.price_eur) : '—'}
              {c.quantity > 1 && <div className="text-[9px] font-normal text-dim">{fmtEur(c.value_eur)}</div>}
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
