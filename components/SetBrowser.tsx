'use client';

import { useEffect, useMemo, useState } from 'react';
import { CardSet } from '@/types';
import { getSets, setImageUrl } from '@/lib/api';

export default function SetBrowser() {
  const [sets, setSets] = useState<CardSet[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);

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
          filtered.map((s) => (
            <div
              key={s.set_id}
              className="mb-2 flex items-center gap-3 rounded-xl border border-[#232329] bg-[#141416] px-3 py-2.5"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={setImageUrl(s.set_id)}
                alt={s.name}
                loading="lazy"
                className="h-8 w-8 shrink-0 object-contain"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px] font-semibold">{s.name}</div>
                <div className="text-[11px] text-[#8E8E93]">
                  {s.set_code || '—'} · {s.card_count} Karten
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
