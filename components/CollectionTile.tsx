'use client';

import { Heart } from 'lucide-react';

function langFlag(l?: string): string {
  if (l === 'DE') return '🇩🇪';
  if (l === 'EN') return '🇬🇧';
  return '';
}

export default function CollectionTile({
  name,
  image_url,
  language,
  priceText,
  badge,
  grade,
  condition,
  wishlisted,
  onToggleWishlist,
  onClick,
  onDelete,
}: {
  name: string;
  image_url?: string;
  language?: string;
  priceText: string;
  badge?: string;
  grade?: string;
  condition?: string;
  wishlisted?: boolean;
  onToggleWishlist?: () => void;
  onClick: () => void;
  onDelete?: () => void;
}) {
  const flag = langFlag(language);
  return (
    <div
      onClick={onClick}
      className="relative cursor-pointer overflow-hidden rounded-2xl border border-edge bg-surface transition duration-150 hover:border-primary/40 active:scale-[0.98]"
    >
      <div className="flex aspect-[3/4] items-center justify-center bg-background p-1.5">
        {image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image_url}
            alt={name}
            loading="lazy"
            className="h-full w-full rounded-md object-contain"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-center text-[11px] text-dim">
            {name}
          </div>
        )}
      </div>
      {badge && (
        <span className="absolute left-1 top-1 rounded bg-primary/15 px-1.5 py-0.5 text-[11px] font-bold text-primary">
          {badge}
        </span>
      )}
      {priceText && priceText !== '—' && (
        <span className="absolute bottom-1.5 left-1.5 flex items-center gap-1 rounded-full bg-background/80 px-2 py-0.5 text-[11px] font-bold text-foreground backdrop-blur-sm">
          {flag && <span className="text-[10px] leading-none">{flag}</span>}
          {priceText}
        </span>
      )}
      {(onToggleWishlist || onDelete) && (
        <div className="absolute right-1 top-1 flex items-center gap-1">
          {onDelete && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              aria-label="Entfernen"
              className="flex h-6 w-6 items-center justify-center rounded-full bg-background/80 text-xs font-bold text-loss"
            >
              ✕
            </button>
          )}
          {onToggleWishlist && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onToggleWishlist();
              }}
              aria-label={wishlisted ? 'Von Wunschliste entfernen' : 'Zur Wunschliste'}
              className="flex h-6 w-6 items-center justify-center rounded-full bg-background/80"
            >
              <Heart
                size={13}
                className={wishlisted ? 'fill-red-500 text-red-500' : 'text-dim'}
              />
            </button>
          )}
        </div>
      )}
      <div className="px-2 pb-2 pt-1.5">
        <div className="truncate text-xs font-semibold text-foreground">{name}</div>
        <div className="mt-0.5 flex min-h-[14px] items-center gap-1 text-xs leading-none">
          {grade ? (
            <span className="truncate rounded bg-primary/15 px-1 py-0.5 text-[10px] font-bold text-primary">
              {grade}
            </span>
          ) : condition ? (
            <span className="truncate text-[10px] text-dim">{condition}</span>
          ) : null}
        </div>
      </div>
    </div>
  );
}
