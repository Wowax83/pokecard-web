'use client';

import { useEffect, useMemo, useState } from 'react';
import { CardSet, SearchResult } from '@/types';
import { getSets, getSetCards, fmtEur, getSetCompletion } from '@/lib/api';
import { useLanguage } from '@/lib/i18n';
import CardDetail from '@/components/CardDetail';
import AddCardSheet from '@/components/AddCardSheet';
import CardTile from '@/components/CardTile';
import ViewToggle from '@/components/ViewToggle';
import useSwipeBack from '@/lib/useSwipeBack';
import BackButton from '@/components/BackButton';

export default function SetBrowser({
  onAdd,
  onSelectionChange,
  collectionQuantities,
}: {
  onAdd: (r: SearchResult, opts?: { language?: string; condition?: string; quantity?: number; grade?: string; wishlist?: boolean }) => void;
  onSelectionChange?: (open: boolean) => void;
  collectionQuantities: Map<string, number>;
}) {
  const [sets, setSets] = useState<CardSet[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<CardSet | null>(null);
  const [cards, setCards] = useState<SearchResult[]>([]);
  const [cardsLoading, setCardsLoading] = useState(false);
  const [selectedCard, setSelectedCard] = useState<SearchResult | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [pendingCard, setPendingCard] = useState<SearchResult | null>(null);
  const [completion, setCompletion] = useState<Map<string, { total: number; owned: number }>>(new Map());
  const { cardName } = useLanguage();

  const swipeBackToSets = useSwipeBack(() => {
    setSelected(null);
    setCards([]);
  });

  useEffect(() => {
    onSelectionChange?.(selected !== null || selectedCard !== null);
  }, [selected, selectedCard, onSelectionChange]);

  useEffect(() => {
    getSets()
      .then((data) => setSets(data))
      .catch(() => setSets([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    getSetCompletion()
      .then((data) => {
        const m = new Map<string, { total: number; owned: number }>();
        for (const c of data) m.set(c.set_id, { total: c.total, owned: c.owned });
        setCompletion(m);
      })
      .catch(() => {});
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sets;
    return sets.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.set_code || '').toLowerCase().includes(q),
    );
  }, [sets, query]);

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

  function openSet(s: CardSet) {
    setSelected(s);
    setCardsLoading(true);
    getSetCards(s.set_id)
      .then((d) => setCards(d))
      .catch(() => setCards([]))
      .finally(() => setCardsLoading(false));
  }

  // Karten-Detailansicht (beim Antippen einer Karte)
  if (selectedCard) {
    return (
      <>
        <CardDetail
          card={selectedCard}
          onBack={() => setSelectedCard(null)}
          onAdd={(c) => setPendingCard(c)}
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
          }}
          label="Alle Sets"
        />
        <div className="mb-3 flex items-center gap-3">
          {(selected.logo_url || selected.symbol) && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={selected.logo_url || selected.symbol}
              alt={cardName(selected.name, selected.name_en)}
              className="h-14 w-14 shrink-0 object-contain"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          )}
          <div className="min-w-0">
            <h3 className="truncate text-lg font-bold">{cardName(selected.name, selected.name_en)}</h3>
            <div className="text-xs text-dim">
              {selected.set_code || '—'} · {selected.card_count} Karten
            </div>
          </div>
        </div>
        {!cardsLoading && cards.length > 0 && (
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs text-dim">{cards.length} Karten</span>
            <ViewToggle view={viewMode} onChange={setViewMode} />
          </div>
        )}
        {cardsLoading ? (
          <div className="py-8 text-center text-sm text-dim">Lade Karten…</div>
        ) : cards.length === 0 ? (
          <div className="py-8 text-center text-sm text-dim">
            Keine Karten gefunden.
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-2 gap-3">
            {cards.map((c) => (
              <CardTile
                key={c.id}
                name={cardName(c.name, c.name_en)}
                image_url={c.image_url}
                priceText={c.price_eur > 0 ? fmtEur(c.price_eur) : '—'}
                subtitle={c.number || undefined}
                badge={
                  (collectionQuantities.get(c.id) || 0) > 0
                    ? `${collectionQuantities.get(c.id)}×`
                    : undefined
                }
                onClick={() => setSelectedCard(c)}
                action={
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setPendingCard(c);
                    }}
                    aria-label="Zur Sammlung"
                    className="mt-2 w-full rounded-full bg-primary py-1.5 text-sm font-bold text-background"
                  >
                    +
                  </button>
                }
              />
            ))}
          </div>
        ) : (
          cards.map((c) => (
            <div
              key={c.id}
              onClick={() => setSelectedCard(c)}
              className="mb-2 flex cursor-pointer items-center gap-3 rounded-xl border border-edge bg-surface px-3 py-2.5"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={c.image_url}
                alt={cardName(c.name, c.name_en)}
                loading="lazy"
                className="h-10 w-7 shrink-0 rounded bg-background object-contain"
              />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px] font-semibold">{cardName(c.name, c.name_en)}</div>
                <div className="text-xs text-dim">
                  {c.number ? `${c.number} · ` : ''}
                  {c.price_eur > 0 ? fmtEur(c.price_eur) : '—'}
                </div>
                {(collectionQuantities.get(c.id) || 0) > 0 && (
                  <div className="mt-0.5 text-xs font-bold text-primary">
                    {collectionQuantities.get(c.id)}×
                  </div>
                )}
              </div>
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

  // Set-Liste
  return (
    <div className="mt-6">
      <div className="px-5">
        <h2 className="text-sm font-bold uppercase tracking-wider text-dim">
          Sets durchsuchen
        </h2>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Set suchen (Name oder Code)…"
          className="mt-2 w-full rounded-xl border border-edge bg-surface px-4 py-2.5 text-[15px] text-foreground placeholder:text-dim outline-none focus:border-primary"
        />
      </div>

      <div className="mt-3 px-4 pb-5">
        {loading ? (
          <div className="py-8 text-center text-sm text-dim">Lade Sets…</div>
        ) : filtered.length === 0 ? (
          <div className="py-8 text-center text-sm text-dim">
            Keine Sets gefunden.
          </div>
        ) : (
          grouped.map((g) => (
            <div key={g.name} className="mb-4">
              <div className="mb-1 flex items-baseline justify-between px-1">
                <h3 className="text-xl font-bold text-foreground">{g.name}</h3>
                <span className="text-sm text-dim">
                  Gesamt {g.items.reduce((n, s) => n + (s.card_count || 0), 0)}
                </span>
              </div>
              {g.items.map((s, idx) => {
                const comp = completion.get(s.set_id);
                return (
                <button
                  key={s.set_id}
                  onClick={() => openSet(s)}
                  className={`flex w-full items-center gap-3 px-1 py-3 text-left ${
                    idx < g.items.length - 1 ? 'border-b border-edge' : ''
                  }`}
                >
                  {(s.logo_url || s.symbol) && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={s.logo_url || s.symbol}
                      alt={cardName(s.name, s.name_en)}
                      loading="lazy"
                      className="h-12 w-12 shrink-0 object-contain"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-base font-bold">{cardName(s.name, s.name_en)}</div>
                    {comp && comp.total > 0 && (
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-edge">
                        <div
                          className="h-full bg-primary"
                          style={{ width: `${Math.min(100, (comp.owned / comp.total) * 100)}%` }}
                        />
                      </div>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    {s.set_code && (
                      <span className="rounded-md bg-surface-light px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-foreground">
                        {s.set_code}
                      </span>
                    )}
                    {comp && comp.total > 0 ? (
                      <span className="text-xs text-dim">
                        {comp.owned}/{comp.total} · {Math.round((comp.owned / comp.total) * 100)}%
                      </span>
                    ) : (
                      <span className="text-xs text-dim">{s.card_count} Karten</span>
                    )}
                  </div>
                </button>
                );
              })}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
