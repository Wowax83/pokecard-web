'use client';

import { useEffect, useMemo, useState } from 'react';
import { Search, ScanLine, Trophy } from 'lucide-react';
import { Card } from '@/types';
import { basePokemonName, loadPokedex, type DexEntry } from '@/lib/pokedex';

const TOTAL = 1025;

const TYPE_COLORS: Record<string, string> = {
  normal: '#A8A77A',
  fire: '#EE8130',
  water: '#6390F0',
  electric: '#F7D02C',
  grass: '#7AC74C',
  ice: '#96D9D6',
  fighting: '#C22E28',
  poison: '#A33EA1',
  ground: '#E2BF65',
  flying: '#A98FF3',
  psychic: '#F95587',
  bug: '#A6B91A',
  rock: '#B6A136',
  ghost: '#735797',
  dragon: '#6F35FC',
  dark: '#705746',
  steel: '#B7B7CE',
  fairy: '#D685AD',
};

const SPRITE = (id: number) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;

function pad3(n: number) {
  return String(n).padStart(3, '0');
}

export default function PokedexBrowser({
  cards,
  onScan,
}: {
  cards: Card[];
  onScan: () => void;
}) {
  const [dex, setDex] = useState<DexEntry[]>([]);
  const [filter, setFilter] = useState<'all' | 'caught' | 'missing'>('all');
  const [query, setQuery] = useState('');

  useEffect(() => {
    let alive = true;
    loadPokedex().then((d) => {
      if (alive) setDex(d);
    });
    return () => {
      alive = false;
    };
  }, []);

  // Bestand je Nationaldex-Nummer (nur eigene Sammlung, keine Wunschliste)
  const byName = useMemo(() => {
    const m = new Map<string, number>();
    for (const e of dex) m.set(basePokemonName(e.name), e.id);
    return m;
  }, [dex]);

  const counts = useMemo(() => {
    const c = new Map<number, number>();
    for (const card of cards) {
      if (card.wishlist) continue;
      const b = basePokemonName(card.name);
      const id = byName.get(b);
      if (id == null) continue;
      c.set(id, (c.get(id) || 0) + (card.quantity || 1));
    }
    return c;
  }, [cards, byName]);

  const caught = counts.size;
  const pct = (caught / TOTAL) * 100;

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const numQ = /^#?(\d{1,4})$/.exec(q);
    return dex.filter((e) => {
      const cnt = counts.get(e.id) || 0;
      if (filter === 'caught' && cnt === 0) return false;
      if (filter === 'missing' && cnt > 0) return false;
      if (!q) return true;
      if (numQ) return e.id === Number(numQ[1]) || pad3(e.id).includes(numQ[1]);
      return basePokemonName(e.name).includes(q);
    });
  }, [dex, counts, filter, query]);

  return (
    <div className="px-4 pt-7">
      {/* Kopf: Gefangen / Prozent / Balken */}
      <div className="flex items-end justify-between">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-dim">
            Gefangen
          </div>
          <div className="mt-0.5 text-[28px] font-extrabold leading-none tracking-tight tabular-nums">
            {caught} <span className="text-[18px] font-bold text-dim">/ 1.025</span>
          </div>
        </div>
        <div className="text-right text-[18px] font-extrabold text-primary">
          {pct.toFixed(1).replace('.', ',')} %
        </div>
      </div>
      <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-surface-light">
        <div
          className="h-full rounded-full bg-primary transition-all"
          style={{ width: `${Math.min(100, pct)}%` }}
        />
      </div>

      {/* Quest-Karte */}
      <div className="mt-4 flex items-center gap-3 rounded-2xl border border-edge bg-surface p-3.5">
        <Trophy size={18} className="shrink-0 text-amber-400" />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] font-semibold">
            Quest „Pokédex per Scanner“
          </div>
          <div className="text-[11px] text-dim">
            {Math.min(caught, 500)} / 500 Pokémon aus deiner Sammlung gescannt
          </div>
        </div>
        <button
          onClick={onScan}
          className="flex shrink-0 items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-xs font-bold text-background transition active:scale-95"
        >
          <ScanLine size={14} strokeWidth={2.4} />
          Scannen
        </button>
      </div>

      {/* Filter + Suche */}
      <div className="mt-4 flex gap-1.5">
        {(
          [
            ['all', 'Alle'],
            ['caught', 'Gefangen'],
            ['missing', 'Fehlend'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setFilter(id)}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              filter === id
                ? 'bg-foreground text-background'
                : 'bg-surface-light text-dim'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="relative mt-2.5">
        <Search
          size={16}
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-dim"
        />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Name oder Nummer"
          className="w-full rounded-full border border-edge bg-surface-light py-2.5 pl-9 pr-4 text-sm outline-none placeholder:text-dim"
        />
      </div>

      {/* Grid */}
      {dex.length === 0 ? (
        <div className="py-10 text-center text-sm text-dim">Lade Pokédex…</div>
      ) : shown.length === 0 ? (
        <div className="py-10 text-center text-sm text-dim">Keine Treffer.</div>
      ) : (
        <div className="mt-3 grid grid-cols-3 gap-2">
          {shown.map((e) => {
            const cnt = counts.get(e.id) || 0;
            const owned = cnt > 0;
            return (
              <div
                key={e.id}
                className={`relative overflow-hidden rounded-2xl border p-1.5 [content-visibility:auto] ${
                  owned ? 'border-primary/40 bg-surface' : 'border-edge bg-surface/50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold tabular-nums text-dim">
                    #{pad3(e.id)}
                  </span>
                  {owned && (
                    <span className="flex h-[16px] min-w-[16px] items-center justify-center rounded-full bg-primary px-1 text-[9px] font-extrabold leading-none text-background">
                      {cnt}
                    </span>
                  )}
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={SPRITE(e.id)}
                  alt={e.name}
                  loading="lazy"
                  className={`mx-auto h-16 w-16 object-contain ${
                    owned ? '' : 'opacity-45 grayscale'
                  }`}
                />
                <div
                  className={`truncate text-center text-[11px] font-semibold ${
                    owned ? 'text-foreground' : 'text-dim'
                  }`}
                >
                  {e.name}
                </div>
                <div className="mt-1 flex justify-center gap-1">
                  {e.types.map((ty) => (
                    <span
                      key={ty}
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: TYPE_COLORS[ty] || '#888' }}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
