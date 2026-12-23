'use client';

import { useEffect, useState } from 'react';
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
    <div className="mt-4 rounded-2xl border border-edge bg-surface p-3.5">
      <div className="text-sm font-semibold text-foreground">Grading-Kalkulator &amp; Marktdaten</div>
      {(meta.psa10_eur || meta.psa9_eur) && (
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
      <div className="mt-2 space-y-1 border-t border-edge/70 pt-2 text-xs text-dim">
        {(pop10 || pop9 || popGrade) && (
          <div>
            Population: PSA 10 <b className="text-foreground">{pop10 ?? '—'}</b> · PSA 9{' '}
            <b className="text-foreground">{pop9 ?? '—'}</b>
            {grade && popGrade && popGrade !== pop10 && popGrade !== pop9 ? (
              <>
                {' '}
                · {grade}: <b className="text-foreground">{popGrade}</b>
              </>
            ) : null}
          </div>
        )}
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
