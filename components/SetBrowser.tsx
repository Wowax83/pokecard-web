'use client';

import { useEffect, useMemo, useState } from 'react';
import { CardSet, SearchResult } from '@/types';
import { getSets, getSetCards, fmtEur } from '@/lib/api';

export default function SetBrowser({ onAdd }: { onAdd: (r: SearchResult) => void }) {
  const [sets, setSets] = useState<CardSet[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<CardSet | null>(null);
  const [cards, setCards] = useState<SearchResult[]>([]);
  const [cardsLoading, setCardsLoading] = useState(false);
  const [selectedCard, setSelectedCard] = useState<SearchResult | null>(null);

  useEffect(() => {
    getSets()
      .then((data) => setSets(data))
      .catch(() => setSets([]))
      .finally(() => setLoading(false));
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
    const price =
      selectedCard.price_eur > 0
        ? selectedCard.price_eur
        : selectedCard.price_usd;
    const avg30 = selectedCard.avg30 || 0;
    const change = avg30 > 0 ? ((price - avg30) / avg30) * 100 : 0;
    const absChange = avg30 > 0 ? price - avg30 : 0;
    const down = change < 0;
    return (
      <div className="mt-6 px-4 pb-5">
        <div className="mb-4 flex items-center gap-3">
          <button
            onClick={() => setSelectedCard(null)}
            className="text-sm font-semibold text-[#34C4A4]"
          >
            ←
          </button>
          <h3 className="flex-1 truncate text-center text-lg font-bold">
            {selectedCard.name}
          </h3>
          <span className="w-6" />
        </div>

        <div className="flex justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={selectedCard.image_url}
            alt={selectedCard.name}
            className="w-60 rounded-xl"
          />
        </div>

        <div className="mt-4 flex items-center justify-between">
          <span className="text-sm font-semibold text-[#8E8E93]">Preise</span>
          <span className="rounded bg-[#E5484D]/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#E5484D]">
            Live
          </span>
        </div>

        <div className="mt-2 rounded-xl border border-[#232329] bg-[#141416] p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-[#8E8E93]">Ø Preis</span>
            <span className="text-xl font-bold">
              {price > 0 ? fmtEur(price) : '—'}
            </span>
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

        <button
          onClick={() => onAdd(selectedCard)}
          className="mt-4 w-full rounded-xl bg-[#34C4A4] py-3 text-base font-bold text-black"
        >
          Zur Sammlung hinzufügen
        </button>
      </div>
    );
  }

  // Karten-Ansicht eines Sets
  if (selected) {
    return (
      <div className="mt-6 px-4 pb-5">
        <button
          onClick={() => {
            setSelected(null);
            setCards([]);
          }}
          className="mb-3 text-sm font-semibold text-[#34C4A4]"
        >
          ← Alle Sets
        </button>
        <div className="mb-3 flex items-center gap-3">
          {(selected.logo_url || selected.symbol) && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={selected.logo_url || selected.symbol}
              alt={selected.name}
              className="h-9 w-9 shrink-0 object-contain"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          )}
          <div className="min-w-0">
            <h3 className="truncate text-lg font-bold">{selected.name}</h3>
            <div className="text-xs text-[#8E8E93]">
              {selected.set_code || '—'} · {selected.card_count} Karten
            </div>
          </div>
        </div>
        {cardsLoading ? (
          <div className="py-8 text-center text-sm text-[#8E8E93]">Lade Karten…</div>
        ) : cards.length === 0 ? (
          <div className="py-8 text-center text-sm text-[#8E8E93]">
            Keine Karten gefunden.
          </div>
        ) : (
          cards.map((c) => (
            <div
              key={c.id}
              onClick={() => setSelectedCard(c)}
              className="mb-2 flex cursor-pointer items-center gap-3 rounded-xl border border-[#232329] bg-[#141416] px-3 py-2.5"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={c.image_url}
                alt={c.name}
                loading="lazy"
                className="h-10 w-7 shrink-0 rounded bg-black object-contain"
              />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px] font-semibold">{c.name}</div>
                <div className="text-xs text-[#8E8E93]">
                  {c.number ? `${c.number} · ` : ''}
                  {c.price_eur > 0
                    ? fmtEur(c.price_eur)
                    : c.price_usd > 0
                      ? `$${c.price_usd.toFixed(2)}`
                      : '—'}
                </div>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onAdd(c);
                }}
                aria-label="Zur Sammlung"
                className="h-8 w-8 shrink-0 rounded-full bg-[#34C4A4] text-lg font-bold text-black"
              >
                +
              </button>
            </div>
          ))
        )}
      </div>
    );
  }

  // Set-Liste
  return (
    <div className="mt-6">
      <div className="px-5">
        <h2 className="text-sm font-bold uppercase tracking-wider text-[#8E8E93]">
          Sets durchsuchen
        </h2>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Set suchen (Name oder Code)…"
          className="mt-2 w-full rounded-xl border border-[#232329] bg-[#141416] px-4 py-2.5 text-[15px] text-white placeholder-[#8E8E93] outline-none focus:border-[#34C4A4]"
        />
      </div>

      <div className="mt-3 px-4 pb-5">
        {loading ? (
          <div className="py-8 text-center text-sm text-[#8E8E93]">Lade Sets…</div>
        ) : filtered.length === 0 ? (
          <div className="py-8 text-center text-sm text-[#8E8E93]">
            Keine Sets gefunden.
          </div>
        ) : (
          grouped.map((g) => (
            <div key={g.name} className="mb-4">
              <div className="mb-2 flex items-baseline justify-between px-1">
                <h3 className="text-sm font-bold text-white">{g.name}</h3>
                <span className="text-xs text-[#8E8E93]">
                  Gesamt {g.items.reduce((n, s) => n + (s.card_count || 0), 0)}
                </span>
              </div>
              {g.items.map((s) => (
                <button
                  key={s.set_id}
                  onClick={() => openSet(s)}
                  className="mb-2 flex w-full items-center gap-3 rounded-xl border border-[#232329] bg-[#141416] px-3 py-2.5 text-left"
                >
                  {(s.logo_url || s.symbol) && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={s.logo_url || s.symbol}
                      alt={s.name}
                      loading="lazy"
                      className="h-8 w-8 shrink-0 object-contain"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[15px] font-semibold">{s.name}</div>
                    <div className="text-[11px] text-[#8E8E93]">
                      {s.set_code || '—'} · {s.card_count} Karten
                    </div>
                  </div>
                  <span className="text-[#8E8E93]">›</span>
                </button>
              ))}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
