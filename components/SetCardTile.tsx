'use client';

import { Heart } from 'lucide-react';

// Raritäts-Kategorie (deutsche Raritäten → Symbol + Label für die Legende)
export function rarityTier(r?: string): { icon: string; label: string } {
  const v = (r || '').toLowerCase();
  if (v.includes('common') || v === 'keine' || v === '') return { icon: '●', label: 'Häufig' };
  if (v.includes('uncommon')) return { icon: '◆', label: 'Ungewöhnlich' };
  if (v.includes('doppelselten')) return { icon: '★★', label: 'Doppelt selten' };
  if (v.includes('hyper') || v.includes('ultra') || v.includes('mega')) return { icon: '★★★', label: 'Hyper selten' };
  return { icon: '★', label: 'Selten' };
}

function parseGrade(g: string): { company: string; grade: string } {
  const parts = (g || '').trim().split(/\s+/);
  if (parts.length <= 1) return { company: parts[0] || '', grade: '' };
  return { company: parts[0], grade: parts.slice(1).join(' ').replace('.', ',') };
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
        {image_url ? (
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
          <div className="flex h-full w-full items-center justify-center text-center text-[11px] text-dim">
            {name}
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
            {(grades || []).slice(0, 2).map((g, i) => {
              const pg = parseGrade(g);
              return (
                <span
                  key={i}
                  className="rounded-md bg-background/85 px-1.5 py-0.5 text-center leading-none backdrop-blur-sm"
                >
                  <span className="block text-[8px] font-bold uppercase tracking-wide text-primary">
                    {pg.company}
                  </span>
                  {pg.grade && (
                    <span className="mt-0.5 block text-[10px] font-bold text-foreground">
                      {pg.grade}
                    </span>
                  )}
                </span>
              );
            })}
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
