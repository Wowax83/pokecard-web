'use client';

import { CardSet } from '@/types';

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
  completion?: { total: number; owned: number };
  onClick: () => void;
}) {
  const releaseDate = formatReleaseDate(set.release_date);
  const logoSrc = set.logo_url || fallbackLogo || set.symbol || '';
  const hasLogo = !!logoSrc;

  return (
    <div
      onClick={onClick}
      className="cursor-pointer overflow-hidden rounded-2xl border border-edge bg-surface transition duration-150 hover:border-primary/40 active:scale-[0.98]"
    >
      <div className="relative flex aspect-[16/10] items-center justify-center bg-background p-2.5">
        {set.lang && set.lang !== 'de' && (
          <span className="absolute left-2 top-2 rounded-full bg-background/85 px-1.5 py-0.5 text-[10px] font-bold text-foreground backdrop-blur-sm">
            {set.lang === 'ja' ? '🇯🇵' : set.lang === 'ko' ? '🇰🇷' : set.lang === 'zh-cn' ? '🇨🇳' : set.lang === 'zh-tw' ? '🇹🇼' : set.lang}
          </span>
        )}
        {hasLogo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={logoSrc}
            alt={name}
            loading="lazy"
            className="h-full w-full object-contain"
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
            <span className="shrink-0 rounded bg-primary/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary">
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
            <div className="h-1 flex-1 overflow-hidden rounded-full bg-edge">
              <div
                className="h-full rounded-full bg-primary"
                style={{ width: `${Math.min(100, (completion.owned / completion.total) * 100)}%` }}
              />
            </div>
            <span className="shrink-0 text-[9px] font-bold tabular-nums text-dim">
              {completion.owned}/{completion.total}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
