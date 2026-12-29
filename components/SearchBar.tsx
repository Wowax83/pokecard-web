'use client';

import { useEffect, useState } from 'react';
import { Clock, Search, X } from 'lucide-react';
import { SearchResult } from '@/types';
import { searchCards, fmtEur } from '@/lib/api';
import { useLanguage } from '@/lib/i18n';
import AddCardSheet from '@/components/AddCardSheet';
import {
  addSearchHistory,
  clearSearchHistory,
  getSearchHistory,
  removeSearchHistory,
  SearchHistoryItem,
} from '@/lib/searchHistory';

export default function SearchBar({
  value,
  onChange,
  onAdd,
  onSearchSubmit,
  searchOverride,
  placeholder,
  historyScope = 'pokemon',
}: {
  value: string;
  onChange: (v: string) => void;
  onAdd: (r: SearchResult, opts?: { language?: string; condition?: string; quantity?: number; grade?: string; wishlist?: boolean; edition?: string; purchasePrice?: number }) => void;
  onSearchSubmit?: (q: string) => void;
  searchOverride?: (query: string, limit: number, offset: number) => Promise<SearchResult[]>;
  placeholder?: string;
  historyScope?: string;
}) {
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [pendingCard, setPendingCard] = useState<SearchResult | null>(null);
  const [history, setHistory] = useState<SearchHistoryItem[]>([]);
  const [focused, setFocused] = useState(false);
  const { cardName, t } = useLanguage();

  useEffect(() => {
    setHistory(getSearchHistory(historyScope));
  }, [historyScope]);

  function submit(q: string) {
    const term = q.trim();
    if (term.length < 2) return;
    addSearchHistory(term, historyScope);
    setHistory(getSearchHistory(historyScope));
    onSearchSubmit?.(term);
  }

  useEffect(() => {
    const query = value.trim();
    if (query.length < 2) {
      setResults([]);
      setLoaded(false);
      return;
    }
    let alive = true;
    const t = setTimeout(async () => {
      try {
        const r = await (searchOverride ? searchOverride(query, 20, 0) : searchCards(query, 20, 0));
        if (alive) setResults(r);
      } catch {
        if (alive) setResults([]);
      }
      if (alive) setLoaded(true);
    }, 300);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [value, searchOverride]);

  return (
    <>
      <div className="px-5 pt-4">
      <div className="relative">
        <button
          type="button"
          aria-label="Suchen"
          onClick={() => submit(value)}
          className="absolute left-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-dim transition hover:text-primary"
        >
          <Search size={17} />
        </button>
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => {
            setHistory(getSearchHistory(historyScope));
            setFocused(true);
          }}
          onBlur={() => setTimeout(() => setFocused(false), 150)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') submit(value);
          }}
          placeholder={placeholder || t('search.placeholder')}
          className="w-full rounded-full border border-white/10 bg-white/[0.06] py-3 pl-10 pr-4 text-[15px] text-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] outline-none backdrop-blur-xl transition-all duration-200 placeholder:text-dim focus:border-primary/60 focus:bg-white/[0.09] focus:shadow-[0_0_0_4px_rgba(46,230,214,0.14)]"
        />
      </div>
      {results.length > 0 && (
        <div className="mt-2 max-h-[55vh] overscroll-y-contain overflow-y-auto">
          {results.map((r) => {
            const p = r.price_eur > 0 ? fmtEur(r.price_eur) : '—';
            return (
              <button
                key={r.id}
                onClick={() => {
                  if (value.trim().length >= 2) addSearchHistory(value.trim(), historyScope);
                  setPendingCard(r);
                  onChange('');
                  setResults([]);
                  setLoaded(false);
                }}
                className="mb-2 flex w-full items-center gap-3 rounded-2xl border border-edge bg-surface p-2.5 text-left transition hover:border-primary/40 active:scale-[0.99]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={r.image_url}
                  alt={cardName(r.name, r.name_en)}
                  loading="lazy"
                  className="h-16 w-12 rounded-md bg-background object-contain"
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold">{cardName(r.name, r.name_en)}</div>
                  <div className="text-xs text-dim">
                    {r.set_name}
                    {r.number ? ` · #${r.number}` : ''}
                  </div>
                </div>
                <div className="text-sm font-bold text-primary">{p}</div>
              </button>
            );
          })}
          {results.length >= 20 && onSearchSubmit && (
            <button
              type="button"
              onClick={() => submit(value)}
              className="mb-2 w-full rounded-2xl border border-primary/40 bg-primary/10 py-2.5 text-xs font-bold text-primary"
            >
              Alle Ergebnisse anzeigen →
            </button>
          )}
        </div>
      )}
      {focused && value.trim().length < 2 && history.length > 0 && (
        <div className="mt-2 overflow-hidden rounded-2xl border border-edge bg-surface">
          <div className="flex items-center justify-between px-3.5 pb-1 pt-2.5">
            <span className="text-[11px] font-bold uppercase tracking-wide text-dim">
              Zuletzt gesucht
            </span>
            <button
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                clearSearchHistory(historyScope);
                setHistory([]);
              }}
              className="text-[11px] font-semibold text-primary"
            >
              Verlauf löschen
            </button>
          </div>
          {history.map((h) => (
            <div key={h.q} className="flex items-center border-t border-edge/60">
              <button
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onChange(h.q);
                  addSearchHistory(h.q, historyScope);
                }}
                className="flex min-w-0 flex-1 items-center gap-2.5 px-3.5 py-2.5 text-left text-sm"
              >
                <Clock size={14} className="shrink-0 text-dim" />
                <span className="truncate">{h.q}</span>
              </button>
              <button
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  removeSearchHistory(h.q, historyScope);
                  setHistory(getSearchHistory(historyScope));
                }}
                aria-label="Eintrag entfernen"
                className="px-3 py-2.5 text-dim"
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
      {loaded && results.length === 0 && (
        <div className="py-6 text-center text-sm text-dim">
          Keine Treffer.
        </div>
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
