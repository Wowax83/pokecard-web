'use client';

import { useEffect, useState } from 'react';
import { SearchResult } from '@/types';
import { searchCards, fmtEur, imageUrl } from '@/lib/api';

export default function SearchBar({
  value,
  onChange,
  onAdd,
}: {
  value: string;
  onChange: (v: string) => void;
  onAdd: (r: SearchResult) => void;
}) {
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loaded, setLoaded] = useState(false);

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
    <div className="px-5 pt-4">
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Karte suchen…"
        className="w-full rounded-xl border border-[#232329] bg-[#1C1C1F] px-3.5 py-3 text-[15px] text-white outline-none placeholder:text-[#8E8E93]"
      />
      {results.length > 0 && (
        <div className="mt-2">
          {results.map((r) => {
            const p =
              r.price_eur > 0
                ? fmtEur(r.price_eur)
                : r.price_usd > 0
                  ? `$${r.price_usd.toFixed(2)}`
                  : '—';
            return (
              <button
                key={r.id}
                onClick={() => {
                  onAdd(r);
                  onChange('');
                  setResults([]);
                  setLoaded(false);
                }}
                className="mb-2 flex w-full items-center gap-3 rounded-2xl border border-[#232329] bg-[#141416] p-2.5 text-left"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageUrl(r.id)}
                  alt={r.name}
                  loading="lazy"
                  className="h-16 w-12 rounded-md bg-black object-contain"
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold">{r.name}</div>
                  <div className="text-xs text-[#8E8E93]">
                    {r.set_name}
                    {r.number ? ` · #${r.number}` : ''}
                  </div>
                </div>
                <div className="text-sm font-bold text-[#34C4A4]">{p}</div>
              </button>
            );
          })}
        </div>
      )}
      {loaded && results.length === 0 && (
        <div className="py-6 text-center text-sm text-[#8E8E93]">
          Keine Treffer.
        </div>
      )}
    </div>
  );
}
