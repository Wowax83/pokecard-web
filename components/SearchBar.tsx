'use client';

import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { SearchResult } from '@/types';
import { searchCards, fmtEur } from '@/lib/api';
import { useLanguage } from '@/lib/i18n';
import AddCardSheet from '@/components/AddCardSheet';

export default function SearchBar({
  value,
  onChange,
  onAdd,
  onSearchSubmit,
}: {
  value: string;
  onChange: (v: string) => void;
  onAdd: (r: SearchResult, opts?: { language?: string; condition?: string; quantity?: number; grade?: string; wishlist?: boolean; edition?: string; purchasePrice?: number }) => void;
  onSearchSubmit?: (q: string) => void;
}) {
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [pendingCard, setPendingCard] = useState<SearchResult | null>(null);
  const { cardName, t } = useLanguage();

  useEffect(() => {
    const query = value.trim();
    if (query.length < 2) {
      setResults([]);
      setLoaded(false);
      return;
    }
    const t = setTimeout(async () => {
      try {
        const r = await searchCards(query);
        setResults(r);
      } catch {
        setResults([]);
      }
      setLoaded(true);
    }, 300);
    return () => clearTimeout(t);
  }, [value]);

  return (
    <>
      <div className="px-5 pt-4">
      <div className="relative">
        <button
          type="button"
          aria-label="Suchen"
          onClick={() => {
            const q = value.trim();
            if (q.length >= 2 && onSearchSubmit) onSearchSubmit(q);
          }}
          className="absolute left-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-dim transition hover:text-primary"
        >
          <Search size={17} />
        </button>
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              const q = value.trim();
              if (q.length >= 2 && onSearchSubmit) onSearchSubmit(q);
            }
          }}
          placeholder={t('search.placeholder')}
          className="w-full rounded-full border border-edge bg-surface-light py-3 pl-10 pr-4 text-[15px] text-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] outline-none transition-all duration-200 placeholder:text-dim focus:border-primary/60 focus:bg-surface-light/90 focus:shadow-[0_0_0_4px_rgba(52,196,164,0.12)]"
        />
      </div>
      {results.length > 0 && (
        <div className="mt-2">
          {results.map((r) => {
            const p = r.price_eur > 0 ? fmtEur(r.price_eur) : '—';
            return (
              <button
                key={r.id}
                onClick={() => {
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
