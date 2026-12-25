'use client';

import { useEffect, useMemo, useState } from 'react';
import PokeLogo from '@/components/PokeLogo';
import { Search, ScanLine, Trophy, Lock, X, Award, Ruler, Weight } from 'lucide-react';
import { Card } from '@/types';
import { effectiveValue } from '@/lib/api';
import { basePokemonName, loadPokedex, type DexEntry } from '@/lib/pokedex';

const TOTAL = 1025;
// Pokédex-Meilensteine (nächster erreichbarer Pokal)
const MILESTONES = [10, 25, 50, 100, 250, 500, 750, 1025];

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

const TYPE_DE: Record<string, string> = {
  normal: 'Normal',
  fire: 'Feuer',
  water: 'Wasser',
  electric: 'Elektro',
  grass: 'Pflanze',
  ice: 'Eis',
  fighting: 'Kampf',
  poison: 'Gift',
  ground: 'Boden',
  flying: 'Flug',
  psychic: 'Psycho',
  bug: 'Käfer',
  rock: 'Gestein',
  ghost: 'Geist',
  dragon: 'Drache',
  dark: 'Unlicht',
  steel: 'Stahl',
  fairy: 'Fee',
};

// jsDelivr-CDN (schnell, zuverlässig) mit GitHub-raw als Fallback
const ARTWORK = (id: number) =>
  `https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon/other/official-artwork/${id}.png`;
const ARTWORK_FB = (id: number) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;

const SPRITE = (id: number) =>
  `https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon/${id}.png`;
const SPRITE_FB = (id: number) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;

function imgFallback(fb: string) {
  return (e: React.SyntheticEvent<HTMLImageElement>) => {
    const el = e.currentTarget;
    if (el.dataset.fb !== '1') {
      el.dataset.fb = '1';
      el.src = fb;
    }
  };
}

function pad3(n: number) {
  return String(n).padStart(3, '0');
}

/** Editierdistanz (Levenshtein) für tolerante Namenssuche */
function lev(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  const dp: number[] = new Array(n + 1);
  for (let j = 0; j <= n; j++) dp[j] = j;
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[n];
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
  const [showTrophies, setShowTrophies] = useState(false);
  const [detail, setDetail] = useState<DexEntry | null>(null);
  const [dexLoading, setDexLoading] = useState(true);
  const [dexError, setDexError] = useState(false);
  const [dexLimit, setDexLimit] = useState(90);

  const loadDex = () => {
    let alive = true;
    setDexError(false);
    setDexLoading(true);
    loadPokedex()
      .then((d) => {
        if (!alive) return;
        setDex(d);
        setDexLoading(false);
        if (!d || d.length === 0) setDexError(true);
      })
      .catch(() => {
        if (!alive) return;
        setDexError(true);
        setDexLoading(false);
      });
    return () => {
      alive = false;
    };
  };

  useEffect(() => loadDex(), []);

  // Bestand je Nationaldex-Nummer (nur eigene Sammlung, keine Wunschliste)
  // Namens-Map: deutsche UND englische Namen (je nach Kartensprache) → Nationaldex-Nummer
  const byName = useMemo(() => {
    const m = new Map<string, number>();
    for (const e of dex) {
      for (const nm of [e.name, e.nameEn]) {
        const b = basePokemonName(nm || '');
        if (b && !m.has(b)) m.set(b, e.id);
      }
    }
    return m;
  }, [dex]);

  const counts = useMemo(() => {
    const c = new Map<number, number>();
    for (const card of cards) {
      if (card.wishlist) continue;
      let id: number | null = null;
      for (const nm of [card.name, card.name_en]) {
        if (!nm) continue;
        const b = basePokemonName(nm);
        if (!b) continue;
        const hit = byName.get(b);
        if (hit != null) {
          id = hit;
          break;
        }
      }
      if (id == null) continue;
      c.set(id, (c.get(id) || 0) + (card.quantity || 1));
    }
    return c;
  }, [cards, byName]);

  const caught = counts.size;
  const pct = (caught / TOTAL) * 100;

  // Sammlungskennzahlen für Pokale
  const stats = useMemo(() => {
    let qty = 0;
    let value = 0;
    let graded = 0;
    const langs = new Set<string>();
    const sets = new Set<string>();
    for (const c of cards) {
      if (c.wishlist) continue;
      const q = c.quantity || 1;
      qty += q;
      value += effectiveValue(c) * q;
      if (c.grade) graded += q;
      if (c.language) langs.add(c.language);
      if (c.set_name) sets.add(c.set_name);
    }
    return { qty, value, graded, langs: langs.size, sets: sets.size };
  }, [cards]);

  // Pokale
  const trophies = useMemo(() => {
    type T = {
      id: string;
      title: string;
      desc: string;
      earned: boolean;
      progress: number;
      progressLabel: string;
    };
    const list: T[] = [];
    const add = (id: string, title: string, desc: string, val: number, target: number) => {
      const earned = val >= target;
      list.push({
        id,
        title,
        desc,
        earned,
        progress: Math.min(100, (val / target) * 100),
        progressLabel: `${Math.min(Math.round(val), target)} / ${target}`,
      });
    };
    add('cards10', 'Sammler I', '10 Karten in der Sammlung', stats.qty, 10);
    add('cards25', 'Sammler II', '25 Karten in der Sammlung', stats.qty, 25);
    add('cards50', 'Sammler III', '50 Karten in der Sammlung', stats.qty, 50);
    add('cards100', 'Sammler IV', '100 Karten in der Sammlung', stats.qty, 100);
    add('dex10', 'Pokédex-Starter', '10 verschiedene Pokémon-Arten', caught, 10);
    add('dex25', 'Pokédex-Forscher', '25 verschiedene Pokémon-Arten', caught, 25);
    add('dex50', 'Pokédex-Kenner', '50 verschiedene Pokémon-Arten', caught, 50);
    add('dex100', 'Pokédex-Profi', '100 verschiedene Pokémon-Arten', caught, 100);
    add('dex250', 'Pokédex-Meister', '250 verschiedene Pokémon-Arten', caught, 250);
    add('dex500', 'Pokédex-Legende', '500 verschiedene Pokémon-Arten', caught, 500);
    add('graded1', 'Erster Grad', '1 gegradete Karte', stats.graded, 1);
    add('graded5', 'Grading-Profi', '5 gegradete Karten', stats.graded, 5);
    add('value500', 'Wertvoll I', '500 € Sammlungswert', stats.value, 500);
    add('value1000', 'Wertvoll II', '1.000 € Sammlungswert', stats.value, 1000);
    add('value5000', 'Wertvoll III', '5.000 € Sammlungswert', stats.value, 5000);
    add('value10000', 'Wertvoll IV', '10.000 € Sammlungswert', stats.value, 10000);
    add('lang2', 'Sprachenfuchs I', 'Karten in 2 Sprachen', stats.langs, 2);
    add('lang3', 'Sprachenfuchs II', 'Karten in 3 Sprachen', stats.langs, 3);
    add('sets3', 'Set-Sammler I', 'Karten aus 3 Sets', stats.sets, 3);
    add('sets10', 'Set-Sammler II', 'Karten aus 10 Sets', stats.sets, 10);
    return list;
  }, [stats, caught]);

  const earnedTrophies = trophies.filter((t) => t.earned).length;

  // Nächster erreichbarer Pokédex-Meilenstein (realistische Quest)
  const nextMs = MILESTONES.find((m) => m > caught) ?? TOTAL;
  const prevMs = [0, ...MILESTONES][MILESTONES.indexOf(nextMs)] ?? 0;
  const questPct = Math.min(100, ((caught - prevMs) / (nextMs - prevMs)) * 100);
  const questDone = caught >= TOTAL;

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const numQ = /^#?(\d{1,4})$/.exec(q);
    const base = dex.filter((e) => {
      const cnt = counts.get(e.id) || 0;
      if (filter === 'caught' && cnt === 0) return false;
      if (filter === 'missing' && cnt > 0) return false;
      return true;
    });
    if (!q) return base;
    if (numQ) return base.filter((e) => e.id === Number(numQ[1]) || pad3(e.id).includes(numQ[1]));
    const direct = base.filter((e) => basePokemonName(e.name).includes(q));
    if (direct.length > 0 || q.length < 3) return direct;
    // Tippfehler-Toleranz: Editierdistanz ≤ 2 (bei kurzen Namen 1)
    const tol = q.length <= 4 ? 1 : 2;
    return base
      .map((e) => ({ e, d: lev(q, basePokemonName(e.name)) }))
      .filter((x) => x.d <= tol)
      .sort((a, b) => a.d - b.d)
      .slice(0, 24)
      .map((x) => x.e);
  }, [dex, counts, filter, query]);

  useEffect(() => {
    setDexLimit(90);
  }, [query, filter]);

  const visibleDex = shown.slice(0, dexLimit);

  return (
    <div className="px-4 pt-6">
      <div className="mb-3 flex items-center gap-2.5">
        <PokeLogo size={38} />
        <div>
          <div className="bg-gradient-to-r from-primary via-emerald-300 to-sky-400 bg-clip-text text-[21px] font-black leading-none tracking-tight text-transparent">
            Pokédex
          </div>
          <div className="mt-0.5 text-[8px] font-bold uppercase tracking-[0.32em] text-dim">1.025 Arten</div>
        </div>
      </div>
      <div className="card p-4">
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
          className="h-full rounded-full bg-gradient-to-r from-primary to-emerald-300 transition-all"
          style={{ width: `${Math.min(100, pct)}%` }}
        />
      </div>
      </div>

      {/* Quest: nächster Pokédex-Meilenstein (mit Pokal als Belohnung) */}
      <div className="mt-3 card p-3.5">
        <div className="flex items-start gap-3">
          <Trophy size={18} className="mt-0.5 shrink-0 text-amber-400" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-semibold">
              Quest „Pokédex-Jäger“
            </div>
            <div className="text-[11px] text-dim">
              {questDone
                ? 'Pokédex komplett – alle 1.025 Arten gesammelt!'
                : `Nächster Pokal „${nextMs} Arten“ · noch ${nextMs - caught} Pokémon fehlen`}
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
        <div className="mt-2.5 flex items-center gap-2">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-light">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-300 transition-all"
              style={{ width: `${questDone ? 100 : questPct}%` }}
            />
          </div>
          <span className="text-[10px] font-bold tabular-nums text-dim">
            {questDone ? TOTAL : Math.min(caught, nextMs)} / {questDone ? TOTAL : nextMs}
          </span>
        </div>
      </div>

      {/* Pokale-Button */}
      <button
        onClick={() => setShowTrophies(true)}
        className="panel mt-3 flex w-full items-center justify-between px-3.5 py-2.5 text-left transition hover:border-amber-400/50 active:scale-[0.99]"
      >
        <span className="flex items-center gap-2 text-[13px] font-bold">
          <Award size={16} className="text-amber-400" />
          Pokale
        </span>
        <span className="text-[11px] font-semibold text-dim">
          {earnedTrophies} / {trophies.length} erhalten ›
        </span>
      </button>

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
        dexError ? (
          <div className="py-10 text-center text-sm text-dim">
            <div>Pokédex konnte nicht geladen werden.</div>
            <button
              onClick={loadDex}
              className="mt-3 rounded-full bg-primary px-4 py-2 text-xs font-bold text-background"
            >
              Erneut versuchen
            </button>
          </div>
        ) : (
          <div className="py-10 text-center text-sm text-dim">
            {dexLoading ? 'Lade Pokédex…' : 'Keine Daten.'}
          </div>
        )
      ) : shown.length === 0 ? (
        <div className="py-10 text-center text-sm text-dim">Keine Treffer.</div>
      ) : (
        <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
          {visibleDex.map((e) => {
            const cnt = counts.get(e.id) || 0;
            const owned = cnt > 0;
            return (
              <div
                key={e.id}
                onClick={owned ? () => setDetail(e) : undefined}
                role={owned ? 'button' : undefined}
                tabIndex={owned ? 0 : undefined}
                onKeyDown={
                  owned
                    ? (ev) => {
                        if (ev.key === 'Enter' || ev.key === ' ') setDetail(e);
                      }
                    : undefined
                }
                className={`relative overflow-hidden rounded-2xl border p-1.5 [content-visibility:auto] ${
                  owned
                    ? 'cursor-pointer border-primary/40 bg-surface transition active:scale-[0.97]'
                    : 'border-edge bg-surface/50'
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
                  decoding="async"
                  onError={imgFallback(SPRITE_FB(e.id))}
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
      {shown.length > visibleDex.length && (
        <div className="mt-4 flex justify-center">
          <button
            onClick={() => setDexLimit((n) => n + 120)}
            className="rounded-full border border-primary/40 bg-primary/10 px-5 py-2.5 text-xs font-bold text-primary"
          >
            Mehr anzeigen ({visibleDex.length} von {shown.length})
          </button>
        </div>
      )}

      {/* Pokémon-Detail (nur für gefangene Arten) */}
      {detail && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-3 backdrop-blur-sm sm:items-center"
          onClick={() => setDetail(null)}
        >
          <div
            className="max-h-[85vh] w-full max-w-md overscroll-y-contain overflow-y-auto rounded-3xl border border-edge bg-surface p-5 shadow-2xl"
            onClick={(ev) => ev.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11px] font-bold tabular-nums text-dim">
                  #{pad3(detail.id)}
                </div>
                <h2 className="text-[20px] font-extrabold leading-tight">{detail.name}</h2>
                {detail.genus && <div className="text-[11px] text-dim">{detail.genus}</div>}
              </div>
              <button
                onClick={() => setDetail(null)}
                aria-label="Schließen"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-light text-dim"
              >
                <X size={17} />
              </button>
            </div>

            <div className="mt-3 flex justify-center rounded-2xl bg-background/60 p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={ARTWORK(detail.id)}
                alt={detail.name}
                decoding="async"
                onError={imgFallback(ARTWORK_FB(detail.id))}
                className="h-44 w-44 object-contain"
              />
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              {detail.types.map((ty) => (
                <span
                  key={ty}
                  className="rounded-full px-2.5 py-1 text-[11px] font-bold text-white"
                  style={{ backgroundColor: TYPE_COLORS[ty] || '#888' }}
                >
                  {TYPE_DE[ty] || ty}
                </span>
              ))}
              <span className="ml-auto rounded-full bg-primary/15 px-2.5 py-1 text-[11px] font-bold text-primary">
                {counts.get(detail.id) || 0}× im Besitz
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <div className="rounded-2xl border border-edge bg-surface-light/40 p-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-dim">
                  Größe
                </div>
                <div className="mt-0.5 flex items-center gap-1.5 text-[15px] font-extrabold">
                  <Ruler size={15} className="text-primary" />
                  {(detail.height || 0).toFixed(1).replace('.', ',')} m
                </div>
              </div>
              <div className="rounded-2xl border border-edge bg-surface-light/40 p-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-dim">
                  Gewicht
                </div>
                <div className="mt-0.5 flex items-center gap-1.5 text-[15px] font-extrabold">
                  <Weight size={15} className="text-primary" />
                  {(detail.weight || 0).toFixed(1).replace('.', ',')} kg
                </div>
              </div>
            </div>

            {detail.flavor && (
              <div className="mt-4 rounded-2xl border border-edge bg-surface-light/30 p-3.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-dim">
                  Pokédex-Eintrag
                </div>
                <p className="mt-1.5 text-[13px] leading-relaxed text-foreground/90">
                  {detail.flavor}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Pokale-Übersicht (Overlay) */}
      {showTrophies && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-3 backdrop-blur-sm sm:items-center"
          onClick={() => setShowTrophies(false)}
        >
          <div
            className="max-h-[82vh] w-full max-w-md overscroll-y-contain overflow-y-auto rounded-3xl border border-edge bg-surface p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[17px] font-bold">Pokale</h2>
              <button
                onClick={() => setShowTrophies(false)}
                aria-label="Schließen"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-light text-dim"
              >
                <X size={17} />
              </button>
            </div>
            <p className="mt-0.5 text-[11px] text-dim">
              {earnedTrophies} von {trophies.length} Pokalen erhalten
            </p>
            <div className="mt-4 space-y-2 pb-2">
              {trophies.map((t) => (
                <div
                  key={t.id}
                  className={`flex items-center gap-3 rounded-2xl border p-3 ${
                    t.earned
                      ? 'border-amber-400/40 bg-amber-400/10'
                      : 'border-edge bg-surface-light/40'
                  }`}
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                      t.earned
                        ? 'bg-amber-400/20 text-amber-300'
                        : 'bg-surface-light text-dim'
                    }`}
                  >
                    {t.earned ? <Trophy size={17} /> : <Lock size={15} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div
                      className={`text-[13px] font-bold ${
                        t.earned ? 'text-foreground' : 'text-dim'
                      }`}
                    >
                      {t.title}
                    </div>
                    <div className="text-[11px] text-dim">{t.desc}</div>
                    {!t.earned && (
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-light">
                        <div
                          className="h-full rounded-full bg-primary/70"
                          style={{ width: `${t.progress}%` }}
                        />
                      </div>
                    )}
                  </div>
                  <span className="shrink-0 text-[11px] font-semibold tabular-nums text-dim">
                    {t.earned ? '✓' : t.progressLabel}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
