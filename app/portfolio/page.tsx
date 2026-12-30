'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { getCrossPortfolio, getPortfolioMovers, fmtEur, type CrossPortfolio, type PortfolioMovers } from '@/lib/api';
import PortfolioChart from '@/components/PortfolioChart';
import PokeLogo from '@/components/PokeLogo';

const LABEL: Record<string, string> = { pokemon: 'Pokémon', op: 'One Piece', mtg: 'Magic' };
const COLOR: Record<string, string> = { pokemon: 'text-[#2ee6d6]', op: 'text-[#f97316]', mtg: 'text-[#22c55e]' };

export default function PortfolioPage() {
  const [data, setData] = useState<CrossPortfolio | null>(null);
  const [err, setErr] = useState('');
  const [movers, setMovers] = useState<PortfolioMovers | null>(null);
  const [days, setDays] = useState(30);
  const [tcgFilter, setTcgFilter] = useState<'all' | 'pokemon' | 'op' | 'mtg'>('all');

  useEffect(() => {
    let alive = true;
    setErr('');
    getCrossPortfolio(days, tcgFilter)
      .then((d) => { if (alive) setData(d); })
      .catch(() => { if (alive && !data) setErr('Anmeldung nötig oder Daten konnten nicht geladen werden.'); });
    getPortfolioMovers(days, tcgFilter).then((m) => { if (alive) setMovers(m); }).catch(() => { if (alive) setMovers(null); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days, tcgFilter]);

  return (
    <div className="min-h-[100dvh] bg-background px-2.5 pb-16 pt-5 text-foreground">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center justify-between gap-2">
          <Link href="/" className="flex h-9 w-9 items-center justify-center rounded-full border border-edge bg-surface text-foreground/70" aria-label="Zurück">
            <ArrowLeft size={17} />
          </Link>
          <div className="flex items-center gap-2">
            <PokeLogo size={28} />
            <span className="text-[12px] font-extrabold">Gesamtportfolio</span>
          </div>
          <span className="w-9" />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 rounded-full border border-edge bg-surface p-0.5">
            {[7, 30, 90, 365].map((d) => (
              <button
                key={d}
                onClick={() => setDays(d)}
                className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${days === d ? 'bg-primary text-background' : 'text-foreground/55'}`}
              >
                {d === 365 ? '1 J.' : `${d} T.`}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-1">
            {([['all', 'Alle'], ['pokemon', 'Pokémon'], ['op', 'One Piece'], ['mtg', 'Magic']] as const).map(([id, label]) => (
              <button
                key={id}
                onClick={() => setTcgFilter(id)}
                className={`rounded-full border px-2.5 py-1 text-[10px] font-bold ${tcgFilter === id ? 'border-primary/40 bg-primary/15 text-primary' : 'border-edge bg-surface text-foreground/55'}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {err && <div className="mt-10 rounded-2xl border border-edge bg-surface p-6 text-center text-[12px] text-foreground/60">{err}</div>}
        {!data && !err && <div className="mt-10 text-center text-[12px] text-foreground/50">Lade …</div>}

        {data && (
          <>
            <div className="mt-6 rounded-3xl border border-primary/25 bg-surface p-5 shadow-[0_18px_60px_-30px_rgba(0,0,0,0.9)]">
              <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-foreground/45">Wert über alle TCGs</div>
              <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <div className="text-3xl font-black tabular-nums text-primary">{fmtEur(data.totals.value)}</div>
                {data.history.length >= 2 && (() => {
                  const first = data.history[0].value || 0;
                  const last = data.history[data.history.length - 1].value || 0;
                  const pct = first > 0 ? ((last - first) / first) * 100 : 0;
                  return (
                    <span className={`text-[11px] font-bold ${pct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {pct >= 0 ? '+' : '−'}{Math.abs(pct).toFixed(1).replace('.', ',')} % ({days === 365 ? '1 J.' : `${days} T.`})
                    </span>
                  );
                })()}
              </div>
              <div className="mt-1 text-[11px] text-foreground/50">{data.totals.cards} Karten · {data.totals.units} Einheiten</div>
            </div>

            {movers && (movers.gainers.length > 0 || movers.losers.length > 0) && (
              <div className="mt-5">
                <div className="mb-2 px-1 text-[11px] font-bold text-foreground/60">Top-Bewegungen ({days === 365 ? '1 Jahr' : `${days} Tage`})</div>
                <div className="grid w-full grid-cols-1 items-stretch gap-2.5">
                  {[{ title: 'Gewinner ↑', rows: movers.gainers.filter((x) => x.pct > 0), up: true }, { title: 'Verlierer ↓', rows: movers.losers.filter((x) => x.pct < 0), up: false }].map((grp) => (
                    <div key={grp.title} className={`w-full min-w-0 overflow-hidden rounded-2xl border p-3 ${grp.up ? 'border-emerald-400/20 bg-emerald-400/[0.05]' : 'border-rose-400/20 bg-rose-400/[0.05]'}`}>
                      <div className={`mb-2 text-[11px] font-extrabold uppercase tracking-wide ${grp.up ? 'text-emerald-400' : 'text-rose-400'}`}>{grp.title}</div>
                      <div className="space-y-2">
                        {grp.rows.map((x) => (
                          <div key={`${x.tcg}-${x.card_id}`} className="flex min-w-0 items-center gap-2 rounded-xl bg-surface/80 px-2 py-2">
                            {x.image_url ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img src={x.image_url} alt={x.name} loading="lazy" className="h-[52px] w-[37px] shrink-0 rounded-md border border-white/10 object-cover" />
                            ) : (
                              <span className="flex h-[52px] w-[37px] shrink-0 items-center justify-center rounded-md border border-white/10 bg-background/60 text-[8px] font-bold text-foreground/30">?</span>
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <div className="break-words text-[12px] font-bold leading-snug">{x.name}</div>
                                  <div className="text-[9px] text-foreground/45">{LABEL[x.tcg] || x.tcg}</div>
                                </div>
                                <span className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-extrabold tabular-nums ${x.pct >= 0 ? 'bg-emerald-400/10 text-emerald-400' : 'bg-rose-400/10 text-rose-400'}`}>
                                  {x.pct >= 0 ? '+' : '−'}{Math.abs(x.pct).toFixed(0)} %
                                </span>
                              </div>
                              <div className="mt-1.5 flex items-baseline gap-1.5">
                                <span className="text-[14px] font-extrabold tabular-nums">{fmtEur(x.to)}</span>
                                <span className="text-[9px] text-foreground/40">vorher {fmtEur(x.from)}</span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {data.totals.by_tcg.map((t) => (
                <div key={t.tcg} className="rounded-2xl border border-edge bg-surface p-3.5">
                  <div className="text-[10px] font-bold uppercase tracking-wide text-foreground/45">{LABEL[t.tcg] || t.tcg}</div>
                  <div className={`mt-1 text-lg font-black tabular-nums ${COLOR[t.tcg] || ''}`}>{fmtEur(t.value)}</div>
                  <div className="mt-0.5 text-[10px] text-foreground/45">{t.cards} Karten · {t.units} Einheiten</div>
                </div>
              ))}
            </div>

            {data.history.length >= 2 && (
              <div className="mt-5 rounded-2xl border border-edge bg-surface p-3">
                <div className="mb-1 px-1 text-[11px] font-bold text-foreground/60">Wertverlauf ({tcgFilter === 'all' ? 'alle TCGs' : (LABEL[tcgFilter] || tcgFilter)}, letzte {days === 365 ? '12 Monate' : `${days} Tage`})</div>
                <PortfolioChart points={data.history.map((h) => h.value)} dates={data.history.map((h) => h.date)} hidden={false} />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
