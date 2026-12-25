'use client';

import { useMemo } from 'react';
import { ArrowLeft, Printer } from 'lucide-react';
import { Card } from '@/types';
import { effectiveValue, fmtEur } from '@/lib/api';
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

export default function InventoryReport({ cards, onBack }: { cards: Card[]; onBack: () => void }) {
  const { cardName } = useLanguage();
  const swipeBack = useSwipeBack(onBack);
  useScrollLock();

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

  const gain = data.total - data.cost;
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

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-200 p-3">
              <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Gesamtwert</div>
              <div className="mt-1 text-xl font-extrabold tabular-nums">{fmtEur(data.total)}</div>
            </div>
            <div className="rounded-xl border border-slate-200 p-3">
              <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Kaufpreise erfasst</div>
              <div className="mt-1 text-xl font-extrabold tabular-nums">{fmtEur(data.cost)}</div>
            </div>
            <div className="rounded-xl border border-slate-200 p-3">
              <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Gewinn / Verlust</div>
              <div className={`mt-1 text-xl font-extrabold tabular-nums ${gain >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                {gain >= 0 ? '+' : '−'}{fmtEur(Math.abs(gain))}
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
              ? `${data.missingCostCount} Positionen ohne erfassten Kaufpreis sind nicht in Kaufpreis/Gewinn enthalten. `
              : ''}
            Werte auf Basis des aktuellen PokéScan-Marktpreises (inkl. Graded-Referenz bzw. NM-Fallback). Ohne Gewähr.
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
