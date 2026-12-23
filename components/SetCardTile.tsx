'use client';

import { Heart } from 'lucide-react';
import GradeBadge from './GradeBadge';

// Raritäts-Kategorie (deutsche Raritäten → Symbol + Label für die Legende)
export function rarityTier(r?: string): { icon: string; label: string } {
  const v = (r || '').toLowerCase();
  if (v.includes('common') || v === 'keine' || v === '') return { icon: '●', label: 'Häufig' };
  if (v.includes('uncommon')) return { icon: '◆', label: 'Ungewöhnlich' };
  if (v.includes('doppelselten')) return { icon: '★★', label: 'Doppelt selten' };
  if (v.includes('hyper') || v.includes('ultra') || v.includes('mega')) return { icon: '★★★', label: 'Hyper selten' };
  return { icon: '★', label: 'Selten' };
}

export default function SetCardTile({
  name,
  image_url,
  number,
  priceText,
  owned,
  quantity,
  grades,
  wishlisted,
  binder,
  onToggleWishlist,
  onClick,
  onAdd,
}: {
  name: string;
  image_url?: string;
  number?: string;
  priceText: string;
  owned: boolean;
  quantity?: number;
  grades?: string[];
  wishlisted?: boolean;
  binder?: boolean;
  onToggleWishlist?: () => void;
  onClick: () => void;
  onAdd?: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className="cursor-pointer overflow-hidden rounded-2xl border border-edge bg-surface transition duration-150 hover:border-primary/40 active:scale-[0.98]"
    >
      <div className="relative flex aspect-[3/4] items-center justify-center bg-background p-1.5">
        {binder && !owned ? (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 rounded-md border border-dashed border-edge bg-gradient-to-br from-surface-light/60 to-background p-2 text-center">
            <span className="text-[22px] font-extrabold text-dim/70">{number || '?'}</span>
            <span className="line-clamp-2 text-[9px] font-semibold leading-tight text-dim/70">{name}</span>
          </div>
        ) : image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image_url}
            alt={name}
            loading="lazy"
            className={`h-full w-full rounded-md object-contain ${
              owned ? '' : 'opacity-50 grayscale'
            }`}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 rounded-md bg-gradient-to-br from-[#1b3a8a] via-[#14286a] to-[#0d1a45] p-2 text-center">
            <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white/40 text-sm font-extrabold text-white/85">
              ◓
            </span>
            <span className="line-clamp-3 text-[9px] font-semibold leading-tight text-white/75">
              {name}
            </span>
          </div>
        )}
        {number && (
          <span className="absolute bottom-1.5 left-1.5 rounded-full bg-background/80 px-2 py-0.5 text-[10px] font-bold text-foreground backdrop-blur-sm">
            {number}
          </span>
        )}
        {priceText && priceText !== '—' && (
          <span className="absolute bottom-1.5 right-1.5 rounded-full bg-background/80 px-2 py-0.5 text-[11px] font-bold text-foreground backdrop-blur-sm">
            {priceText}
          </span>
        )}
        {/* oben links: Grading-Kürzel + Note (klein) und Anzahl der Karten */}
        {(!!quantity && quantity > 0) || (grades && grades.length > 0) ? (
          <div className="absolute left-1 top-1 flex flex-col items-start gap-1">
            {(grades || []).slice(0, 2).map((g, i) => (
              <GradeBadge key={i} grade={g} compact />
            ))}
            {!!quantity && quantity > 0 && (
              <span className="rounded-md bg-primary/20 px-1.5 py-0.5 text-[10px] font-bold leading-none text-primary">
                {quantity}×
              </span>
            )}
          </div>
        ) : null}
        {(onAdd || onToggleWishlist) && (
          <div className="absolute right-1 top-1 flex items-center gap-1">
            {onToggleWishlist && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleWishlist();
                }}
                aria-label={wishlisted ? 'Von Wunschliste entfernen' : 'Als Favorit merken'}
                className="flex h-6 w-6 items-center justify-center rounded-full bg-background/85"
              >
                <Heart
                  size={13}
                  className={wishlisted ? 'fill-red-500 text-red-500' : 'text-dim'}
                />
              </button>
            )}
            {onAdd && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onAdd();
                }}
                aria-label="Zur Sammlung"
                className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-sm font-bold text-background"
              >
                +
              </button>
            )}
          </div>
        )}
      </div>
      <div className="px-2 py-1.5">
        <span className="block truncate text-xs font-semibold">{name}</span>
      </div>
    </div>
  );
}
