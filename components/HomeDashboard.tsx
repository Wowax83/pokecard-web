'use client';

import { useEffect, useMemo, useState } from 'react';
import { Card, SearchResult } from '@/types';
import { fmtEur, effectiveValue, getPortfolioHistory, type PortfolioHistoryPoint } from '@/lib/api';
import { useLanguage } from '@/lib/i18n';
import Sparkline from '@/components/Sparkline';
import CardDetail from '@/components/CardDetail';
import SearchBar from '@/components/SearchBar';
import { basePokemonName, loadPokedex } from '@/lib/pokedex';

function langFlag(l?: string): string {
  if (l === 'DE') return '🇩🇪';
  if (l === 'EN') return '🇬🇧';
  return '';
}

export default function HomeDashboard({
  cards,
  onShowAll,
  onQuantityChange,
  onLanguageChange,
  onConditionChange,
  onDelete,
  searchQuery,
  onSearchChange,
  onAdd,
}: {
  cards: Card[];
  onShowAll: () => void;
  onQuantityChange: (id: number, qty: number) => void;
  onLanguageChange: (id: number, lang: string) => void;
  onConditionChange: (id: number, cond: string) => void;
  onDelete: (id: number) => void;
  searchQuery: string;
  onSearchChange: (v: string) => void;
  onAdd: (r: SearchResult, opts?: { language?: string; condition?: string; quantity?: number; grade?: string; wishlist?: boolean; edition?: string; variant?: string; purchasePrice?: number }) => void;
}) {
  const { cardName } = useLanguage();
  const [history, setHistory] = useState<PortfolioHistoryPoint[]>([]);
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);
  const [dexNames, setDexNames] = useState<Set<string>>(new Set());
  const [perfMode, setPerfMode] = useState<'gains' | 'losses'>('gains');
  const [perfMetric, setPerfMetric] = useState<'eur' | 'pct'>('eur');

  useEffect(() => {
    let alive = true;
    loadPokedex().then((d) => {
      if (alive) setDexNames(new Set(d.map((e) => basePokemonName(e.name))));
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    getPortfolioHistory(7)
      .then((h) => {
        if (!cancelled) setHistory(h);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [cards.length]);

  const owned = useMemo(() => cards.filter((c) => !c.wishlist), [cards]);
  const total = useMemo(
    () => owned.reduce((s, c) => s + effectiveValue(c) * (c.quantity || 1), 0),
    [owned],
  );

  const hist = history.filter((h) => h.total_eur > 0);
  const lastHist = hist.length ? hist[hist.length - 1].total_eur : 0;
  const prevHist = hist.length >= 2 ? hist[hist.length - 2].total_eur : 0;
  const delta24 = prevHist > 0 ? lastHist - prevHist : 0;
  const hasDelta = prevHist > 0;

  const avg30 = owned.reduce((s, c) => s + (c.avg30 || 0) * (c.quantity || 1), 0);
  const sparkPoints =
    hist.length >= 2 ? hist.map((h) => h.total_eur) : [avg30, total].filter((v) => v > 0);

  const dex = useMemo(() => {
    // nur echte Pokémon-Arten zählen (keine Trainer-/Energiekarten)
    const names = new Set<string>();
    for (const c of owned) {
      const b = basePokemonName(c.name);
      if (b && dexNames.has(b)) names.add(b);
    }
    return names.size;
  }, [owned, dexNames]);

  const top = useMemo(
    () =>
      [...owned]
        .sort((a, b) => effectiveValue(b) * (b.quantity || 1) - effectiveValue(a) * (a.quantity || 1))
        .slice(0, 12),
    [owned],
  );

  // Zuletzt hinzugefügt (neueste zuerst, max. 10)
  const recent = useMemo(
    () =>
      [...owned]
        .filter((c) => !!c.added_at)
        .sort((a, b) => (b.added_at || '').localeCompare(a.added_at || ''))
        .slice(0, 10),
    [owned],
  );

  // Top-Performances des Monats: aktueller Preis vs. 30-Tage-Schnitt (avg30)
  const perf = useMemo(() => {
    const rows = owned
      .map((c) => {
        const p = effectiveValue(c);
        const a30 = c.avg30 || 0;
        if (!(p > 0) || !(a30 > 0)) return null;
        const abs = (p - a30) * (c.quantity || 1);
        const pct = ((p - a30) / a30) * 100;
        if (Math.abs(pct) < 0.5) return null;
        return { c, pct, abs };
      })
      .filter(Boolean) as { c: Card; pct: number; abs: number }[];
    if (perfMode === 'gains') {
      return rows.filter((r) => r.pct > 0).sort((a, b) => b.pct - a.pct).slice(0, 12);
    }
    return rows.filter((r) => r.pct < 0).sort((a, b) => a.pct - b.pct).slice(0, 12);
  }, [owned, perfMode]);

  const now = useMemo(
    () =>
      new Date().toLocaleDateString('de-DE', { day: 'numeric', month: 'short' }) +
      ', ' +
      new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }),
    [],
  );

  if (selectedCard) {
    const variants = cards
      .filter((c) => c.card_id === selectedCard.card_id && c.id !== selectedCard.id)
      .map((v) => ({ ...v, price_eur: effectiveValue(v) }));
    return (
      <CardDetail
        card={{ ...selectedCard, price_eur: effectiveValue(selectedCard) }}
        variants={variants}
        onBack={() => setSelectedCard(null)}
        quantity={selectedCard.quantity}
        onQuantityChange={(qty) => {
          onQuantityChange(selectedCard.id, qty);
          if (qty <= 0) setSelectedCard(null);
          else setSelectedCard({ ...selectedCard, quantity: qty });
        }}
        language={selectedCard.language}
        onLanguageChange={(lang) => {
          onLanguageChange(selectedCard.id, lang);
          setSelectedCard({ ...selectedCard, language: lang });
        }}
        condition={selectedCard.condition}
        onConditionChange={(cond) => {
          onConditionChange(selectedCard.id, cond);
          setSelectedCard({ ...selectedCard, condition: cond });
        }}
        onDelete={() => {
          onDelete(selectedCard.id);
          setSelectedCard(null);
        }}
      />
    );
  }

  return (
    <div className="pt-5">
      {/* Suche oben (Karten suchen & hinzufügen) */}
      <SearchBar value={searchQuery} onChange={onSearchChange} onAdd={onAdd} />

      <div className="px-4 pt-4">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-[22px] font-extrabold tracking-tight">Meine Sammlung</h1>
          <p className="text-[11px] text-dim">Stand: {now}</p>
        </div>
      </div>

      {/* Gesamtwert-Karte */}
      <div className="mt-4 rounded-3xl border border-edge bg-surface/80 p-5 shadow-[0_10px_40px_-20px_rgba(0,0,0,0.9)]">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            <span className="rounded-full bg-surface-light px-2.5 py-1 text-[11px] font-semibold text-dim">
              Alle Sprachen
            </span>
            <span className="rounded-full bg-surface-light px-2.5 py-1 text-[11px] font-semibold text-dim">
              Gesamte Sammlung
            </span>
          </div>
          {hasDelta && (
            <div className="text-right">
              <div className={`text-sm font-bold ${delta24 >= 0 ? 'text-gain' : 'text-loss'}`}>
                {delta24 >= 0 ? '+' : '−'}
                {fmtEur(Math.abs(delta24))}
              </div>
              <div className="text-[10px] text-dim">24 h</div>
            </div>
          )}
        </div>

        <div className="mt-3 flex items-center gap-1.5 text-xs text-dim">
          <span
            className="inline-block h-3.5 w-3.5 rounded-sm bg-primary/70"
            aria-hidden
          />
          <span>Pokédex</span>
          <span className="font-bold text-foreground">{dex}/1025</span>
        </div>

        <div className="mt-1.5 flex items-end justify-between gap-4">
          <div className="text-[34px] font-extrabold leading-none tracking-tight tabular-nums">
            {fmtEur(total)}
          </div>
          <div className="w-24 shrink-0">
            <Sparkline points={sparkPoints} height={46} dot />
          </div>
        </div>
      </div>

      {/* Vorschau */}
      <div className="mt-6 flex items-center justify-between">
        <h2 className="text-[15px] font-bold">Vorschau meiner Karten</h2>
        <button onClick={onShowAll} className="text-xs font-semibold text-primary">
          Alle anzeigen
        </button>
      </div>

      {top.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-dashed border-edge py-8 text-center text-sm text-dim">
          Noch keine Karten in der Sammlung.
        </div>
      ) : (
        <div className="mt-3 grid grid-cols-3 gap-2.5">
          {top.map((c) => {
            const p = effectiveValue(c);
            return (
              <button
                key={c.id}
                onClick={() => setSelectedCard(c)}
                className="relative aspect-[63/88] overflow-hidden rounded-2xl border border-edge bg-surface text-left transition active:scale-[0.98]"
              >
                {c.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={c.image_url}
                    alt={cardName(c.name, c.name_en)}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="flex h-full w-full items-center justify-center p-1 text-center text-[10px] text-dim">
                    {cardName(c.name, c.name_en)}
                  </span>
                )}
                {c.grade && (
                  <span className="absolute right-1 top-1 rounded-md bg-background/85 px-1.5 py-0.5 text-[9px] font-bold text-primary shadow backdrop-blur-sm">
                    {c.grade}
                  </span>
                )}
                {c.quantity > 1 && (
                  <span className="absolute left-1 top-1 rounded-md bg-background/85 px-1.5 py-0.5 text-[9px] font-bold text-foreground backdrop-blur-sm">
                    {c.quantity}×
                  </span>
                )}
                <span className="absolute inset-x-0 bottom-0 flex items-center gap-1 bg-black/70 px-1.5 py-1 backdrop-blur-sm">
                  {langFlag(c.language) && (
                    <span className="flex h-[15px] w-[15px] shrink-0 items-center justify-center rounded-full bg-white/15 text-[9px] leading-none">
                      {langFlag(c.language)}
                    </span>
                  )}
                  <span className="truncate text-[11px] font-extrabold leading-none text-white">
                    {p > 0 ? fmtEur(p) : '—'}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Zuletzt hinzugefügt – horizontal scrollbar */}
      {recent.length > 0 && (
        <>
          <div className="mt-5 flex items-center justify-between">
            <h2 className="text-[13px] font-bold">Zuletzt hinzugefügt</h2>
            <button onClick={onShowAll} className="text-[11px] font-semibold text-dim">
              Alle anzeigen
            </button>
          </div>
          <div className="-mx-4 mt-2 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {recent.map((c) => {
              const p = effectiveValue(c);
              const flag = langFlag(c.language);
              return (
                <button
                  key={c.id}
                  onClick={() => setSelectedCard(c)}
                  className="w-[31%] shrink-0 snap-start overflow-hidden rounded-xl border border-edge bg-surface text-left transition active:scale-[0.98]"
                >
                  <div className="aspect-[63/88] w-full bg-background">
                    {c.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={c.image_url}
                        alt={cardName(c.name, c.name_en)}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center p-1 text-center text-[10px] text-dim">
                        {cardName(c.name, c.name_en)}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-1 bg-white px-1.5 py-1.5 text-black">
                    <span className="flex min-w-0 items-center gap-1">
                      {flag && (
                        <span className="flex h-[14px] w-[14px] shrink-0 items-center justify-center rounded-full bg-black/10 text-[8px] leading-none">
                          {flag}
                        </span>
                      )}
                      <span className="truncate text-[11px] font-extrabold leading-none">
                        {p > 0 ? fmtEur(p) : '—'}
                      </span>
                    </span>
                    {c.grade && (
                      <span className="shrink-0 rounded bg-black/10 px-1 py-0.5 text-[8px] font-bold leading-none">
                        {c.grade}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* Top-Performances des Monats */}
      {perf.length > 0 && (
        <div className="mt-7">
          <h2 className="text-[15px] font-bold">Top-Performances des Monats</h2>
          <div className="mt-2.5 flex items-center justify-between gap-2">
            <div className="flex gap-0.5 rounded-full bg-surface-light/70 p-0.5">
              {(
                [
                  ['gains', 'Gewinne'],
                  ['losses', 'Verluste'],
                ] as const
              ).map(([m, label]) => (
                <button
                  key={m}
                  onClick={() => setPerfMode(m)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                    perfMode === m ? 'bg-foreground text-background' : 'text-dim'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="flex gap-0.5 rounded-full bg-surface-light/70 p-0.5">
              {(
                [
                  ['eur', '€'],
                  ['pct', '%'],
                ] as const
              ).map(([m, label]) => (
                <button
                  key={m}
                  onClick={() => setPerfMetric(m)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                    perfMetric === m ? 'bg-foreground text-background' : 'text-dim'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div className="-mx-4 mt-3 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {perf.map(({ c, pct, abs }) => {
              const up = pct >= 0;
              const col = up ? 'text-gain' : 'text-loss';
              const sign = up ? '+' : '−';
              const pctTxt = `${sign}${Math.abs(pct).toFixed(Math.abs(pct) >= 100 ? 0 : 1).replace('.', ',')} %`;
              const eurTxt = `${sign}${fmtEur(Math.abs(abs))}`;
              return (
                <button
                  key={c.id}
                  onClick={() => setSelectedCard(c)}
                  className="w-[31%] shrink-0 snap-start text-left transition active:scale-[0.98]"
                >
                  <div className="aspect-[63/88] w-full overflow-hidden rounded-xl border border-edge bg-surface">
                    {c.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={c.image_url}
                        alt={cardName(c.name, c.name_en)}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center p-1 text-center text-[10px] text-dim">
                        {cardName(c.name, c.name_en)}
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 truncate text-[11px] font-bold text-foreground">
                    {cardName(c.name, c.name_en)}
                  </div>
                  <div className={`text-[12px] font-extrabold leading-tight ${col}`}>
                    {perfMetric === 'pct' ? pctTxt : eurTxt}
                  </div>
                  <div className={`text-[10px] font-semibold leading-tight ${col}`}>
                    {perfMetric === 'pct' ? eurTxt : pctTxt}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
