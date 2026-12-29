'use client';

import { CardSet } from '@/types';
import { fmtEur } from '@/lib/api';

const MONTHS_DE = [
  'Jan.',
  'Feb.',
  'März',
  'Apr.',
  'Mai',
  'Juni',
  'Juli',
  'Aug.',
  'Sept.',
  'Okt.',
  'Nov.',
  'Dez.',
];

function formatReleaseDate(date?: string | null): string {
  if (!date) return '';
  const m = date.match(/^(\d{4})-(\d{2})/);
  if (!m) return date;
  const month = parseInt(m[2], 10) - 1;
  return `${MONTHS_DE[month] ?? m[2]} ${m[1]}`;
}

export default function SetTile({
  set,
  name,
  nameEn,
  fallbackLogo,
  completion,
  onClick,
}: {
  set: CardSet;
  name: string;
  nameEn?: string;
  fallbackLogo?: string;
  completion?: { total: number; owned: number; missing_value?: number };
  onClick: () => void;
}) {
  const releaseDate = formatReleaseDate(set.release_date);
  const logoSrc = set.logo_url || fallbackLogo || set.symbol || '';
  const hasLogo = !!logoSrc;

  return (
    <div
      onClick={onClick}
      className="group cursor-pointer overflow-hidden rounded-3xl border border-edge/80 bg-surface shadow-[0_12px_30px_-22px_rgba(0,0,0,0.95)] transition duration-150 hover:border-primary/50 hover:shadow-[0_16px_34px_-20px_rgba(0,0,0,0.95)] active:scale-[0.98]"
    >
      <div className="relative flex aspect-[16/10] items-center justify-center bg-gradient-to-br from-background via-background to-surface/60 p-2.5">
        {set.lang && set.lang !== 'de' && (
          <span className="absolute left-2 top-2 rounded-full bg-background/80 px-1.5 py-0.5 text-[10px] font-bold text-foreground shadow-sm ring-1 ring-edge/60 backdrop-blur-sm">
            <span className="text-[12px] leading-none">
              {set.lang === 'ja' ? '🇯🇵' : set.lang === 'ko' ? '🇰🇷' : set.lang === 'zh-cn' ? '🇨🇳' : set.lang === 'zh-tw' ? '🇹🇼' : set.lang}
            </span>
          </span>
        )}
        {hasLogo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={logoSrc}
            alt={name}
            loading="lazy"
            className={`h-full w-full ${set.cover_card ? 'object-cover rounded-xl' : 'object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.45)]'} transition-transform duration-200 group-hover:scale-[1.03] ${set.logo_white ? 'brightness-0 invert' : ''}`}
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-center">
            <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-edge bg-background text-[11px] font-extrabold text-dim">
              {(set.set_code || name.slice(0, 2)).slice(0, 3).toUpperCase()}
            </span>
            <span className="line-clamp-2 text-[10px] text-dim">{name}</span>
          </div>
        )}
      </div>
      <div className="px-2.5 pb-2.5 pt-2">
        <div className="truncate text-[13px] font-bold leading-tight text-foreground">{name}</div>
        {nameEn && nameEn !== name && (
          <div className="truncate text-[10px] leading-tight text-dim">{nameEn}</div>
        )}
        <div className="mt-1.5 flex items-center gap-1.5">
          {set.set_code && (
            <span className="shrink-0 rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary">
              {set.set_code}
            </span>
          )}
          <span className="truncate text-[11px] text-dim">{set.card_count} Karten</span>
          {releaseDate && (
            <span className="ml-auto shrink-0 text-[10px] text-dim">{releaseDate}</span>
          )}
        </div>
        {completion && completion.total > 0 && (
          <div className="mt-2 flex items-center gap-1.5">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-background/80 ring-1 ring-inset ring-edge/50">
              <div
                className="h-full rounded-full bg-gradient-to-r from-primary to-emerald-300"
                style={{ width: `${Math.min(100, (completion.owned / completion.total) * 100)}%` }}
              />
            </div>
            <span className="shrink-0 rounded-full bg-surface-light/80 px-1.5 py-0.5 text-[9px] font-bold tabular-nums text-foreground/80">
              {completion.owned}/{completion.total}
            </span>
          </div>
        )}
        {completion && completion.total > 0 && completion.owned < completion.total && (completion.missing_value || 0) > 0 && (
          <div className="mt-1 truncate text-[10px] text-dim">
            fehlt {completion.total - completion.owned} · ~{fmtEur(completion.missing_value || 0)}
          </div>
        )}
      </div>
    </div>
  );
}
