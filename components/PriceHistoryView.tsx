'use client';

import { useEffect, useMemo, useState } from 'react';
import { ArrowDownRight, ArrowLeft, ArrowUpRight, LineChart, Search } from 'lucide-react';
import { Card } from '@/types';
import { effectiveValue, fmtEur, getPortfolioHistory, type PortfolioHistoryPoint } from '@/lib/api';
import PortfolioChart from '@/components/PortfolioChart';

type RangeId = '24h' | '7D' | '1M' | '3M' | '6M' | '1Y' | 'All';

const RANGES: { id: RangeId; label: string; days: number }[] = [
  { id: '24h', label: '24 h', days: 2 },
  { id: '7D', label: '7 T', days: 7 },
  { id: '1M', label: '1 M', days: 30 },
  { id: '3M', label: '3 M', days: 90 },
  { id: '6M', label: '6 M', days: 180 },
  { id: '1Y', label: '1 J', days: 365 },
  { id: 'All', label: 'Alles', days: 730 },
];

function flag(l?: string): string {
  const k = (l || 'DE').toUpperCase();
  if (k === 'DE') return '🇩🇪';
  if (k === 'EN') return '🇬🇧';
  if (k === 'JA' || k === 'JP') return '🇯🇵';
  if (k === 'KO' || k === 'KR') return '🇰🇷';
  if (k === 'ZH-CN' || k === 'CN') return '🇨🇳';
  if (k === 'ZH-TW' || k === 'TW') return '🇹🇼';
  return '';
}

function langKey(l?: string): string {
  const k = (l || 'DE').toUpperCase();
  if (k === 'JP' || k === 'JA') return 'JA';
  if (k === 'KR' || k === 'KO') return 'KO';
  if (k === 'CN' || k === 'ZH-CN') return 'CN';
  if (k === 'TW' || k === 'ZH-TW') return 'TW';
  if (k === 'EN') return 'EN';
  return 'DE';
}

export default function PriceHistoryView({
  cards,
  onBack,
  initialRange = '1M',
}: {
  cards: Card[];
  onBack: () => void;
  initialRange?: RangeId;
}) {
  const [range, setRange] = useState<RangeId>(initialRange);
  const [history, setHistory] = useState<PortfolioHistoryPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [langFilter, setLangFilter] = useState<string>('all');
  const [mode, setMode] = useState<'gains' | 'losses'>('gains');
  const [query, setQuery] = useState('');

  const owned = useMemo(() => cards.filter((c) => !c.wishlist), [cards]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    const days = RANGES.find((r) => r.id === range)?.days || 30;
    getPortfolioHistory(days)
      .then((h) => {
        if (alive) setHistory(h || []);
      })
      .catch(() => {
        if (alive) setHistory([]);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [range]);

  const points = useMemo(() => history.filter((h) => h.total_eur > 0).map((h) => h.total_eur), [history]);
  const dates = useMemo(() => history.filter((h) => h.total_eur > 0).map((h) => h.date), [history]);

  const currentTotal = useMemo(
    () => owned.reduce((s, c) => s + effectiveValue(c) * (c.quantity || 1), 0),
    [owned],
  );
  const firstVal = points.length ? points[0] : 0;
  const lastVal = points.length ? points[points.length - 1] : currentTotal;
  const deltaAbs = points.length >= 2 ? lastVal - firstVal : 0;
  const deltaPct = firstVal > 0 ? (deltaAbs / firstVal) * 100 : 0;
  const high = points.length ? Math.max(...points) : 0;
  const low = points.length ? Math.min(...points) : 0;
  const avg = points.length ? points.reduce((a, b) => a + b, 0) / points.length : 0;

  const langs = useMemo(() => {
    const m = new Map<string, number>();
    for (const c of owned) {
      const k = langKey(c.language);
      m.set(k, (m.get(k) || 0) + 1);
    }
    return Array.from(m.entries()).sort((a, b) => b[1] - a[1]);
  }, [owned]);

  const langValueShare = useMemo(() => {
    const m = new Map<string, number>();
    for (const c of owned) {
      const k = langKey(c.language);
      m.set(k, (m.get(k) || 0) + effectiveValue(c) * (c.quantity || 1));
    }
    return Array.from(m.entries()).sort((a, b) => b[1] - a[1]);
  }, [owned]);

  // Karten-Performance: verfügbare Historie je Zeitraum (24 h / 7 T / 1 M)
  const pctField: '24h' | '7d' | '30d' | null =
    range === '24h' ? '24h' : range === '7D' ? '7d' : '30d';
  const perfNote =
    range === '24h'
      ? 'Kartenveränderung der letzten 24 h'
      : range === '7D'
        ? 'Kartenveränderung der letzten 7 Tage'
        : range === '1M'
          ? 'Kartenveränderung der letzten 30 Tage'
          : 'Kartenveränderung der letzten 30 Tage (Kartenhistorie nur bis 30 Tage verfügbar)';

  const perfCards = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rows: { c: Card; pct: number; abs: number; val: number }[] = [];
    for (const c of owned) {
      if (langFilter !== 'all' && langKey(c.language) !== langFilter) continue;
      if (
        q &&
        !(c.name || '').toLowerCase().includes(q) &&
        !(c.set_name || '').toLowerCase().includes(q) &&
        !(c.number || '').toLowerCase().includes(q)
      )
        continue;
      const pct =
        pctField === '24h' ? c.hist_pct_24h : pctField === '7d' ? c.hist_pct_7d : c.hist_pct_30d;
      const val = effectiveValue(c);
      if (pct == null || !Number.isFinite(pct) || val <= 0 || 100 + pct === 0) continue;
      rows.push({ c, pct, abs: (val * pct) / (100 + pct), val });
    }
    rows.sort((a, b) => (mode === 'gains' ? b.pct - a.pct : a.pct - b.pct));
    return rows.filter((r) => (mode === 'gains' ? r.pct > 0 : r.pct < 0)).slice(0, 40);
  }, [owned, pctField, langFilter, query, mode]);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#050a14]/97 pb-16 backdrop-blur-xl">
      {/* Kopf */}
      <div className="sticky top-0 z-10 border-b border-white/5 bg-[#050a14]/85 px-4 pb-3 pt-3 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            aria-label="Zurück"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-foreground"
          >
            <ArrowLeft size={17} />
          </button>
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-primary/70 bg-gradient-to-br from-primary/25 to-sky-500/10 text-primary shadow-[0_0_18px_-4px_var(--primary)]">
              <LineChart size={17} />
            </span>
            <div>
              <div className="bg-gradient-to-r from-primary via-emerald-300 to-sky-400 bg-clip-text text-[19px] font-black leading-none tracking-tight text-transparent">
                Preisverlauf
              </div>
              <div className="mt-0.5 text-[8px] font-bold uppercase tracking-[0.28em] text-dim">
                Gesamtwert deiner Sammlung
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="px-4 pt-4">
        {/* Wert + Veränderung */}
        <div className="neon-frame">
          <div className="neon-inner p-4">
            <div className="text-[9.5px] font-bold uppercase leading-tight tracking-[0.1em] text-dim">
              Gesamtwert
            </div>
            <div className="mt-1 text-[30px] font-extrabold leading-none tracking-tight tabular-nums">
              {fmtEur(currentTotal)}
            </div>
            <div
              className={`mt-1.5 inline-flex items-center gap-1 text-[12px] font-extrabold tabular-nums ${
                deltaAbs >= 0 ? 'text-gain' : 'text-loss'
              }`}
            >
              {deltaAbs >= 0 ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
              {deltaAbs >= 0 ? '+' : '−'}
              {fmtEur(Math.abs(deltaAbs))} ({deltaAbs >= 0 ? '+' : '−'}
              {Math.abs(deltaPct).toFixed(1).replace('.', ',')} %)
              <span className="font-semibold text-dim">
                · {RANGES.find((r) => r.id === range)?.label}
              </span>
            </div>
          </div>
        </div>

        {/* Zeitraum-Filter */}
        <div className="mt-3 flex gap-1 overflow-x-auto rounded-full border border-white/10 bg-white/5 p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {RANGES.map((r) => (
            <button
              key={r.id}
              onClick={() => setRange(r.id)}
              className={`shrink-0 flex-1 rounded-full px-2.5 py-1.5 text-[11px] font-bold transition ${
                range === r.id ? 'bg-primary text-background shadow-[0_4px_14px_-6px_var(--primary)]' : 'text-dim'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>

        {/* Chart */}
        <div className="glass mt-3 p-4">
          {loading ? (
            <div className="py-10 text-center text-[12px] text-dim">Lade Verlauf…</div>
          ) : points.length >= 2 ? (
            <PortfolioChart points={points} dates={dates} hidden={false} />
          ) : (
            <div className="py-8 text-center text-[12px] text-dim">
              Noch nicht genug Historie für diesen Zeitraum.
            </div>
          )}
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              ['Höchststand', high],
              ['Tiefststand', low],
              ['Durchschnitt', avg],
              ['Tage im Verlauf', points.length],
            ].map(([k, v]) => (
              <div key={String(k)} className="rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-2">
                <div className="text-[9px] font-bold uppercase tracking-wider text-dim">{k}</div>
                <div className="mt-0.5 text-[13px] font-extrabold tabular-nums">
                  {k === 'Tage im Verlauf' ? Number(v) : fmtEur(Number(v))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Sprachfilter + Verteilung */}
        <div className="glass mt-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="text-[13px] font-extrabold">Wert nach Sprache</div>
            <div className="flex flex-wrap gap-1">
              <button
                onClick={() => setLangFilter('all')}
                className={`rounded-full px-2.5 py-1 text-[10px] font-bold transition ${
                  langFilter === 'all' ? 'bg-primary text-background' : 'bg-white/5 text-dim'
                }`}
              >
                Alle
              </button>
              {langs.map(([k, n]) => (
                <button
                  key={k}
                  onClick={() => setLangFilter(k)}
                  className={`rounded-full px-2.5 py-1 text-[10px] font-bold transition ${
                    langFilter === k ? 'bg-primary text-background' : 'bg-white/5 text-dim'
                  }`}
                >
                  {flag(k)} {n}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-2.5 space-y-1.5">
            {langValueShare
              .filter(([k]) => langFilter === 'all' || k === langFilter)
              .map(([k, v]) => (
                <div key={k}>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-foreground/90">
                      {flag(k)} {k}
                    </span>
                    <span className="tabular-nums text-dim">
                      {fmtEur(v)} · {currentTotal > 0 ? ((v / currentTotal) * 100).toFixed(0) : 0} %
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-primary to-emerald-300"
                      style={{ width: `${Math.max(2, currentTotal > 0 ? (v / currentTotal) * 100 : 0)}%` }}
                    />
                  </div>
                </div>
              ))}
          </div>
        </div>

        {/* Karten-Performance mit Filter */}
        <div className="glass mt-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-[13px] font-extrabold">Karten im Zeitraum</div>
              <div className="text-[10px] text-dim">{perfNote}</div>
            </div>
            <div className="flex gap-1 rounded-full border border-white/10 bg-white/5 p-1">
              {(
                [
                  ['gains', 'Gewinner'],
                  ['losses', 'Verlierer'],
                ] as const
              ).map(([m, label]) => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  className={`rounded-full px-2.5 py-1 text-[10px] font-bold transition ${
                    mode === m ? 'bg-primary text-background' : 'text-dim'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div className="relative mt-2.5">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-dim" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Karte, Set oder Nummer filtern…"
              className="w-full rounded-full border border-white/10 bg-white/5 py-2 pl-9 pr-3 text-[12px] outline-none placeholder:text-dim focus:border-primary/60"
            />
          </div>
          {perfCards.length === 0 ? (
            <div className="mt-3 rounded-2xl border border-dashed border-white/15 p-4 text-center text-[11px] text-dim">
              Keine Karten mit {mode === 'gains' ? 'Gewinn' : 'Verlust'} im gewählten Filter.
            </div>
          ) : (
            <div className="mt-2.5 space-y-1.5">
              {perfCards.map(({ c, pct, abs, val }) => {
                const up = pct >= 0;
                return (
                  <div
                    key={c.id}
                    className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] p-2"
                  >
                    {c.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={c.image_url}
                        alt={c.name}
                        loading="lazy"
                        className="h-12 w-9 shrink-0 rounded-md object-cover"
                      />
                    ) : (
                      <span className="flex h-12 w-9 shrink-0 items-center justify-center rounded-md bg-white/5 text-[8px] text-dim">
                        Karte
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[12px] font-bold">{c.name}</div>
                      <div className="truncate text-[10px] text-dim">
                        {flag(c.language)} {c.set_name} · #{c.number}
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-[12px] font-extrabold tabular-nums">{fmtEur(val)}</div>
                      <div
                        className={`text-[10px] font-bold tabular-nums ${up ? 'text-gain' : 'text-loss'}`}
                      >
                        {up ? '+' : '−'}
                        {fmtEur(Math.abs(abs))} · {up ? '+' : '−'}
                        {Math.abs(pct).toFixed(0)} %
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
