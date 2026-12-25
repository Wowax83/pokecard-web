'use client';

import BackButton from '@/components/BackButton';
import { useScrollLock } from '@/lib/useScrollLock';
import useSwipeBack from '@/lib/useSwipeBack';
import { fmtEur } from '@/lib/api';

function langLabel(l?: string): string {
  const k = (l || 'DE').toUpperCase();
  if (k === 'JA' || k === 'JP') return 'JP';
  if (k === 'KO' || k === 'KR') return 'KR';
  if (k.startsWith('ZH')) return 'CN';
  return k;
}

export default function ValueDistributionView({
  lang,
  sets,
  graded,
  raw,
  totalV,
  onBack,
}: {
  lang: [string, number][];
  sets: [string, number][];
  graded: number;
  raw: number;
  totalV: number;
  onBack: () => void;
}) {
  useScrollLock();
  const swipeBack = useSwipeBack(onBack);
  const bar = (label: string, v: number, max: number) => (
    <div key={label} className="mt-2">
      <div className="flex items-center justify-between text-xs">
        <span className="truncate text-foreground/90">{label}</span>
        <span className="shrink-0 tabular-nums text-dim">
          {fmtEur(v)} · {totalV > 0 ? ((v / totalV) * 100).toFixed(0) : 0} %
        </span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-background/80 ring-1 ring-inset ring-edge/50">
        <div
          className="h-full rounded-full bg-gradient-to-r from-primary to-emerald-300"
          style={{ width: `${Math.max(2, (v / max) * 100)}%` }}
        />
      </div>
    </div>
  );

  const maxLang = Math.max(...lang.map((x) => x[1]), 1);
  const maxSet = Math.max(...sets.map((x) => x[1]), 1);
  const maxGrade = Math.max(graded, raw, 1);

  return (
    <div className="fixed inset-0 z-50 overscroll-y-contain overflow-y-auto bg-background pb-16" {...swipeBack}>
      <div className="app-shell px-4 pt-5">
        <BackButton onClick={onBack} label="Home" />
        <div className="mt-2 flex items-baseline justify-between gap-2">
          <h1 className="text-[20px] font-extrabold tracking-tight">Wertverteilung</h1>
          <span className="text-sm font-extrabold tabular-nums text-primary">{fmtEur(totalV)}</span>
        </div>
        <p className="mt-0.5 text-[11px] text-dim">Gesamtwert deiner Sammlung nach Sprache, Zustand und Sets</p>

        <div className="mt-4 glass p-4">
          <div className="text-[10px] font-bold uppercase tracking-wider text-dim">Nach Sprache</div>
          {lang.map(([k, v]) => bar(langLabel(k), v, maxLang))}
        </div>

        <div className="mt-3 glass p-4">
          <div className="text-[10px] font-bold uppercase tracking-wider text-dim">Graded vs. Roh</div>
          {bar('Gegradet', graded, maxGrade)}
          {bar('Roh', raw, maxGrade)}
        </div>

        <div className="mt-3 glass p-4">
          <div className="text-[10px] font-bold uppercase tracking-wider text-dim">Top-Sets nach Wert</div>
          {sets.map(([k, v]) => bar(k, v, maxSet))}
        </div>
      </div>
    </div>
  );
}
