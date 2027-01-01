import React from 'react';
import { Scale } from 'lucide-react';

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

/** Original-Logos der Grading-Firmen (public/grades) */
const COMPANY_LOGO: Record<string, string> = {
  PSA: '/grades/psa.png',
  CGC: '/grades/cgc.png',
  BGS: '/grades/bgs.png',
  GSG: '/grades/gsg.png',
  ACE: '/grades/ace.png',
  SGC: '/grades/sgc.png',
  TAG: '/grades/tag.png',
  PCA: '/grades/pca.png',
  AOG: '/grades/aog.png',
};

export function splitGrade(g?: string): [string, string] {
  const s = (g || '').trim();
  if (!s) return ['', ''];
  const parts = s.split(/\s+/);
  if (parts.length === 1) return [parts[0], ''];
  return [parts[0], parts.slice(1).join(' ')];
}

/** Grading-Emblem wie auf dem Slab-Label: weiße Kapsel mit Original-Logo + Note. */
export default function GradeBadge({
  grade,
  className = '',
  compact = false,
}: {
  grade?: string;
  className?: string;
  compact?: boolean;
}) {
  const isBlackLabel = /black\s*label/i.test(grade || '');
  const [company, num] = splitGrade((grade || '').replace(/black\s*label/i, '').trim());
  if (!company) return null;
  const key = company.toUpperCase();
  const logo = key === 'CGC' ? undefined : COMPANY_LOGO[key];
  const color = COMPANY_COLOR[key] || 'text-primary';
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full font-extrabold leading-none shadow-[0_1px_4px_rgba(0,0,0,0.45)] ${
        isBlackLabel ? 'border border-amber-400/80 bg-neutral-950 text-white' : 'bg-white/95'
      } ${
        compact ? 'px-1.5 py-[1.5px] text-[8px]' : 'px-1.5 py-0.5 text-[9px]'
      } ${className}`}
    >
      {key === 'CGC' ? (
        <span className="flex items-center gap-[2px] text-rose-700">
          <Scale size={compact ? 8 : 10} strokeWidth={2.5} />
          <span className="uppercase">CGC</span>
        </span>
      ) : logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={logo}
          alt={company}
          className={
            key === 'AOG'
              ? `w-auto rounded-[3px] object-cover ${
                  compact ? 'h-[12px] w-[12px]' : 'h-[15px] w-[15px]'
                }`
              : key === 'GSG'
                ? `w-auto object-contain ${compact ? 'h-[10px]' : 'h-[14px]'}`
                : `w-auto object-contain ${
                    compact ? 'h-[9px] max-w-[26px]' : 'h-[11px] max-w-[32px]'
                  }`
          }
        />
      ) : (
        <span className={`uppercase ${color}`}>{company}</span>
      )}
      {num && <span className={isBlackLabel ? 'text-white' : 'text-neutral-900'}>{num}</span>}
      {isBlackLabel && (
        <span className="whitespace-nowrap text-[6.5px] font-black uppercase tracking-[0.06em] text-amber-300">
          Black Label
        </span>
      )}
    </span>
  );
}
