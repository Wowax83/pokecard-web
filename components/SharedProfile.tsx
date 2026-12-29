'use client';

import { useEffect, useState } from 'react';
import { Printer } from 'lucide-react';
import PokeLogo from '@/components/PokeLogo';
import { getSharedCollection, getSharedCollectionBySlug, fmtEur, type SharedCollection } from '@/lib/api';

export default function SharedProfile({ token, slug }: { token?: string; slug?: string }) {
  const [data, setData] = useState<SharedCollection | null>(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    const load = slug ? getSharedCollectionBySlug(String(slug)) : token ? getSharedCollection(String(token)) : Promise.reject(new Error('no target'));
    load.then(setData).catch(() => setErr('Profil nicht gefunden oder Link ungültig.'));
  }, [token, slug]);

  if (err) return <div className="mx-auto max-w-md px-5 pt-20 text-center text-sm text-dim">{err}</div>;
  if (!data) return <div className="mx-auto max-w-md px-5 pt-20 text-center text-sm text-dim">Lade Sammlung…</div>;

  return (
    <div className="mx-auto max-w-3xl px-4 pb-16 pt-8">
      <div className="rounded-3xl border border-edge bg-surface p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            {data.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={data.avatar_url} alt={data.username || 'Profilbild'} className="h-12 w-12 shrink-0 rounded-full border border-edge object-cover" />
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
              {data.badges && data.badges.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {data.badges.map((b) => (
                    <span key={b.id} className="inline-flex items-center gap-1 rounded-full border border-primary/25 bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
                      <span>{b.icon}</span> {b.label}
                    </span>
                  ))}
                </div>
              )}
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
                    <span key={lg} className="rounded-full bg-white/5 px-2 py-0.5 text-dim">{lg} {n}</span>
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
        {data.show_value !== false && (
          <>
            <div className="mt-4 text-[34px] font-extrabold leading-none tracking-tight tabular-nums">{fmtEur(data.total)}</div>
            <div className="mt-1 text-[11px] text-dim">Gesamtwert der Sammlung</div>
          </>
        )}
      </div>

      {data.highlights && data.highlights.length > 0 && (
        <div className="mt-5 print:hidden">
          <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-dim">Highlights</div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {data.highlights.map((c, i) => (
              <div key={`${c.name_en || c.name}-${i}`} className="overflow-hidden rounded-2xl border border-primary/25 bg-surface">
                <div className="flex aspect-[3/4] items-center justify-center bg-background p-1.5">
                  {c.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={c.image_url} alt={c.name_en || c.name} className="h-full w-full rounded-md object-contain" />
                  ) : (
                    <span className="text-[10px] text-dim">{c.name}</span>
                  )}
                </div>
                <div className="px-2.5 pb-2.5 pt-2">
                  <div className="truncate text-[11px] font-bold">{c.name_en || c.name}</div>
                  <div className="truncate text-[10px] text-dim">{c.set_name}{c.grade ? ` · ${c.grade}` : ''}</div>
                  <div className="mt-1 text-[11px] font-extrabold tabular-nums text-primary">{c.value_eur > 0 ? fmtEur(c.value_eur) : '—'}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {data.op_stats && (
        <div className="mt-5 print:hidden">
          {data.op_stats.badges && data.op_stats.badges.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-1.5">
              {data.op_stats.badges.map((b) => (
                <span key={b.id} className="inline-flex items-center gap-1 rounded-full border border-primary/25 bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
                  <span>{b.icon}</span> {b.label}
                </span>
              ))}
            </div>
          )}
          <div className="mb-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-dim">
            <span>One Piece Card Game</span>
            <span>{data.op_stats.units} Karten{data.op_stats.total > 0 ? ` · ${fmtEur(data.op_stats.total)}` : ''}</span>
          </div>
          {((data.op_stats.rating_count || 0) > 0 || (data.op_stats.trades_done || 0) > 0) && (
            <div className="mb-2 flex flex-wrap gap-1.5 text-[10px] font-bold">
              {(data.op_stats.rating_count || 0) > 0 && (
                <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-amber-300">★ {(data.op_stats.rating_avg || 0).toFixed(1).replace('.', ',')} ({data.op_stats.rating_count})</span>
              )}
              {(data.op_stats.trades_done || 0) > 0 && (
                <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-emerald-300">✓ {data.op_stats.trades_done} One-Piece-Trades</span>
              )}
            </div>
          )}
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
            {data.op_stats.cards.map((c, i) => (
              <div key={`${c.card_set_id}-${i}`} className="overflow-hidden rounded-xl border border-edge bg-surface">
                <div className="aspect-[5/7] bg-background p-1">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={c.image_url} alt={c.name} className="h-full w-full rounded object-cover" />
                </div>
                <div className="px-1.5 pb-1.5 pt-1">
                  <div className="truncate text-[10px] font-bold">{c.name}</div>
                  <div className="truncate text-[9px] text-dim">{c.set_id} · {c.quantity}×{c.value_eur > 0 ? ` · ${fmtEur(c.value_eur)}` : ''}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {data.trade_offers && data.trade_offers.length > 0 && (
        <div className="mt-5 print:hidden">
          <div className="mb-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-dim">
            <span>Tauschbörse · offene Angebote</span>
            <span>{data.trade_offers.length}</span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {data.trade_offers.map((o) => (
              <div key={o.id} className="overflow-hidden rounded-2xl border border-edge bg-surface">
                <div className="relative flex aspect-[3/4] items-center justify-center bg-background p-1.5">
                  {o.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={o.image_url} alt={o.name} className="h-full w-full rounded-md object-contain" />
                  ) : (
                    <span className="text-[10px] text-dim">{o.name}</span>
                  )}
                  <span className={`absolute left-1.5 top-1.5 rounded-full px-2 py-0.5 text-[9px] font-extrabold ${
                    o.kind === 'wanted' ? 'bg-amber-400/20 text-amber-300' : 'bg-primary/20 text-primary'
                  }`}>
                    {o.kind === 'wanted' ? 'Gesucht' : 'Bietet an'}
                  </span>
                </div>
                <div className="px-2.5 pb-2.5 pt-2">
                  <div className="truncate text-xs font-bold">{o.name}</div>
                  <div className="truncate text-[10px] text-dim">
                    {o.set_name}{o.number ? ` · ${o.number}` : ''}{o.quantity > 1 ? ` · ${o.quantity}×` : ''} · {o.language || '—'} · {o.condition || 'NM'}
                  </div>
                  {o.note && <div className="mt-1 line-clamp-2 text-[10px] text-foreground/80">{o.note}</div>}
                  {o.expires_at && <div className="mt-1 text-[9px] text-dim">gültig bis {o.expires_at}</div>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {data.cards.map((c, i) => (
          <div key={`${c.card_id}-${i}`} className="overflow-hidden rounded-2xl border border-edge bg-surface">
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
                {c.set_name}{c.number ? ` · ${c.number}` : ''}{c.grade ? ` · ${c.grade}` : ''}{c.quantity > 1 ? ` · ${c.quantity}×` : ''}
              </div>
              <div className="mt-1 text-xs font-bold tabular-nums text-primary">{c.value_eur > 0 ? fmtEur(c.value_eur) : '—'}</div>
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
