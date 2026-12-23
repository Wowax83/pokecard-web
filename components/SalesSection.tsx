'use client';

import { useEffect, useState } from 'react';
import { Trash2, TrendingUp } from 'lucide-react';
import { Sale, SalesStats, deleteSale, fmtEur, getSales } from '@/lib/api';

export default function SalesSection() {
  const [sales, setSales] = useState<Sale[]>([]);
  const [stats, setStats] = useState<SalesStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirmId, setConfirmId] = useState<number | null>(null);

  async function load() {
    try {
      const d = await getSales();
      setSales(d.sales);
      setStats(d.stats);
    } catch {
      setSales([]);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, []);

  async function remove(id: number) {
    try {
      await deleteSale(id);
      setConfirmId(null);
      load();
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="mt-6">
      <div className="mb-2 flex items-center gap-2 px-1 text-sm font-bold text-foreground">
        <TrendingUp size={15} className="text-primary" />
        Verkäufe &amp; realisierter Gewinn
      </div>
      <div className="rounded-2xl bg-surface p-4">
        {loading ? (
          <div className="text-xs text-dim">Lade Verkäufe…</div>
        ) : !stats || stats.count === 0 ? (
          <div className="text-xs text-dim">
            Noch keine Verkäufe erfasst. Öffne eine Karte in der Sammlung und tippe auf „Verkauf erfassen“.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl bg-surface-light/60 p-2.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-dim">Erlös</div>
                <div className="mt-0.5 text-[15px] font-extrabold tabular-nums">{fmtEur(stats.revenue)}</div>
              </div>
              <div className="rounded-xl bg-surface-light/60 p-2.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-dim">Einsatz</div>
                <div className="mt-0.5 text-[15px] font-extrabold tabular-nums">{fmtEur(stats.cost)}</div>
              </div>
              <div className="rounded-xl bg-surface-light/60 p-2.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-dim">Gewinn</div>
                <div
                  className={`mt-0.5 text-[15px] font-extrabold tabular-nums ${
                    stats.profit >= 0 ? 'text-gain' : 'text-loss'
                  }`}
                >
                  {stats.profit >= 0 ? '+' : ''}
                  {fmtEur(stats.profit)}
                </div>
              </div>
            </div>
            <div className="mt-3 divide-y divide-edge">
              {sales.map((s) => {
                const total = s.sale_price * (s.quantity || 1) - (s.fees || 0);
                const profit = total - s.purchase_price * (s.quantity || 1);
                return (
                  <div key={s.id} className="flex items-center gap-2 py-2.5">
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold">
                        {s.quantity > 1 ? `${s.quantity}× ` : ''}
                        {s.name}
                        {s.grade ? ` · ${s.grade}` : ''}
                      </div>
                      <div className="truncate text-[11px] text-dim">
                        {s.sold_at} · {s.set_name}
                        {s.note ? ` · ${s.note}` : ''}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-bold tabular-nums">{fmtEur(total)}</div>
                      <div
                        className={`text-[10px] font-bold tabular-nums ${
                          profit >= 0 ? 'text-gain' : 'text-loss'
                        }`}
                      >
                        {profit >= 0 ? '+' : ''}
                        {fmtEur(profit)}
                      </div>
                    </div>
                    {confirmId === s.id ? (
                      <div className="flex gap-1">
                        <button
                          onClick={() => remove(s.id)}
                          className="rounded-lg bg-loss/15 px-2 py-1 text-[10px] font-bold text-loss"
                        >
                          Ja
                        </button>
                        <button
                          onClick={() => setConfirmId(null)}
                          className="rounded-lg bg-surface-light px-2 py-1 text-[10px] font-bold text-dim"
                        >
                          Nein
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setConfirmId(s.id)}
                        aria-label="Verkauf löschen"
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-light text-dim"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
