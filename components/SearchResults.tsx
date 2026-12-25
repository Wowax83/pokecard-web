'use client';

import { useEffect, useState } from 'react';
import { Heart } from 'lucide-react';
import { SearchResult } from '@/types';
import { searchCards, fmtEur } from '@/lib/api';
import { useLanguage } from '@/lib/i18n';
import useSwipeBack from '@/lib/useSwipeBack';
import BackButton from '@/components/BackButton';
import AddCardSheet from '@/components/AddCardSheet';

function flagOf(lang?: string): string {
  const k = (lang || 'de').toLowerCase();
  if (k === 'en') return '🇬🇧';
  if (k === 'ja' || k === 'jp') return '🇯🇵';
  if (k === 'ko' || k === 'kr') return '🇰🇷';
  if (k.startsWith('zh')) return '🇨🇳';
  return '🇩🇪';
}

export default function SearchResults({
  query,
  onBack,
  onAdd,
  wishlistIds,
  onToggleWishlist,
}: {
  query: string;
  onBack: () => void;
  wishlistIds?: Set<string>;
  onToggleWishlist?: (r: SearchResult) => void;
  onAdd: (
    r: SearchResult,
    opts?: {
      language?: string;
      condition?: string;
      quantity?: number;
      grade?: string;
      wishlist?: boolean;
      edition?: string;
      variant?: string;
      purchasePrice?: number;
    },
  ) => void;
}) {
  const { cardName } = useLanguage();
  const swipeBack = useSwipeBack(onBack);
  const PAGE = 60;
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [pendingCard, setPendingCard] = useState<SearchResult | null>(null);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setHasMore(false);
    searchCards(query, PAGE, 0)
      .then((r) => {
        if (!alive) return;
        setResults(r);
        setHasMore(r.length >= PAGE);
        setLoading(false);
      })
      .catch(() => {
        if (!alive) return;
        setResults([]);
        setHasMore(false);
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [query]);

  async function loadMore() {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const r = await searchCards(query, PAGE, results.length);
      setResults((prev) => [...prev, ...r]);
      setHasMore(r.length >= PAGE);
    } catch {
      /* ignore */
    } finally {
      setLoadingMore(false);
    }
  }

  return (
    <div className="px-4 pt-5" {...swipeBack}>
      <BackButton onClick={onBack} label="Zurück" />
      <div className="mt-2 px-1">
        <h1 className="text-[20px] font-extrabold tracking-tight">Suchergebnisse</h1>
        <p className="mt-0.5 text-[11px] text-dim">
          {loading
            ? 'Suche läuft …'
            : results.length === 0
              ? `Keine Karten zu „${query}“ gefunden`
              : `${results.length}${hasMore ? '+' : ''} Karte${results.length === 1 && !hasMore ? '' : 'n'} für „${query}“`}
        </p>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-dim">Suche …</div>
      ) : results.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-edge py-10 text-center text-sm text-dim">
          Keine Treffer. Versuch es mit einem anderen Namen (Tippfehler werden toleriert).
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
          {results.map((r) => {
            const p = r.price_eur > 0 ? fmtEur(r.price_eur) : '—';
            const nm = cardName(r.name, r.name_en);
            return (
              <button
                key={r.id}
                onClick={() => setPendingCard(r)}
                className="text-left transition active:scale-[0.98]"
              >
                <div className="relative aspect-[63/88] w-full overflow-hidden rounded-2xl border border-edge bg-surface shadow-[0_8px_20px_-12px_rgba(0,0,0,0.9)] transition hover:border-primary/50">
                  {r.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={r.image_url}
                      alt={nm}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center p-1 text-center text-[10px] text-dim">
                      {nm}
                    </span>
                  )}
                  <span className="absolute inset-x-0 bottom-0 flex items-center gap-1 bg-gradient-to-t from-black/85 to-black/55 px-1.5 py-1 backdrop-blur-[2px]">
                    <span className="flex h-[15px] w-[15px] shrink-0 items-center justify-center rounded-full bg-white/25 text-[9px] leading-none">
                      {flagOf(r.lang)}
                    </span>
                    <span className="truncate text-[11px] font-extrabold leading-none text-white">
                      {p}
                    </span>
                  </span>
                  <span
                    role="button"
                    aria-label="Zur Wunschliste"
                    onClick={(ev) => {
                      ev.stopPropagation();
                      onToggleWishlist?.(r);
                    }}
                    className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-white shadow backdrop-blur-sm transition active:scale-90"
                  >
                    <Heart
                      size={13}
                      className={wishlistIds?.has(r.id) ? 'fill-red-500 text-red-500' : ''}
                    />
                  </span>
                </div>
                <div className="mt-1.5 truncate text-[11px] font-bold text-foreground">{nm}</div>
                <div className="truncate text-[10px] text-dim">
                  {r.set_name}
                  {r.number ? ` · #${r.number}` : ''}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {!loading && hasMore && (
        <div className="mt-4 flex justify-center">
          <button
            onClick={loadMore}
            disabled={loadingMore}
            className="rounded-full border border-primary/40 bg-primary/10 px-5 py-2.5 text-xs font-bold text-primary disabled:opacity-60"
          >
            {loadingMore ? 'Lade …' : 'Mehr anzeigen'}
          </button>
        </div>
      )}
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
    </div>
  );
}
