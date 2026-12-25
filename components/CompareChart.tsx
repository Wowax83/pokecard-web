'use client';

import { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { fmtEur, getCardHistory, type HistoryPoint } from '@/lib/api';
import type { Card } from '@/types';
import { useLanguage } from '@/lib/i18n';

const COLORS = ['#7C5CFF', '#34D399', '#38BDF8'];

export default function CompareChart({ cards, onClose }: { cards: Card[]; onClose: () => void }) {
  const { cardName } = useLanguage();
  const [series, setSeries] = useState<{ card: Card; points: HistoryPoint[]; error?: boolean }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    Promise.all(
      cards.map(async (c) => {
        try {
          const pts = c.card_id ? await getCardHistory(c.card_id, 90, c.grade || undefined) : [];
          return { card: c, points: pts };
        } catch {
          return { card: c, points: [] as HistoryPoint[], error: true };
        }
      })
    ).then((res) => {
      if (alive) {
        setSeries(res);
        setLoading(false);
      }
    });
    return () => {
      alive = false;
    };
  }, [cards]);

  const chart = useMemo(() => {
    const dates = Array.from(
      new Set(series.flatMap((s) => s.points.map((p) => p.date)))
    ).sort();
    if (dates.length < 2) return null;
    const W = 320;
    const H = 150;
    const pad = 8;
    const lines = series.map((s, idx) => {
      const byDate = new Map(s.points.map((p) => [p.date, p.price_eur]));
      const vals: (number | null)[] = dates.map((d) => {
        const v = byDate.get(d);
        return v && v > 0 ? v : null;
      });
      const first = vals.find((v) => v && v > 0) || 0;
      if (!first) return { idx, path: '', change: 0, card: s.card, last: 0, ok: false };
      const norm = vals.map((v) => (v && v > 0 ? (v / first) * 100 : null));
      return { idx, vals: norm, change: 0, card: s.card, last: 0, ok: true, dates };
    });
    // gemeinsame Y-Skala (normiert: Start = 100)
    const allNorm = lines.flatMap((l) => (l.vals || []).filter((v): v is number => v != null));
    if (allNorm.length === 0) return null;
    const min = Math.min(...allNorm, 100) * 0.98;
    const max = Math.max(...allNorm, 100) * 1.02;
    const span = max - min || 1;
    const x = (i: number) => pad + (i / (dates.length - 1)) * (W - pad * 2);
    const y = (v: number) => pad + (1 - (v - min) / span) * (H - pad * 2);
    const prepared = lines.map((l) => {
      if (!l.ok) return { ...l, path: '', change: 0 };
      const pts = (l.vals as (number | null)[])
        .map((v, i) => (v == null ? null : `${x(i).toFixed(1)},${y(v).toFixed(1)}`))
        .filter(Boolean)
        .join(' L ');
      const valid = (l.vals as (number | null)[]).filter((v): v is number => v != null);
      const change = valid.length ? (valid[valid.length - 1] - 100) : 0;
      return { ...l, path: `M ${pts}`, change };
    });
    return {
      W,
      H,
      dates,
      lines: prepared,
      y100: y(100),
      min,
      max,
    };
  }, [series]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 md:items-center" onClick={onClose}>
      <div
        className="sheet-in max-h-[88vh] w-full max-w-md overscroll-y-contain overflow-y-auto rounded-t-3xl border-t border-primary/25 bg-gradient-to-b from-[#0a1526]/98 to-[#050a14]/98 px-5 pb-7 pt-3 shadow-[0_-18px_50px_-12px_rgba(46,230,214,0.25)] backdrop-blur-2xl md:max-h-[82vh] md:rounded-3xl md:border md:border-primary/25"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-surface-light" />
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-lg font-bold">Preisvergleich (90 Tage)</h2>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-light text-dim"
          >
            <X size={16} />
          </button>
        </div>
        {loading ? (
          <div className="py-10 text-center text-xs text-dim">Lade Verläufe…</div>
        ) : !chart ? (
          <div className="py-10 text-center text-xs text-dim">
            Keine ausreichende Preishistorie für diese Karten vorhanden.
          </div>
        ) : (
          <>
            <svg viewBox={`0 0 ${chart.W} ${chart.H}`} className="w-full">
              <line
                x1={8}
                x2={chart.W - 8}
                y1={chart.y100}
                y2={chart.y100}
                stroke="currentColor"
                className="text-edge"
                strokeDasharray="3 4"
                strokeWidth={1}
              />
              {chart.lines.map((l) =>
                l.ok && l.path ? (
                  <path
                    key={l.idx}
                    d={l.path}
                    fill="none"
                    stroke={COLORS[l.idx % COLORS.length]}
                    strokeWidth={2}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                ) : null
              )}
            </svg>
            <div className="mt-1 flex justify-between text-[10px] text-dim">
              <span>{chart.dates[0]}</span>
              <span>{chart.dates[chart.dates.length - 1]}</span>
            </div>
            <div className="mt-3 space-y-2">
              {chart.lines.map((l) => (
                <div key={l.idx} className="flex items-center gap-2 text-xs">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ background: COLORS[l.idx % COLORS.length] }}
                  />
                  <span className="min-w-0 flex-1 truncate font-semibold">
                    {cardName(l.card.name, l.card.name_en)}
                    {l.card.grade ? ` · ${l.card.grade}` : ''}
                  </span>
                  {l.ok ? (
                    <span
                      className={`shrink-0 font-bold tabular-nums ${
                        l.change >= 0 ? 'text-gain' : 'text-loss'
                      }`}
                    >
                      {l.change >= 0 ? '+' : ''}
                      {l.change.toFixed(1).replace('.', ',')} %
                    </span>
                  ) : (
                    <span className="shrink-0 text-dim">keine Daten</span>
                  )}
                  <span className="shrink-0 tabular-nums text-dim">
                    {fmtEur((l.card as Card & { price_eur?: number }).price_eur || 0)}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-2 text-[10px] text-dim">
              Alle Linien auf 100 zum ältesten Punkt normiert – zeigt die prozentuale Entwicklung.
            </div>
          </>
        )}
      </div>
    </div>
  );
}
