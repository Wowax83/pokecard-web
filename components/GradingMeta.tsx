'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { getGradedMeta, fmtEur, type GradedMeta } from '@/lib/api';

export default function GradingMeta({
  cardId,
  grade,
  rawValue,
}: {
  cardId: string;
  grade?: string;
  rawValue?: number;
}) {
  const [meta, setMeta] = useState<GradedMeta | null>(null);
  const [fee, setFee] = useState('25');
  const [popPage, setPopPage] = useState(false);

  useEffect(() => {
    let alive = true;
    setMeta(null);
    getGradedMeta(cardId, grade || 'PSA 10')
      .then((m) => {
        if (alive) setMeta(m);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [cardId, grade]);

  if (!meta || !meta.ok) return null;
  const feeNum = parseFloat(fee.replace(',', '.')) || 0;
  const raw = rawValue || 0;
  const pop10 = meta.pop ? (meta.pop['10'] ?? meta.pop_psa10) : meta.pop_psa10;
  const pop9 = meta.pop?.['9'];
  const popGrade = meta.pop_grade;

  const calcRow = (label: string, est?: number | null) => {
    if (!est || est <= 0) return null;
    const net = est - raw - feeNum;
    const pct = raw > 0 ? (net / raw) * 100 : 0;
    const up = net >= 0;
    return (
      <div className="flex items-center justify-between py-1.5">
        <span className="text-xs text-dim">{label}</span>
        <span className="text-right">
          <span className="block text-sm font-bold tabular-nums">{fmtEur(est)}</span>
          <span className={`text-[11px] font-bold tabular-nums ${up ? 'text-gain' : 'text-loss'}`}>
            {up ? '+' : ''}
            {fmtEur(net)} ({up ? '+' : ''}
            {pct.toFixed(0)} %) nach Gebühren
          </span>
        </span>
      </div>
    );
  };

  return (
    <div className="mt-4 panel p-3.5">
      <div className="text-sm font-semibold text-foreground">Grading-Kalkulator &amp; Marktdaten</div>
      {((meta.psa10_eur || 0) > 0 || (meta.psa9_eur || 0) > 0) && (
        <div className="mt-2 space-y-1.5">
          {!grade && raw > 0 && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-dim">Grading-Gebühr (€)</span>
              <input
                value={fee}
                onChange={(e) => setFee(e.target.value)}
                inputMode="decimal"
                className="w-24 rounded-lg border border-edge bg-background px-2 py-1 text-right text-sm outline-none focus:border-primary"
              />
            </div>
          )}
          <div className="divide-y divide-edge/70">
            {calcRow(
              grade && grade.startsWith('PSA 10') ? 'PSA 10 (dein Grade)' : 'PSA 10',
              meta.psa10_eur,
            )}
            {calcRow(grade && grade.startsWith('PSA 9') ? 'PSA 9 (dein Grade)' : 'PSA 9', meta.psa9_eur)}
          </div>
        </div>
      )}
      {!grade && raw > 0 && meta.companies_eur && Object.keys(meta.companies_eur).length > 1 && (
        <div className="mt-2 border-t border-edge/70 pt-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-dim">
            Vergleich Firmen (Note 10, geschätzte Gebühr)
          </div>
          <div className="mt-1 space-y-1">
            {(() => {
              const FEES: Record<string, number> = { PSA: 25, CGC: 15, BGS: 25, SGC: 15 };
              const rows = Object.entries(meta.companies_eur)
                .filter(([, v]) => (v || 0) > 0)
                .map(([k, v]) => {
                  const fee = FEES[k] ?? 25;
                  const net = (v || 0) - raw - fee;
                  return { k, v: v || 0, fee, net };
                })
                .sort((a, b) => b.net - a.net);
              if (rows.length === 0) return null;
              const bestNet = rows[0].net;
              return rows.map((r) => (
                <div key={r.k} className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-foreground">
                    {r.k} 10
                    {r.net === bestNet && r.net > 0 ? (
                      <span className="ml-1.5 rounded-full bg-gain/15 px-1.5 py-0.5 text-[9px] font-bold text-gain">
                        beste Wahl
                      </span>
                    ) : null}
                  </span>
                  <span className="text-right tabular-nums">
                    <span className="font-bold text-foreground">{fmtEur(r.v)}</span>{' '}
                    <span className={`font-bold ${r.net >= 0 ? 'text-gain' : 'text-loss'}`}>
                      ({r.net >= 0 ? '+' : ''}
                      {fmtEur(r.net)})
                    </span>
                  </span>
                </div>
              ));
            })()}
          </div>
        </div>
      )}

      <div className="mt-2 space-y-1 border-t border-edge/70 pt-2 text-xs text-dim">
        {(() => {
          const entries = Object.entries(meta.pop || {})
            .map(([k, v]) => ({ g: parseFloat(k), v: Number(v) }))
            // PSA vergibt nur ganze Noten → Zwischenschritte (8.5, 9.5 …) nicht anzeigen
            .filter((e) => Number.isFinite(e.g) && Number.isFinite(e.v) && Number.isInteger(e.g))
            .sort((a, b) => b.g - a.g);
          if (entries.length === 0) return null;
          const gm = grade ? grade.match(/\d+(?:[.,]\d+)?/) : null;
          const gradeNum = gm ? parseFloat(gm[0].replace(',', '.')) : NaN;
          const total = entries.reduce((s, e) => s + e.v, 0);
          const maxV = Math.max(...entries.map((e) => e.v), 1);
          return (
            <div>
              <div className="flex items-center justify-between gap-2">
                <span>
                  Population: PSA 10 <b className="text-foreground">{pop10 ?? '—'}</b> · PSA 9{' '}
                  <b className="text-foreground">{pop9 ?? '—'}</b>
                  {grade && popGrade && popGrade !== pop10 && popGrade !== pop9 ? (
                    <>
                      {' '}
                      · {grade}: <b className="text-foreground">{popGrade}</b>
                    </>
                  ) : null}
                </span>
              </div>
              <button
                onClick={() => setPopPage(true)}
                className="mt-1.5 flex w-full items-center justify-between rounded-lg bg-surface-light/70 px-2.5 py-1.5 text-[11px] font-bold text-foreground/90 transition active:scale-[0.99]"
              >
                <span>PSA-Population alle Noten ({total.toLocaleString('de-DE')} Stück)</span>
                <span className="text-dim">Seite öffnen ›</span>
              </button>
              {popPage && typeof document !== 'undefined' && createPortal(
                <div className="fixed inset-0 z-[95] overflow-y-auto bg-[#050a14]/98 pb-12 backdrop-blur-xl">
                  <div className="app-shell px-4 pt-5">
                    <button
                      onClick={() => setPopPage(false)}
                      className="mb-3 inline-flex items-center gap-1 rounded-full border border-edge bg-surface px-3 py-1.5 text-xs font-bold text-foreground"
                    >
                      ← Zurück
                    </button>
                    <h2 className="mb-3 text-[19px] font-extrabold tracking-tight">
                      PSA-Population{grade ? ` · ${grade}` : ''}
                    </h2>
                    <div className="overflow-hidden rounded-2xl border border-edge bg-surface">
                  <table className="w-full text-[11px]">
                    <thead>
                      <tr className="bg-surface-light/60 text-dim">
                        <th className="px-2 py-1.5 text-left font-bold">Note</th>
                        <th className="px-2 py-1.5 text-right font-bold">Anzahl</th>
                        <th className="px-2 py-1.5 text-right font-bold">Anteil</th>
                        <th className="w-1/3 px-2 py-1.5 text-left font-bold">Verteilung</th>
                      </tr>
                    </thead>
                    <tbody>
                      {entries.map((e) => (
                        <tr key={e.g} className="border-t border-edge/60">
                          <td className="px-2 py-1.5 font-bold text-foreground">
                            {e.g % 1 === 0 ? e.g.toFixed(0) : e.g.toFixed(1)}
                            {Number.isFinite(gradeNum) && Math.abs(e.g - gradeNum) < 0.01 ? ' · deins' : ''}
                          </td>
                          <td className="px-2 py-1.5 text-right font-bold tabular-nums text-foreground">
                            {e.v.toLocaleString('de-DE')}
                          </td>
                          <td className="px-2 py-1.5 text-right tabular-nums">
                            {total > 0 ? ((e.v / total) * 100).toFixed(1).replace('.', ',') : '0'} %
                          </td>
                          <td className="px-2 py-1.5">
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-light">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-primary to-emerald-300"
                                style={{ width: `${Math.max(2, (e.v / maxV) * 100)}%` }}
                              />
                            </div>
                          </td>
                        </tr>
                      ))}
                      <tr className="border-t border-edge bg-surface-light/40">
                        <td className="px-2 py-1.5 font-bold text-foreground">Gesamt</td>
                        <td className="px-2 py-1.5 text-right font-bold tabular-nums text-foreground">
                          {total.toLocaleString('de-DE')}
                        </td>
                        <td className="px-2 py-1.5 text-right tabular-nums">100 %</td>
                        <td />
                      </tr>
                    </tbody>
                  </table>
                    </div>
                  </div>
                </div>,
                document.body,
              )}
            </div>
          );
        })()}
        {meta.last_sale_eur ? (
          <div>
            Letzter {grade || 'PSA 10'}-Verkauf: <b className="text-foreground">{fmtEur(meta.last_sale_eur)}</b>
            {meta.last_sale_date ? ` (${meta.last_sale_date})` : ''}
          </div>
        ) : (
          <div>Kein letzter Verkauf zu diesem Grade bekannt.</div>
        )}
        <div className="text-[10px] text-dim/80">
          Schätzungen von PokeMarketCap (USD → EUR) · ohne Gewähr
        </div>
      </div>
    </div>
  );
}
