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
  const [curComp, curNum] = splitGrade(value);
  const active = !!value;
  const comp = (curComp || 'PSA').toUpperCase();
  const num = (curNum || '10').replace(',', '.');

  const pickCompany = (c: string) => {
    const vals = gradeValues(c);
    onChange(`${c} ${vals.includes(num) ? num : '10'}`);
  };

  return (
    <div>
      <div className="grid grid-cols-3 gap-2">
        {GRADE_COMPANIES.map(({ id, logo }) => {
          const on = active && comp === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => pickCompany(id)}
              aria-label={id}
              aria-pressed={on}
              className={`relative flex h-[52px] items-center justify-center rounded-2xl border px-2 transition-all duration-150 active:scale-[0.97] ${
                on
                  ? 'border-primary bg-primary/10 shadow-[0_10px_22px_-14px_var(--primary)] ring-1 ring-primary/60'
                  : 'border-edge/70 bg-surface/70 hover:border-primary/40'
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={logo}
                alt={id}
                loading="lazy"
                className={`max-h-[26px] w-auto max-w-[76%] object-contain transition duration-150 ${
                  on ? '' : 'opacity-70 grayscale-[30%] hover:opacity-90'
                }`}
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
              {on && (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-extrabold text-background shadow">
                  ✓
                </span>
              )}
            </button>
          );
        })}
      </div>

      {active && (
        <>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {gradeValues(comp).map((n) => {
              const on = num === n;
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => onChange(`${comp} ${n}`)}
                  aria-pressed={on}
                  className={`num min-w-[2.7rem] rounded-xl px-2.5 py-2 text-[13px] font-extrabold transition-all duration-150 active:scale-95 ${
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
