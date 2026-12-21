import React from 'react';

const COMPANY_COLOR: Record<string, string> = {
  PSA: 'text-blue-600',
  CGC: 'text-rose-600',
  BGS: 'text-amber-500',
  GSG: 'text-emerald-600',
  AOG: 'text-violet-600',
  ACE: 'text-red-600',
  PCA: 'text-indigo-600',
  WATA: 'text-teal-600',
};

export function splitGrade(g?: string): [string, string] {
  const s = (g || '').trim();
  if (!s) return ['', ''];
  const parts = s.split(/\s+/);
  if (parts.length === 1) return [parts[0], ''];
  return [parts[0], parts.slice(1).join(' ')];
}

/** Grading-Emblem wie auf dem Slab-Label: weiße Kapsel, Firma in Firmenfarbe, Note dunkel. */
export default function GradeBadge({
  grade,
  className = '',
  compact = false,
}: {
  grade?: string;
  className?: string;
  compact?: boolean;
}) {
  const [company, num] = splitGrade(grade);
  if (!company) return null;
  const color = COMPANY_COLOR[company.toUpperCase()] || 'text-primary';
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full bg-white/95 font-extrabold leading-none shadow-[0_1px_4px_rgba(0,0,0,0.45)] ${
        compact ? 'px-1.5 py-[1.5px] text-[8px]' : 'px-1.5 py-0.5 text-[9px]'
      } ${className}`}
    >
      <span className={`uppercase ${color}`}>{company}</span>
      {num && <span className="text-neutral-900">{num}</span>}
    </span>
  );
}
