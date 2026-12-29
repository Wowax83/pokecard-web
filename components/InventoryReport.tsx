'use client';

import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Printer } from 'lucide-react';
import { Card } from '@/types';
import { effectiveValue, fmtEur, getSales, deleteSale as deletePokemonSale, type Sale, type SalesStats } from '@/lib/api';
import { getSales as getOpSales, deleteSale as deleteOpSale } from '@/lib/opApi';
import { getSales as getMtgSales, deleteSale as deleteMtgSale } from '@/lib/mtgApi';
import { useLanguage } from '@/lib/i18n';
import { useScrollLock } from '@/lib/useScrollLock';
import useSwipeBack from '@/lib/useSwipeBack';
import PokeLogo from '@/components/PokeLogo';

function langLabel(l?: string): string {
  const k = (l || 'DE').toUpperCase();
  if (k === 'DE') return '🇩🇪 DE';
  if (k === 'EN') return '🇬🇧 EN';
  if (k === 'JA' || k === 'JP') return '🇯🇵 JP';
  if (k === 'KO' || k === 'KR') return '🇰🇷 KR';
  if (k === 'ZH-CN' || k === 'CN') return '🇨🇳 CN';
  if (k === 'ZH-TW' || k === 'TW') return '🇹🇼 TW';
  return k;
}

export default function InventoryReport({ cards, onBack, tcg = 'pokemon' }: { cards: Card[]; onBack: () => void; tcg?: 'pokemon' | 'op' | 'mtg' }) {
  const { cardName } = useLanguage();
  const swipeBack = useSwipeBack(onBack);
  useScrollLock();
  const [sales, setSales] = useState<Sale[]>([]);
  const [salesStats, setSalesStats] = useState<SalesStats | null>(null);
  const [salesYear, setSalesYear] = useState<string>('all');
  const loadSales = () => {
    const p = tcg === 'op' ? getOpSales() : tcg === 'mtg' ? getMtgSales() : getSales();
    p.then((d) => { setSales(d.sales || []); setSalesStats(d.stats || null); }).catch(() => {});
  };
  useEffect(() => { loadSales(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [tcg]);

  const data = useMemo(() => {
    const owned = cards.filter((c) => !c.wishlist);
    const rows = owned
      .map((c) => {
        const unit = effectiveValue(c);
        const qty = Math.max(1, c.quantity || 1);
        const costUnit = c.purchase_price || 0;
        return { c, qty, unit, total: unit * qty, costUnit, costTotal: costUnit * qty };
      })
      .sort((a, b) => b.total - a.total);
    const graded = rows.filter((r) => !!r.c.grade);
    const raw = rows.filter((r) => !r.c.grade);
    const sum = (arr: typeof rows, key: 'total' | 'costTotal') => arr.reduce((s, r) => s + r[key], 0);
    return {
      rows,
      graded,
      raw,
      total: sum(rows, 'total'),
      cost: sum(rows, 'costTotal'),
      gradedTotal: sum(graded, 'total'),
      rawTotal: sum(raw, 'total'),
      units: rows.reduce((s, r) => s + r.qty, 0),
      missingCostCount: rows.filter((r) => r.costUnit <= 0).length,
    };
  }, [cards]);

  const withCost = data.rows.filter((r) => r.costUnit > 0);
  const knownCost = withCost.reduce((s, r) => s + r.costTotal, 0);
  const knownGain = withCost.reduce((s, r) => s + (r.total - r.costTotal), 0);
  const gain = knownGain;
  const roiPct = knownCost > 0 ? (knownGain / knownCost) * 100 : 0;
  const valueWithoutCost = data.rows.filter((r) => r.costUnit <= 0).reduce((s, r) => s + r.total, 0);
  const movers = withCost
    .map((r) => ({ ...r, gain: r.total - r.costTotal, pct: r.costTotal > 0 ? ((r.total - r.costTotal) / r.costTotal) * 100 : 0 }))
    .filter((r) => r.total > 0 || r.costTotal > 0);
  const topGainers = movers.filter((r) => r.gain > 0.005).sort((a, b) => b.gain - a.gain).slice(0, 5);
  const topLosers = movers.filter((r) => r.gain < -0.005).sort((a, b) => a.gain - b.gain).slice(0, 5);
  const groupBy = (keyFn: (r: typeof data.rows[number]) => string) => {
    const m = new Map<string, { key: string; value: number; cost: number; gain: number; count: number }>();
    for (const r of data.rows) {
      const k = keyFn(r) || '—';
      const e = m.get(k) || { key: k, value: 0, cost: 0, gain: 0, count: 0 };
      e.value += r.total; e.count += r.qty;
      if (r.costUnit > 0) { e.cost += r.costTotal; e.gain += r.total - r.costTotal; }
      m.set(k, e);
    }
    return Array.from(m.values()).sort((a, b) => b.value - a.value);
  };
  const bySet = groupBy((r) => r.c.set_name || 'Ohne Set').slice(0, 8);
  const byLang = groupBy((r) => langLabel(r.c.language));
  const byCond = groupBy((r) => r.c.condition || 'NM');
  const dupMap = new Map<string, { key: string; name: string; set_name: string; copies: number; entries: { lang: string; cond: string; qty: number; price: number }[] }>();
  for (const r of data.rows) {
    const key = String(r.c.card_id || r.c.id);
    const g = dupMap.get(key) || { key, name: r.c.name, set_name: r.c.set_name || '', copies: 0, entries: [] };
    g.copies += r.qty;
    g.entries.push({ lang: langLabel(r.c.language), cond: r.c.condition || 'NM', qty: r.qty, price: r.unit });
    dupMap.set(key, g);
  }
  const duplicates = Array.from(dupMap.values()).filter((g) => g.copies > 1 || g.entries.length > 1).sort((a, b) => b.copies - a.copies);
  const multiVariant = duplicates.filter((g) => g.entries.length > 1);
  const noPriceCount = data.rows.filter((r) => r.unit <= 0).length;
  const noImageCount = data.rows.filter((r) => !r.c.image_url).length;
  const saleYears = Array.from(new Set(sales.map((x) => String(x.sold_at || x.created_at || '').slice(0, 4)).filter((y) => /^\d{4}$/.test(y)))).sort().reverse();
  const filteredSales = salesYear === 'all' ? sales : sales.filter((x) => String(x.sold_at || x.created_at || '').slice(0, 4) === salesYear);
  const saleTotals = filteredSales.reduce((acc, x) => {
    const q = x.quantity || 1; const fees = (x as Sale & { fees?: number }).fees || 0;
    const rev = (x.sale_price || 0) * q - fees; const cost = (x.purchase_price || 0) * q;
    acc.count += 1; acc.units += q; acc.revenue += rev; acc.fees += fees; acc.cost += cost; acc.profit += rev - cost;
    return acc;
  }, { count: 0, units: 0, revenue: 0, fees: 0, cost: 0, profit: 0 });
  const salePlatforms = (() => {
    const m = new Map<string, { platform: string; count: number; revenue: number; fees: number; profit: number }>();
    for (const x of filteredSales) {
      const pf = ((x as Sale & { platform?: string }).platform || '').trim() || 'Ohne Angabe';
      const q = x.quantity || 1; const fees = (x as Sale & { fees?: number }).fees || 0;
      const rev = (x.sale_price || 0) * q - fees; const profit = rev - (x.purchase_price || 0) * q;
      const e = m.get(pf) || { platform: pf, count: 0, revenue: 0, fees: 0, profit: 0 };
      e.count += 1; e.revenue += rev; e.fees += fees; e.profit += profit; m.set(pf, e);
    }
    return Array.from(m.values()).sort((a, b) => b.revenue - a.revenue);
  })();
  function exportSalesCsv() {
    const head = ['Datum', 'Karte', 'Set', 'Nummer', 'Plattform', 'Menge', 'Verkaufspreis', 'Gebuehren', 'Einkaufspreis', 'Erloes', 'Gewinn', 'Notiz'];
    const rows = filteredSales.map((x) => {
      const q = x.quantity || 1; const fees = (x as Sale & { fees?: number }).fees || 0;
      const rev = (x.sale_price || 0) * q - fees; const profit = rev - (x.purchase_price || 0) * q;
      return [x.sold_at || '', x.name || '', x.set_name || '', x.number || '', (x as Sale & { platform?: string }).platform || '',
        String(q), String(x.sale_price || 0), String(fees), String(x.purchase_price || 0), rev.toFixed(2), profit.toFixed(2), x.note || ''];
    });
    const esc = (v: string) => `"${String(v).replace(/"/g, '""')}"`;
    const csv = '\ufeff' + [head, ...rows].map((r) => r.map(esc).join(';')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `verkaeufe-${salesYear === 'all' ? 'alle' : salesYear}.csv`; a.click();
    URL.revokeObjectURL(url);
  }
  const today = new Date().toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });

  const table = (rows: typeof data.rows, showGrade: boolean) => (
    <table className="mt-2 w-full border-collapse text-left text-[10px] leading-snug">
      <thead>
        <tr className="border-b border-slate-300 text-[9px] uppercase tracking-wide text-slate-500">
          <th className="w-10 py-1.5 pr-2">Bild</th>
          <th className="py-1.5 pr-2">Karte</th>
          <th className="py-1.5 pr-2">Sprache / Zustand</th>
          {showGrade && <th className="py-1.5 pr-2">Grading</th>}
          <th className="py-1.5 pr-2 text-right">Menge</th>
          <th className="py-1.5 pr-2 text-right">Kaufpreis</th>
          <th className="py-1.5 pr-2 text-right">Wert</th>
          <th className="py-1.5 text-right">Gesamt</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => {
          const c = r.c;
          return (
            <tr key={c.id} className="border-b border-slate-200 break-inside-avoid">
              <td className="py-1.5 pr-2 align-top">
                {c.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={c.image_url} alt={c.name} className="h-12 w-9 rounded object-cover" />
                ) : (
                  <span className="block h-12 w-9 rounded bg-slate-100" />
                )}
              </td>
              <td className="py-1.5 pr-2 align-top">
                <div className="font-bold text-slate-900">{cardName(c.name, c.name_en)}</div>
                <div className="text-slate-500">
                  {c.set_name}
                  {c.number ? ` · ${c.number}` : ''}
                  {c.variant ? ` · ${c.variant}` : ''}
                  {c.edition ? ` · ${c.edition}` : ''}
                  {c.sealed ? ' · versiegelt' : ''}
                </div>
              </td>
              <td className="py-1.5 pr-2 align-top text-slate-600">{langLabel(c.language)} · {c.condition || 'NM'}</td>
              {showGrade && <td className="py-1.5 pr-2 align-top font-semibold text-slate-700">{c.grade || '—'}</td>}
              <td className="py-1.5 pr-2 align-top text-right tabular-nums">{r.qty}</td>
              <td className="py-1.5 pr-2 align-top text-right tabular-nums">
                {r.costUnit > 0 ? fmtEur(r.costUnit) : '—'}
              </td>
              <td className="py-1.5 pr-2 align-top text-right tabular-nums">
                {r.unit > 0 ? fmtEur(r.unit) : '—'}
              </td>
              <td className="py-1.5 align-top text-right font-bold tabular-nums">
                {r.total > 0 ? fmtEur(r.total) : '—'}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );

  return (
    <div
      className="fixed inset-0 z-[70] overflow-y-auto overscroll-y-contain bg-slate-100 text-slate-900 print:static print:overflow-visible print:bg-white"
      {...swipeBack}
    >
      <div className="mx-auto max-w-4xl px-4 pb-16 pt-4 print:max-w-none print:px-0 print:pt-0">
        <div className="mb-4 flex items-center justify-between gap-3 print:hidden">
          <button
            onClick={onBack}
            aria-label="Zurück"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-700"
          >
            <ArrowLeft size={17} />
          </button>
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 rounded-full bg-slate-900 px-4 py-2 text-xs font-bold text-white"
          >
            <Printer size={14} /> Drucken / PDF
          </button>
        </div>

        <div className="rounded-2xl bg-white p-5 shadow-sm print:rounded-none print:p-0 print:shadow-none">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <PokeLogo size={40} />
              <div>
                <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">PokéScan</div>
                <h1 className="text-2xl font-extrabold tracking-tight">Inventar- &amp; Versicherungsreport</h1>
                <div className="mt-0.5 text-xs text-slate-500">
                  Stand {today} · {data.rows.length} Positionen · {data.units} Karten
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div className="rounded-xl border border-slate-200 p-3">
              <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Gesamtwert</div>
              <div className="mt-1 text-xl font-extrabold tabular-nums">{fmtEur(data.total)}</div>
            </div>
            <div className="rounded-xl border border-slate-200 p-3">
              <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Kaufpreise erfasst</div>
              <div className="mt-1 text-xl font-extrabold tabular-nums">{fmtEur(knownCost)}</div>
            </div>
            <div className="rounded-xl border border-slate-200 p-3">
              <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Gewinn / Verlust</div>
              <div className={`mt-1 text-xl font-extrabold tabular-nums ${gain >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                {gain >= 0 ? '+' : '−'}{fmtEur(Math.abs(gain))}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 p-3">
              <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">ROI</div>
              <div className={`mt-1 text-xl font-extrabold tabular-nums ${roiPct >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                {roiPct >= 0 ? '+' : '−'}{Math.abs(roiPct).toFixed(1).replace('.', ',')} %
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 p-3">
              <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Graded / Roh</div>
              <div className="mt-1 text-[13px] font-extrabold tabular-nums">
                {fmtEur(data.gradedTotal)} / {fmtEur(data.rawTotal)}
              </div>
            </div>
          </div>

          <div className="mt-2 text-[10px] text-slate-500">
            {data.missingCostCount > 0
              ? `${data.missingCostCount} Positionen (${fmtEur(valueWithoutCost)}) ohne erfassten Kaufpreis sind nicht in Kaufpreis/Gewinn/ROI enthalten. `
              : ''}
            Werte auf Basis des aktuellen PokéScan-Marktpreises (inkl. Graded-Referenz bzw. NM-Fallback). Ohne Gewähr.
          </div>

          {(topGainers.length > 0 || topLosers.length > 0) && (
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {topGainers.length > 0 && (
                <div>
                  <h2 className="text-sm font-extrabold">Top-Gewinner (Kaufpreis erfasst)</h2>
                  <div className="mt-2 space-y-1">
                    {topGainers.map((r) => (
                      <div key={r.c.id} className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[10px]">
                        <div className="min-w-0">
                          <div className="truncate font-bold text-slate-800">{r.c.name}</div>
                          <div className="text-slate-500">{r.c.set_name} · {langLabel(r.c.language)} · {r.c.condition || 'NM'} · {r.qty}×</div>
                        </div>
                        <div className="shrink-0 text-right">
                          <div className="font-extrabold text-emerald-600">+{fmtEur(r.gain)}</div>
                          <div className="text-slate-500">+{r.pct.toFixed(1).replace('.', ',')} %</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {topLosers.length > 0 && (
                <div>
                  <h2 className="text-sm font-extrabold">Top-Verlierer (Kaufpreis erfasst)</h2>
                  <div className="mt-2 space-y-1">
                    {topLosers.map((r) => (
                      <div key={r.c.id} className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[10px]">
                        <div className="min-w-0">
                          <div className="truncate font-bold text-slate-800">{r.c.name}</div>
                          <div className="text-slate-500">{r.c.set_name} · {langLabel(r.c.language)} · {r.c.condition || 'NM'} · {r.qty}×</div>
                        </div>
                        <div className="shrink-0 text-right">
                          <div className="font-extrabold text-rose-600">−{fmtEur(Math.abs(r.gain))}</div>
                          <div className="text-slate-500">{r.pct.toFixed(1).replace('.', ',')} %</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {[{ title: 'Nach Set (Top 8)', rows: bySet, showKey: true }, { title: 'Nach Sprache', rows: byLang, showKey: false }, { title: 'Nach Zustand', rows: byCond, showKey: false }].map((grp) => (
              <div key={grp.title}>
                <h2 className="text-sm font-extrabold">{grp.title}</h2>
                <div className="mt-2 space-y-1">
                  {grp.rows.map((g) => (
                    <div key={g.key} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[10px]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-bold text-slate-800">{g.key}</span>
                        <span className="shrink-0 tabular-nums text-slate-600">{fmtEur(g.value)}</span>
                      </div>
                      {g.cost > 0 && (
                        <div className={`text-[9px] tabular-nums ${g.gain >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {g.gain >= 0 ? '+' : '−'}{fmtEur(Math.abs(g.gain))} · {((g.gain / g.cost) * 100).toFixed(1).replace('.', ',')} %
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6">
            <h2 className="text-sm font-extrabold">Realisierte Verkäufe</h2>
            {salesStats && salesStats.count > 0 ? (
              <>
                <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] font-bold">
                  <span className="rounded-full border border-slate-200 px-2.5 py-1 text-slate-700">{salesStats.count} Verkäufe · {salesStats.units} Karten</span>
                  <span className="rounded-full border border-slate-200 px-2.5 py-1 text-slate-700">Erlös {fmtEur(salesStats.revenue)}</span>
                  <span className="rounded-full border border-slate-200 px-2.5 py-1 text-slate-700">Einsatz {fmtEur(salesStats.cost)}</span>
                  <span className={`rounded-full border px-2.5 py-1 ${salesStats.profit >= 0 ? 'border-emerald-300 bg-emerald-50 text-emerald-700' : 'border-rose-300 bg-rose-50 text-rose-700'}`}>
                    {salesStats.profit >= 0 ? '+' : '−'}{fmtEur(Math.abs(salesStats.profit))} realisiert
                  </span>
                </div>
                {salesStats.monthly && salesStats.monthly.length > 0 && (
                  <div className="mt-3 rounded-xl border border-slate-200 p-3">
                    <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Erlös &amp; Gewinn pro Monat</div>
                    <div className="mt-2 space-y-1.5">
                      {salesStats.monthly.map((m) => (
                        <div key={m.month} className="flex items-center gap-2 text-[10px]">
                          <span className="w-16 shrink-0 font-bold text-slate-600">{m.month}</span>
                          <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-100">
                            <div className="h-full rounded-full bg-emerald-500" style={{ width: `${Math.min(100, (m.revenue / Math.max(1, Math.max(...salesStats.monthly!.map((x) => x.revenue)))) * 100)}%` }} />
                          </div>
                          <span className="w-20 shrink-0 text-right tabular-nums text-slate-700">{fmtEur(m.revenue)}</span>
                          <span className={`w-16 shrink-0 text-right tabular-nums font-bold ${m.profit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>{m.profit >= 0 ? '+' : '−'}{fmtEur(Math.abs(m.profit))}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {salesStats.platforms && salesStats.platforms.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5 text-[10px]">
                    {salesStats.platforms.map((p) => (
                      <span key={p.platform} className="rounded-full border border-slate-200 px-2.5 py-1 text-slate-600">
                        {p.platform}: {fmtEur(p.revenue)} · {p.count}×
                      </span>
                    ))}
                  </div>
                )}
                <div className="mt-2 space-y-1">
                  {sales.slice(0, 20).map((sale) => (
                    <div key={sale.id} className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[10px]">
                      <div className="min-w-0">
                        <div className="truncate font-bold text-slate-800">{sale.name}</div>
                        <div className="truncate text-slate-500">{sale.set_name} · {sale.quantity}× · {sale.sold_at || '—'}{(sale as Sale & { platform?: string }).platform ? ` · ${(sale as Sale & { platform?: string }).platform}` : ''}{sale.note ? ` · ${sale.note}` : ''}</div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="font-extrabold tabular-nums text-slate-800">{fmtEur(sale.sale_price * sale.quantity)}</span>
                        <button
                          onClick={async () => {
                            const fn = tcg === 'op' ? deleteOpSale : tcg === 'mtg' ? deleteMtgSale : deletePokemonSale;
                            try { await fn(sale.id, true); loadSales(); } catch { /* ignore */ }
                          }}
                          className="rounded-md border border-slate-200 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700 print:hidden"
                        >
                          Rückgängig
                        </button>
                        <button
                          onClick={async () => {
                            const fn = tcg === 'op' ? deleteOpSale : tcg === 'mtg' ? deleteMtgSale : deletePokemonSale;
                            try { await fn(sale.id, false); loadSales(); } catch { /* ignore */ }
                          }}
                          className="rounded-md border border-slate-200 px-1.5 py-0.5 text-[9px] font-bold text-slate-500 print:hidden"
                        >
                          Löschen
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="mt-2 text-xs text-slate-500">Noch keine Verkäufe erfasst.</div>
            )}
          </div>

          <div className="mt-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold">Jahres-/Steuerauswertung</h2>
              <div className="flex flex-wrap items-center gap-1 print:hidden">
                {['all', ...saleYears].map((y) => (
                  <button key={y} onClick={() => setSalesYear(y)} className={`rounded-full border px-2.5 py-1 text-[10px] font-bold ${salesYear === y ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 text-slate-600'}`}>
                    {y === 'all' ? 'Alle Jahre' : y}
                  </button>
                ))}
                <button onClick={exportSalesCsv} disabled={filteredSales.length === 0} className="rounded-full border border-slate-300 px-2.5 py-1 text-[10px] font-bold text-slate-700 disabled:opacity-40">
                  Verkäufe CSV
                </button>
                <button onClick={() => window.print()} disabled={filteredSales.length === 0} className="rounded-full border border-slate-300 px-2.5 py-1 text-[10px] font-bold text-slate-700 disabled:opacity-40">
                  Drucken / PDF
                </button>
              </div>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5">
              {[
                ['Verkäufe', `${saleTotals.count} · ${saleTotals.units} Karten`, 'text-slate-800'],
                ['Erlös', fmtEur(saleTotals.revenue), 'text-slate-800'],
                ['Gebühren', fmtEur(saleTotals.fees), 'text-slate-600'],
                ['Einsatz', fmtEur(saleTotals.cost), 'text-slate-600'],
                ['Gewinn', `${saleTotals.profit >= 0 ? '+' : '−'}${fmtEur(Math.abs(saleTotals.profit))}`, saleTotals.profit >= 0 ? 'text-emerald-600' : 'text-rose-600'],
              ].map(([label, val, cls]) => (
                <div key={label} className="rounded-xl border border-slate-200 p-2.5">
                  <div className="text-[9px] font-bold uppercase tracking-wide text-slate-500">{label}</div>
                  <div className={`mt-1 text-[13px] font-extrabold tabular-nums ${cls}`}>{val}</div>
                </div>
              ))}
            </div>
            {salePlatforms.length > 0 ? (
              <table className="mt-3 w-full border-collapse text-left text-[10px]">
                <thead>
                  <tr className="border-b border-slate-300 text-[9px] uppercase tracking-wide text-slate-500">
                    <th className="py-1.5 pr-2">Plattform</th><th className="py-1.5 pr-2 text-right">Verkäufe</th>
                    <th className="py-1.5 pr-2 text-right">Erlös</th><th className="py-1.5 pr-2 text-right">Gebühren</th><th className="py-1.5 text-right">Gewinn</th>
                  </tr>
                </thead>
                <tbody>
                  {salePlatforms.map((p) => (
                    <tr key={p.platform} className="border-b border-slate-200">
                      <td className="py-1.5 pr-2 font-bold text-slate-800">{p.platform}</td>
                      <td className="py-1.5 pr-2 text-right tabular-nums">{p.count}</td>
                      <td className="py-1.5 pr-2 text-right tabular-nums">{fmtEur(p.revenue)}</td>
                      <td className="py-1.5 pr-2 text-right tabular-nums">{fmtEur(p.fees)}</td>
                      <td className={`py-1.5 text-right font-bold tabular-nums ${p.profit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>{p.profit >= 0 ? '+' : '−'}{fmtEur(Math.abs(p.profit))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="mt-2 text-xs text-slate-500">Keine Verkäufe im gewählten Zeitraum.</div>
            )}
          </div>

          <div className="mt-6">
            <h2 className="text-sm font-extrabold">Dubletten &amp; Datenqualität</h2>
            <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] font-bold">
              <span className="rounded-full border border-slate-200 px-2.5 py-1 text-slate-700">Dubletten: {duplicates.length} Karten</span>
              <span className="rounded-full border border-slate-200 px-2.5 py-1 text-slate-700">Mehrere Zustände/Sprachen: {multiVariant.length}</span>
              <span className={`rounded-full border px-2.5 py-1 ${noPriceCount > 0 ? 'border-amber-300 bg-amber-50 text-amber-800' : 'border-slate-200 text-slate-700'}`}>Ohne Preis: {noPriceCount}</span>
              <span className={`rounded-full border px-2.5 py-1 ${noImageCount > 0 ? 'border-amber-300 bg-amber-50 text-amber-800' : 'border-slate-200 text-slate-700'}`}>Ohne Bild: {noImageCount}</span>
            </div>
            {duplicates.length > 0 ? (
              <div className="mt-2 space-y-1">
                {duplicates.slice(0, 20).map((g) => (
                  <div key={g.key} className="flex items-start justify-between gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[10px]">
                    <div className="min-w-0">
                      <div className="truncate font-bold text-slate-800">{g.name}</div>
                      <div className="truncate text-slate-500">{g.set_name}</div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="font-extrabold tabular-nums text-slate-800">{g.copies}×</div>
                      <div className="text-[9px] text-slate-500">
                        {g.entries.map((e) => `${e.qty}× ${e.lang} ${e.cond}`).join(' · ')}
                      </div>
                    </div>
                  </div>
                ))}
                {duplicates.length > 20 && <div className="text-[9px] text-slate-400">… und {duplicates.length - 20} weitere Dubletten</div>}
              </div>
            ) : (
              <div className="mt-2 text-xs text-slate-500">Keine Dubletten in der Sammlung.</div>
            )}
          </div>

          {data.graded.length > 0 && (
            <div className="mt-6">
              <h2 className="text-sm font-extrabold">Gegradete Karten ({data.graded.length})</h2>
              {table(data.graded, true)}
            </div>
          )}

          <div className="mt-6">
            <h2 className="text-sm font-extrabold">Rohkarten ({data.raw.length})</h2>
            {data.raw.length > 0 ? table(data.raw, false) : <div className="mt-2 text-xs text-slate-500">Keine Rohkarten vorhanden.</div>}
          </div>

          <div className="mt-8 border-t border-slate-200 pt-3 text-center text-[9px] text-slate-400">
            Erstellt mit PokéScan · {today} · Alle Angaben ohne Gewähr
          </div>
        </div>
      </div>
    </div>
  );
}
