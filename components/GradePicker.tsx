'use client';

import { splitGrade } from '@/components/GradeBadge';

/** Grading-Firmen mit Original-Logos (public/grades) */
export const GRADE_COMPANIES: { id: string; logo: string }[] = [
  { id: 'PSA', logo: '/grades/psa.png' },
  { id: 'CGC', logo: '/grades/cgc.png' },
  { id: 'BGS', logo: '/grades/bgs.png' },
  { id: 'SGC', logo: '/grades/sgc.png' },
  { id: 'TAG', logo: '/grades/tag.png' },
  { id: 'GSG', logo: '/grades/gsg.png' },
  { id: 'ACE', logo: '/grades/ace.png' },
  { id: 'AOG', logo: '/grades/aog.png' },
  { id: 'PCA', logo: '/grades/pca.png' },
];

/** Firmen, die halbe Noten vergeben (PSA bewertet nur ganzzahlig 1–10) */
const HALF_GRADE = ['BGS', 'CGC', 'ACE', 'GSG', 'AOG'];

export function gradeValues(company: string): string[] {
  return HALF_GRADE.includes(company.toUpperCase())
    ? ['10', '9.5', '9', '8.5', '8', '7.5', '7', '6', '5', '4', '3', '2', '1']
    : ['10', '9', '8', '7', '6', '5', '4', '3', '2', '1'];
}

/**
 * Grading-Auswahl mit Original-Firmenlogos und Noten-Chips.
 * value = "" (ungraded) oder "PSA 10" / "BGS 9.5".
 */
export default function GradePicker({
  value,
  onChange,
  allowUngraded = true,
}: {
  value: string;
  onChange: (grade: string) => void;
  allowUngraded?: boolean;
}) {
  const isBlackLabel = /black\s*label/i.test(value || '');
  const [curComp, curNum] = splitGrade((value || '').replace(/black\s*label/i, '').trim());
  const active = !!value;
  const comp = (curComp || 'PSA').toUpperCase();
  const num = (curNum || '10').replace(',', '.');

  const pickCompany = (c: string) => {
    const vals = gradeValues(c);
    onChange(`${c} ${vals.includes(num) ? num : '10'}`);
  };

  return (
    <div>
      <div className="grid grid-cols-3 gap-1.5">
        {GRADE_COMPANIES.map(({ id, logo }) => {
          const on = active && comp === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => pickCompany(id)}
              aria-label={id}
              aria-pressed={on}
              className={`relative flex h-[42px] items-center justify-center rounded-xl border px-2 transition-all duration-150 active:scale-[0.97] ${
                on
                  ? 'border-primary bg-primary/10 shadow-[0_10px_22px_-14px_var(--primary)] ring-1 ring-primary/60'
                  : 'border-edge/70 bg-surface/70 hover:border-primary/40'
              }`}
            >
              <span className="flex h-[26px] w-[86%] items-center justify-center rounded-lg bg-white/95 px-1.5 shadow-[0_2px_8px_-4px_rgba(0,0,0,0.5)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={logo}
                  alt={id}
                  loading="lazy"
                  className={`max-h-[18px] w-auto max-w-full object-contain transition duration-150 ${
                    on ? 'scale-[1.03]' : 'opacity-95 hover:opacity-100'
                  }`}
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              </span>
              {on && (
                <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[9px] font-extrabold text-background shadow">
                  ✓
                </span>
              )}
            </button>
          );
        })}
      </div>

      {active && (
        <>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {gradeValues(comp).map((n) => {
              const on = num === n;
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => onChange(`${comp} ${n}`)}
                  aria-pressed={on}
                  className={`num min-w-[2.3rem] rounded-lg px-2 py-1.5 text-[12px] font-extrabold transition-all duration-150 active:scale-95 ${
                    on
                      ? 'bg-primary text-background shadow-[0_6px_16px_-8px_var(--primary)]'
                      : 'bg-surface-light text-foreground/75 hover:text-foreground'
                  }`}
                >
                  {n.replace('.', ',')}
                </button>
              );
            })}
          </div>
          {['BGS', 'GSG'].includes(comp) && num === '10' && (
            <button
              type="button"
              onClick={() => onChange(isBlackLabel ? `${comp} 10` : `${comp} 10 Black Label`)}
              aria-pressed={isBlackLabel}
              className={`mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border py-2 text-[11px] font-black uppercase tracking-wide transition active:scale-[0.98] ${
                isBlackLabel
                  ? 'border-amber-400/80 bg-neutral-950 text-amber-300 shadow-[0_8px_18px_-10px_rgba(245,158,11,0.7)]'
                  : 'border-amber-400/35 bg-amber-400/10 text-amber-400 hover:border-amber-400/60'
              }`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              Black Label {isBlackLabel ? '✓' : ''}
            </button>
          )}
          {allowUngraded && (
            <button
              type="button"
              onClick={() => onChange('')}
              className="mt-2 w-full rounded-xl bg-surface-light py-2 text-xs font-semibold text-dim transition hover:text-foreground"
            >
              Grading entfernen
            </button>
          )}
        </>
      )}
    </div>
  );
}
