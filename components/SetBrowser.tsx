'use client';

import { useEffect, useMemo, useState } from 'react';
import { ChevronRight, Heart, Search } from 'lucide-react';
import { CardSet, SearchResult } from '@/types';
import { getSets, getSetCards, fmtEur, getSetCompletion, wishlistMissingForSet } from '@/lib/api';
import { useLanguage } from '@/lib/i18n';
import CardDetail from '@/components/CardDetail';
import AddCardSheet from '@/components/AddCardSheet';
import SetCardTile, { rarityTier } from '@/components/SetCardTile';
import SetTile from '@/components/SetTile';
import ViewToggle from '@/components/ViewToggle';
import useSwipeBack from '@/lib/useSwipeBack';
import BackButton from '@/components/BackButton';

function normSet(s: string): string {
  return (s || '')
    .toLowerCase()
    .replace(/\bvol\.?\s*/g, '')
    .replace(/[^a-z0-9\u4e00-\u9fff]+/g, '');
}

export interface SetBrowserSource {
  getSets: () => Promise<CardSet[]>;
  getSetCards: (setId: string) => Promise<SearchResult[]>;
  getSetCompletion: () => Promise<{ set_id: string; total: number; owned: number; missing_value?: number; missing_value_lp?: number }[]>;
  wishlistMissingForSet?: (setId: string) => Promise<{ added: number; value: number }>;
}

export default function SetBrowser({
  onAdd,
  onSelectionChange,
  collectionInfo,
  wishlistIds,
  onToggleWishlist,
  resetKey,
  onReload,
  source,
  initialLangFilter = 'de',
  showLangFilters = true,
  detailMode = 'full',
  flatSets = false,
  flatPageSize = 0,
}: {
  onAdd: (r: SearchResult, opts?: { language?: string; condition?: string; quantity?: number; grade?: string; wishlist?: boolean; edition?: string; purchasePrice?: number }) => void;
  onSelectionChange?: (open: boolean) => void;
  collectionInfo: Map<string, { qty: number; grades: string[] }>;
  wishlistIds?: Set<string>;
  onToggleWishlist?: (c: SearchResult) => void;
  resetKey?: number;
  onReload?: () => void | Promise<void>;
  source?: SetBrowserSource;
  initialLangFilter?: string;
  showLangFilters?: boolean;
  detailMode?: 'full' | 'sheet';
  flatSets?: boolean;
  flatPageSize?: number;
}) {
  const [sets, setSets] = useState<CardSet[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<CardSet | null>(null);
  const [cards, setCards] = useState<SearchResult[]>([]);
  const [cardsLoading, setCardsLoading] = useState(false);
  const [selectedCard, setSelectedCard] = useState<SearchResult | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('grid');
  const [pendingCard, setPendingCard] = useState<SearchResult | null>(null);
  const [completion, setCompletion] = useState<
    Map<string, { total: number; owned: number; missing_value?: number; missing_value_lp?: number }>
  >(new Map());
  const [setFilter, setSetFilter] = useState<'all' | 'missing' | 'owned'>('all');
  const [binderView, setBinderView] = useState(false);
  const [wlMsg, setWlMsg] = useState('');
  const [langFilter, setLangFilter] = useState<string>(initialLangFilter);
  const [openEra, setOpenEra] = useState<string | null>(null);
  const [flatLimit, setFlatLimit] = useState(flatPageSize > 0 ? flatPageSize : 9999);
  const [eraFilter, setEraFilter] = useState<string>('all');
  const [rarityFilter, setRarityFilter] = useState<string | null>(null);
  const { cardName } = useLanguage();

  const swipeBackToSets = useSwipeBack(() => {
    setSelected(null);
    setCards([]);
  });

  useEffect(() => {
    onSelectionChange?.(selected !== null || selectedCard !== null || openEra !== null);
  }, [selected, selectedCard, openEra, onSelectionChange]);

  // Home-Tab erneut gedrückt → zurück zur Startseite (Set-Liste, kein offenes Set/Detail/Sheet)
  useEffect(() => {
    if (!resetKey) return;
    setSelected(null);
    setCards([]);
    setSelectedCard(null);
    setPendingCard(null);
    setOpenEra(null);
    setQuery('');
  }, [resetKey]);

  useEffect(() => {
    (source ? source.getSets() : getSets())
      .then((data) => setSets(data))
      .catch(() => setSets([]))
      .finally(() => setLoading(false));
  }, [source]);

  useEffect(() => {
    (source ? source.getSetCompletion() : getSetCompletion())
      .then((data) => {
        const m = new Map<string, { total: number; owned: number; missing_value?: number; missing_value_lp?: number }>();
        for (const c of data) m.set(c.set_id, { total: c.total, owned: c.owned, missing_value: c.missing_value || 0, missing_value_lp: c.missing_value_lp || 0 });
        setCompletion(m);
      })
      .catch(() => {});
  }, [source]);

  const filtered = useMemo(() => {
    const byLang = sets.filter((s) => langFilter === 'all' || (s.lang || s.language || 'de') === langFilter);
    const q = query.trim().toLowerCase();
    if (!q) return byLang;
    return byLang.filter(
      (s) =>
        normSet(s.name).includes(normSet(query)) ||
        normSet(s.name_en || '').includes(normSet(query)) ||
        normSet(s.abbreviation || '').includes(normSet(query)) ||
        normSet(s.set_code || '').includes(normSet(query)),
    );
  }, [sets, query, langFilter]);

  const LANG_FILTERS: { id: string; label: string; flag: string }[] = [
    { id: 'all', label: 'Alle', flag: '' },
    { id: 'de', label: 'DE', flag: '🇩🇪' },
    { id: 'en', label: 'EN', flag: '🇬🇧' },
    { id: 'ja', label: 'JP', flag: '🇯🇵' },
    { id: 'ko', label: 'KR', flag: '🇰🇷' },
    { id: 'zh-cn', label: 'CN', flag: '🇨🇳' },
    { id: 'zh-tw', label: 'TW', flag: '🇹🇼' },
  ];

  // Sets nach Serie gruppieren; Serien chronologisch (neueste zuerst)
  const grouped = useMemo(() => {
    const groups = new Map<string, CardSet[]>();
    for (const s of filtered) {
      const key = s.serie_name || 'Sonstige';
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(s);
    }
    const entries = Array.from(groups.entries());
    entries.sort((a, b) => {
      const maxDate = (items: CardSet[]) =>
        items.reduce(
          (m, s) => ((s.release_date || '') > m ? (s.release_date || '') : m),
          '',
        );
      return maxDate(b[1]).localeCompare(maxDate(a[1]));
    });
    return entries.map(([name, items]) => ({ name, items }));
  }, [filtered]);

  // Era-Logo: Serien-Logo vom Server (auch für ja/ko/zh, via DE/EN-Fallback),
  // sonst Haupt-Set der Ära, sonst Basis-Set
  const eraLogo = (items: CardSet[], eraName: string): string | null => {
    const srv = items.find((s) => !!s.series_logo)?.series_logo;
    if (srv) return srv;
    const byName = items.find(
      (s) => s.logo_url && (s.name === eraName || (s.name_en || '') === eraName),
    );
    if (byName?.logo_url) return byName.logo_url;
    const sorted = [...items].sort((a, b) =>
      (a.release_date || '9999').localeCompare(b.release_date || '9999'),
    );
    const withLogo = sorted.find((s) => s.logo_url);
    return withLogo?.logo_url || null;
  };

  // Seltenheit-Legende: Raritäts-Kategorien → Anzahl + Gesamtwert
  const rarityLegend = useMemo(() => {
    const map = new Map<string, { icon: string; label: string; count: number; total: number }>();
    for (const c of cards) {
      const tier = rarityTier(c.rarity);
      if (!map.has(tier.icon)) map.set(tier.icon, { ...tier, count: 0, total: 0 });
      const e = map.get(tier.icon)!;
      e.count += 1;
      e.total += c.price_eur || 0;
    }
    return Array.from(map.values()).sort((a, b) => a.icon.length - b.icon.length);
  }, [cards]);

  function openSet(s: CardSet) {
    setSelected(s);
    setRarityFilter(null);
    setSetFilter('all');
    setBinderView(false);
    setWlMsg('');
    setCardsLoading(true);
    (source ? source.getSetCards(s.set_id) : getSetCards(s.set_id))
      .then((d) => setCards(d))
      .catch(() => setCards([]))
      .finally(() => setCardsLoading(false));
  }

  // Besitz-Filter (Alle / Fehlt / Besitz) + Raritäts-Filter
  const ownedCountInSet = cards.filter((c) => (collectionInfo.get(c.id)?.qty || 0) > 0).length;
  const missingCountInSet = cards.length - ownedCountInSet;
  const byOwn = cards.filter((c) => {
    const q = collectionInfo.get(c.id)?.qty || 0;
    if (setFilter === 'missing') return q <= 0;
    if (setFilter === 'owned') return q > 0;
    return true;
  });
  const shownCards = rarityFilter
    ? byOwn.filter((c) => rarityTier(c.rarity).icon === rarityFilter)
    : byOwn;

  // Karten-Detailansicht (beim Antippen einer Karte)
  if (selectedCard) {
    return (
      <>
        <CardDetail
          card={selectedCard}
          onBack={() => setSelectedCard(null)}
          onAdd={(c) => setPendingCard(c)}
          wishlisted={!!wishlistIds?.has(selectedCard.id)}
          onToggleWishlist={
            (collectionInfo.get(selectedCard.id)?.qty || 0) === 0 && onToggleWishlist
              ? () => onToggleWishlist(selectedCard)
              : undefined
          }
        />
        {pendingCard && (
          <AddCardSheet
            card={pendingCard}
            onClose={() => setPendingCard(null)}
            onConfirm={(opts) => {
              onAdd(pendingCard, opts);
              setPendingCard(null);
              setSelectedCard(null);
            }}
          />
        )}
      </>
    );
  }

  // Karten-Ansicht eines Sets
  if (selected) {
    return (
      <>
        <div className="px-4 pb-5 pt-1" {...swipeBackToSets}>
        <BackButton
          onClick={() => {
            setSelected(null);
            setCards([]);
            setRarityFilter(null);
          }}
          label="Alle Sets"
        />
        <div className="mb-3 flex items-center gap-3">
          {(selected.logo_url || selected.symbol) && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={selected.logo_url || selected.symbol}
              alt={cardName(selected.name, selected.name_en)}
              className="h-14 w-14 shrink-0 rounded-2xl bg-background/50 object-contain p-1.5 ring-1 ring-edge/60"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          )}
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-lg font-bold">{cardName(selected.name, selected.name_en)}</h3>
            <div className="text-xs text-dim">
              {(selected.lang || 'de') !== 'de'
                ? `${LANG_FILTERS.find((l) => l.id === selected.lang)?.flag || ''} `
                : ''}
              {selected.set_code || '—'} · {selected.card_count} Karten
            </div>
            {!cardsLoading && cards.length > 0 && (() => {
              const compSel = completion.get(selected.set_id);
              const owned = compSel?.owned ?? ownedCountInSet;
              const total = compSel?.total ?? cards.length;
              const mv = compSel?.missing_value || 0;
              const mvlp = compSel?.missing_value_lp || 0;
              if (owned >= total && total > 0) {
                return <div className="mt-0.5 text-[11px] font-bold text-gain">Set komplett</div>;
              }
              return (
                <div className="mt-0.5 text-[11px] font-semibold text-dim">
                  Noch {Math.max(0, total - owned)} Karten
                  {mv > 0 ? ` · ca. ${fmtEur(mv)} (NM)` : ''}
                  {mvlp > 0 && Math.abs(mvlp - mv) > 0.01 ? ` · ${fmtEur(mvlp)} (LP)` : ''}
                </div>
              );
            })()}
            {!cardsLoading && missingCountInSet > 0 && (!source || source.wishlistMissingForSet) && (
              <button
                onClick={async () => {
                  try {
                    const r = source?.wishlistMissingForSet ? await source.wishlistMissingForSet(selected.set_id) : await wishlistMissingForSet(selected.set_id);
                    setWlMsg(`${r.added} Karten (ca. ${fmtEur(r.value)}) auf die Wunschliste gelegt`);
                    await onReload?.();
                  } catch {
                    setWlMsg('Konnte nicht hinzugefügt werden');
                  }
                }}
                className="mt-2 rounded-full bg-primary/15 px-3 py-1.5 text-[11px] font-bold text-primary transition active:scale-95"
              >
                + Alle fehlenden auf Wunschliste ({missingCountInSet})
              </button>
            )}
            {wlMsg && <div className="mt-1.5 text-[11px] font-semibold text-gain">{wlMsg}</div>}
          </div>
          {!cardsLoading && cards.length > 0 && (() => {
            const compSel = completion.get(selected.set_id);
            const owned = compSel?.owned ?? ownedCountInSet;
            const total = compSel?.total ?? cards.length;
            const pct = total > 0 ? Math.min(100, (owned / total) * 100) : 0;
            const R = 16;
            const C = 2 * Math.PI * R;
            return (
              <svg
                width="44"
                height="44"
                viewBox="0 0 42 42"
                className="shrink-0 -rotate-90"
                aria-label={`${owned} von ${total} Karten`}
              >
                <circle cx="21" cy="21" r={R} fill="none" stroke="currentColor" strokeWidth="4" className="text-surface-light" />
                <circle
                  cx="21"
                  cy="21"
                  r={R}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={C}
                  strokeDashoffset={C - (pct / 100) * C}
                  className="text-primary transition-all duration-500"
                />
                <text
                  x="21"
                  y="21"
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="rotate-90 fill-foreground text-[9px] font-extrabold"
                  style={{ transformOrigin: '21px 21px' }}
                >
                  {Math.round(pct)}%
                </text>
              </svg>
            );
          })()}
        </div>
        {!cardsLoading && cards.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-1.5">
            {(
              [
                ['all', `Alle (${cards.length})`],
                ['missing', `Fehlt (${missingCountInSet})`],
                ['owned', `Besitz (${ownedCountInSet})`],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                onClick={() => setSetFilter(id)}
                className={`chip ${setFilter === id ? 'chip-on' : ''}`}
              >
                {label}
              </button>
            ))}
            <button
              onClick={() => setBinderView((v) => !v)}
              className={`chip ${binderView ? 'chip-on' : ''}`}
            >
              Binder-Lücken
            </button>
          </div>
        )}
        {!cardsLoading && rarityLegend.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-1.5">
            {rarityLegend.map((e) => {
              const active = rarityFilter === e.icon;
              return (
                <button
                  key={e.icon}
                  onClick={() => setRarityFilter(active ? null : e.icon)}
                  title={`${e.label} – filtern`}
                  className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] transition ${
                    active
                      ? 'border-primary bg-primary text-background shadow-[0_0_12px_-2px_var(--primary)]'
                      : 'border-primary/45 bg-primary/15 shadow-[0_0_12px_-4px_var(--primary)]'
                  }`}
                >
                  <span className={`text-xs font-bold ${active ? 'text-background' : 'text-primary'}`}>{e.icon}</span>
                  <span className={`font-bold ${active ? 'text-background' : 'text-primary'}`}>{e.count}</span>
                  <span className={`font-bold ${active ? 'text-background' : 'text-foreground'}`}>
                    {e.total > 0 ? fmtEur(e.total) : '—'}
                  </span>
                </button>
              );
            })}
          </div>
        )}
        {!cardsLoading && cards.length > 0 && (
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs text-dim">
              {rarityFilter
                ? `${shownCards.length} von ${cards.length} Karten · ${rarityLegend.find((e) => e.icon === rarityFilter)?.label || ''} (Filter zurücksetzen)`
                : `${cards.length} Karten`}
            </span>
            <ViewToggle view={viewMode} onChange={setViewMode} />
          </div>
        )}
        {cardsLoading ? (
          <div className="py-8 text-center text-sm text-dim">Lade Karten…</div>
        ) : shownCards.length === 0 ? (
          <div className="py-8 text-center text-sm text-dim">
            Keine Karten gefunden.
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
            {shownCards.map((c) => {
              const info = collectionInfo.get(c.id);
              const owned = (info?.qty || 0) > 0;
              return (
                <SetCardTile
                  key={c.id}
                  name={cardName(c.name, c.name_en)}
                  image_url={c.image_url}
                  binder={binderView}
                  number={c.number || undefined}
                  priceText={c.price_eur > 0 ? fmtEur(c.price_eur) : '—'}
                  owned={owned}
                  quantity={info?.qty || 0}
                  grades={info?.grades || []}
                  wishlisted={!!wishlistIds?.has(c.id)}
                  onToggleWishlist={
                    !owned && onToggleWishlist ? () => onToggleWishlist(c) : undefined
                  }
                  onClick={() => (detailMode === 'sheet' ? setPendingCard(c) : setSelectedCard(c))}
                  onAdd={() => setPendingCard(c)}
                />
              );
            })}
          </div>
        ) : (
          shownCards.map((c) => (
            <div
              key={c.id}
              onClick={() => (detailMode === 'sheet' ? setPendingCard(c) : setSelectedCard(c))}
              className="mb-2 flex cursor-pointer items-center gap-3 rounded-2xl border border-edge bg-surface px-3 py-2.5 transition hover:border-primary/40 active:scale-[0.99]"
            >
              {c.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={c.image_url}
                  alt={cardName(c.name, c.name_en)}
                  loading="lazy"
                  className="h-10 w-7 shrink-0 rounded bg-background object-contain"
                />
              ) : (
                <span className="flex h-10 w-7 shrink-0 items-center justify-center rounded bg-background text-[10px] font-bold text-dim">
                  {c.number?.slice(0, 3) || '—'}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px] font-semibold">{cardName(c.name, c.name_en)}</div>
                <div className="text-xs text-dim">
                  {c.number ? `${c.number} · ` : ''}
                  {c.price_eur > 0 ? fmtEur(c.price_eur) : '—'}
                </div>
                {(collectionInfo.get(c.id)?.qty || 0) > 0 && (
                  <div className="mt-0.5 text-xs font-bold text-primary">
                    {collectionInfo.get(c.id)?.qty}×{(collectionInfo.get(c.id)?.grades || []).length > 0
                      ? ` · ${collectionInfo.get(c.id)?.grades.join(', ')}`
                      : ''}
                  </div>
                )}
              </div>
              {!(collectionInfo.get(c.id)?.qty || 0) && onToggleWishlist && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleWishlist(c);
                  }}
                  aria-label={
                    wishlistIds?.has(c.id)
                      ? 'Von Wunschliste entfernen'
                      : 'Zur Wunschliste hinzufügen'
                  }
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-edge bg-background/80"
                >
                  <Heart
                    size={15}
                    className={
                      wishlistIds?.has(c.id) ? 'fill-red-500 text-red-500' : 'text-dim'
                    }
                  />
                </button>
              )}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setPendingCard(c);
                }}
                aria-label="Zur Sammlung"
                className="h-8 w-8 shrink-0 rounded-full bg-primary text-lg font-bold text-background"
              >
                +
              </button>
            </div>
          ))
        )}
      </div>
      {pendingCard && (
        <AddCardSheet
          card={pendingCard}
          onClose={() => setPendingCard(null)}
          onConfirm={(opts) => {
            onAdd(pendingCard, opts);
            setPendingCard(null);
          }}
        />
      )}
      </>
    );
  }

  // Ära-Ansicht (eigene Seite statt Ausklappen)
  if (openEra) {
    const g = grouped.find((x) => x.name === openEra);
    if (g) {
      return (
        <div className="px-4 pb-5 pt-1">
          <BackButton onClick={() => setOpenEra(null)} label="Alle Epochen" />
          <div className="mb-3 flex items-center gap-3">
            {(() => {
              const lg = eraLogo(g.items, g.name);
              return lg ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={lg}
                  alt={g.name}
                  className="h-14 w-auto max-w-[120px] shrink-0 object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.5)]"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              ) : (
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary/30 to-primary/10 text-base font-extrabold text-primary">
                  {g.name.slice(0, 1).toUpperCase()}
                </span>
              );
            })()}
            <div className="min-w-0">
              <h2 className="truncate text-[19px] font-extrabold tracking-tight">{g.name}</h2>
              <p className="text-[11px] text-dim">{g.items.length} Erweiterungen</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {g.items.map((s) => (
              <SetTile
                key={s.set_id}
                set={s}
                name={cardName(s.name, s.name_en)}
                nameEn={s.name_en}
                fallbackLogo={s.series_logo}
                completion={completion.get(s.set_id)}
                onClick={() => {
                  setOpenEra(null);
                  openSet(s);
                }}
              />
            ))}
          </div>
        </div>
      );
    }
  }

  // Flache Set-Liste (z. B. One Piece): Sets direkt ausgeklappt statt unter einer Epoche
  if (flatSets) {
    return (
      <div className="mt-6">
        <div className="px-5">
          <h2 className="text-[13px] font-extrabold uppercase tracking-[0.14em] text-dim">Sets durchsuchen</h2>
          <div className="relative mt-3">
            <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-dim" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Set suchen (Name oder Code)…"
              className="w-full rounded-full border border-edge bg-surface-light py-3 pl-10 pr-4 text-[15px] text-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] outline-none transition-all duration-200 placeholder:text-dim focus:border-primary/60 focus:bg-surface-light/90 focus:shadow-[0_0_0_4px_rgba(52,196,164,0.12)]"
            />
          </div>
        </div>
        <div className="mt-4 px-4 pb-5">
          {loading ? (
            <div className="py-8 text-center text-sm text-dim">Lade Sets…</div>
          ) : filtered.length === 0 ? (
            <div className="py-8 text-center text-sm text-dim">Keine Sets gefunden.</div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {filtered.slice(0, flatLimit).map((s) => (
                  <SetTile
                    key={s.set_id}
                    set={s}
                    name={cardName(s.name, s.name_en)}
                    nameEn={s.name_en}
                    fallbackLogo={s.series_logo}
                    completion={completion.get(s.set_id)}
                    onClick={() => openSet(s)}
                  />
                ))}
              </div>
              {flatPageSize > 0 && filtered.length > flatLimit && (
                <button
                  onClick={() => setFlatLimit((n) => n + flatPageSize)}
                  className="mt-4 w-full rounded-2xl border border-edge bg-surface px-4 py-3 text-[12px] font-bold text-primary"
                >
                  Mehr Sets laden ({filtered.length - flatLimit} weitere)
                </button>
              )}
            </>
          )}
        </div>
      </div>
    );
  }

  // Set-Liste
  return (
    <div className="mt-6">
      <div className="px-5">
        <h2 className="text-[13px] font-extrabold uppercase tracking-[0.14em] text-dim">
          Sets durchsuchen
        </h2>
        <div className="mt-2.5 -mx-1 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <div className="inline-flex items-center gap-1 rounded-full border border-edge/80 bg-surface/80 p-1 shadow-[0_6px_18px_-14px_rgba(0,0,0,0.9)] backdrop-blur-sm">
            {showLangFilters && LANG_FILTERS.map((lf) => (
              <button
                key={lf.id}
                onClick={() => setLangFilter(lf.id)}
                className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-bold transition-all duration-150 ${
                  langFilter === lf.id
                    ? 'bg-primary text-background shadow-[0_4px_12px_-4px_var(--primary)]'
                    : 'text-dim hover:text-foreground'
                }`}
              >
                {lf.flag ? `${lf.flag} ${lf.label}` : lf.label}
              </button>
            ))}
          </div>
        </div>
        <div className="relative mt-3">
          <Search
            size={17}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-dim"
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Set suchen (Name oder Code)…"
            className="w-full rounded-full border border-edge bg-surface-light py-3 pl-10 pr-4 text-[15px] text-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] outline-none transition-all duration-200 placeholder:text-dim focus:border-primary/60 focus:bg-surface-light/90 focus:shadow-[0_0_0_4px_rgba(52,196,164,0.12)]"
          />
        </div>
      </div>

      <div className="mt-3 px-4 pb-5">
        {/* Schnellleiste: Ären horizontal scrollbar */}
        {!loading && grouped.length > 0 && (
          <div className="-mx-4 mb-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1.5 [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden" style={{ scrollbarWidth: 'none' }}>
            <button
              onClick={() => setEraFilter('all')}
              className={`shrink-0 snap-start rounded-full px-3.5 py-1.5 text-xs font-bold transition-all duration-150 ${
                eraFilter === 'all'
                  ? 'bg-primary text-background shadow-[0_4px_12px_-4px_var(--primary)]'
                  : 'border border-edge/80 bg-surface/80 text-dim hover:text-foreground'
              }`}
            >
              Alle
            </button>
            {grouped.map((g) => (
              <button
                key={g.name}
                onClick={() => setEraFilter(g.name)}
                className={`flex shrink-0 snap-start items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-all duration-150 ${
                  eraFilter === g.name
                    ? 'bg-primary text-background shadow-[0_4px_12px_-4px_var(--primary)]'
                    : 'border border-edge/80 bg-surface/80 text-dim hover:text-foreground'
                }`}
              >
                {(() => {
                  const lg = eraLogo(g.items, g.name);
                  return lg ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={lg} alt="" className="h-5 w-auto max-w-[46px] shrink-0 object-contain" />
                  ) : null;
                })()}
                {g.name}
              </button>
            ))}
          </div>
        )}
        {loading ? (
          <div className="py-8 text-center text-sm text-dim">Lade Sets…</div>
        ) : filtered.length === 0 ? (
          <div className="py-8 text-center text-sm text-dim">
            Keine Sets gefunden.
          </div>
        ) : (
          grouped.filter((g) => eraFilter === 'all' || g.name === eraFilter).map((g) => {
            const years = g.items
              .map((s) => (s.release_date || '').slice(0, 4))
              .filter((y) => /^\d{4}$/.test(y));
            const minYear = years.length ? Math.min(...years.map((y) => Number(y))) : null;
            const maxYear = years.length ? Math.max(...years.map((y) => Number(y))) : null;
            const seriesTotal = g.items.reduce(
              (n, s) => n + (completion.get(s.set_id)?.total || s.card_count || 0),
              0,
            );
            const seriesOwned = g.items.reduce(
              (n, s) => n + (completion.get(s.set_id)?.owned || 0),
              0,
            );
            const pct = seriesTotal > 0 ? (seriesOwned / seriesTotal) * 100 : 0;
            const pctLabel = pct === 0 ? '0 %' : pct < 1 ? '<1 %' : `${Math.round(pct)} %`;
            return (
              <div key={g.name} className="mb-5">
                {/* Serien-Kopf wie Sammlungs-Übersicht */}
                <button
                  onClick={() => setOpenEra(g.name)}
                  className="w-full rounded-3xl border border-edge/80 bg-gradient-to-br from-surface to-surface/30 px-4 py-3.5 text-left shadow-[0_14px_34px_-26px_rgba(0,0,0,0.95)] transition active:scale-[0.99]"
                >
                  <div className="flex items-center gap-3">
                    {(() => {
                      const lg = eraLogo(g.items, g.name);
                      return lg ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={lg}
                          alt={g.name}
                          className="h-14 w-auto max-w-[120px] shrink-0 object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.5)]"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                      ) : (
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary/30 to-primary/10 text-base font-extrabold text-primary">
                          {g.name.slice(0, 1).toUpperCase()}
                        </span>
                      );
                    })()}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-bold text-foreground">
                        {g.name}
                      </span>
                      <span className="block text-[11px] text-dim">
                        {g.items.length} Erweiterungen
                        {minYear
                          ? ` · ${minYear === maxYear ? minYear : `${minYear} → ${maxYear}`}`
                          : ''}
                      </span>
                    </span>
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-light/70">
                      <ChevronRight size={16} className="text-dim" />
                    </span>
                  </div>
                  <div className="mt-3 flex items-center gap-2.5">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-background/80 ring-1 ring-inset ring-edge/60">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-primary to-emerald-300 transition-all duration-300"
                        style={{ width: `${Math.min(100, pct)}%` }}
                      />
                    </div>
                    <span className="shrink-0 rounded-full bg-surface-light/80 px-2 py-0.5 text-[10px] font-bold tabular-nums text-foreground/85">
                      {seriesOwned}/{seriesTotal} · {pctLabel}
                    </span>
                  </div>
                </button>

              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
