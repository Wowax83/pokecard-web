'use client';

import { Heart } from 'lucide-react';
import GradeBadge from './GradeBadge';

function langFlag(l?: string): string {
  if (!l) return '';
  const u = l.toUpperCase();
  if (u === 'DE') return '🇩🇪';
  if (u === 'EN') return '🇬🇧';
  if (u === 'JA' || u === 'JP') return '🇯🇵';
  if (u === 'KO' || u === 'KR') return '🇰🇷';
  if (u === 'ZH-CN') return '🇨🇳';
  if (u === 'ZH-TW') return '🇹🇼';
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
  sealed,
  wishlisted,
  tradeBadge,
  demand,
  priceConfidence,
  onToggleWishlist,
  onClick,
}: {
  name: string;
  image_url?: string;
  language?: string;
  priceText: string;
  badge?: string;
  grade?: string;
  condition?: string;
  sealed?: boolean;
  wishlisted?: boolean;
  tradeBadge?: string;
  demand?: number;
  priceConfidence?: { source?: string; conf?: number; checked?: string };
  onToggleWishlist?: () => void;
  onClick: () => void;
}) {
  const flag = langFlag(language);
  return (
    <div
      onClick={onClick}
      className="group relative cursor-pointer overflow-hidden rounded-[20px] border border-edge/70 bg-gradient-to-b from-surface to-surface/70 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[0_16px_32px_-20px_rgba(0,0,0,0.95)] active:scale-[0.98]"
    >
      <div className="relative flex aspect-[3/4] items-center justify-center overflow-hidden bg-[radial-gradient(120%_85%_at_50%_25%,color-mix(in_srgb,var(--primary)_9%,var(--background))_0%,var(--background)_72%)] p-1.5">
        {image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image_url}
            alt={name}
            loading="lazy"
            className="h-full w-full rounded-lg object-contain drop-shadow-[0_8px_14px_rgba(0,0,0,0.5)] transition-transform duration-200 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-center text-[11px] text-dim">
            {name}
          </div>
        )}

        {/* Verlauf unten für Lesbarkeit der Preise */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/70 via-black/25 to-transparent" />

        {/* Bedarf: andere Nutzer suchen diese Karte */}
        {!!demand && demand > 0 && (
          <span className="absolute right-1.5 top-[62px] z-10 rounded-full bg-amber-400/90 px-1.5 py-0.5 text-[9px] font-extrabold leading-none text-black shadow ring-1 ring-white/20">
            🔍 {demand}
          </span>
        )}

        {/* Verkauf/Tausch-Markierung */}
        {tradeBadge && (
          <span className="absolute right-1.5 top-9 z-10 rounded-full bg-sky-500/90 px-1.5 py-0.5 text-[9px] font-extrabold leading-none text-white shadow ring-1 ring-white/20">
            {tradeBadge}
          </span>
        )}

        {/* oben links: Grading-Emblem */}
        {grade && <GradeBadge grade={grade} className="absolute left-1.5 top-1.5 z-10" />}

        {/* oben rechts: Herz (Wunschliste) */}
        {onToggleWishlist && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleWishlist();
            }}
            aria-label={wishlisted ? 'Von Wunschliste entfernen' : 'Zur Wunschliste'}
            className="absolute right-1.5 top-1.5 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-black/55 shadow-md ring-1 ring-white/15 backdrop-blur-md transition active:scale-90"
          >
            <Heart
              size={13}
              strokeWidth={2.2}
              className={wishlisted ? 'fill-red-500 text-red-500' : 'fill-none text-white'}
            />
          </button>
        )}

        {/* Menge: unten rechts */}
        {badge && (
          <span className="num absolute bottom-1.5 right-1.5 z-10 rounded-full bg-black/65 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white shadow-sm ring-1 ring-white/15 backdrop-blur-md">
            {badge}
          </span>
        )}

        {priceText && priceText !== '—' && (
          <span className="num absolute bottom-1.5 left-1.5 z-10 flex items-center gap-1.5 rounded-full bg-black/60 py-0.5 pl-2 pr-2 text-[11px] font-extrabold leading-none text-white shadow-sm ring-1 ring-white/15 backdrop-blur-md">
            {flag && <span className="text-[13px] leading-none">{flag}</span>}
            {priceText}
            {priceConfidence && (priceConfidence.source || (priceConfidence.conf || 0) > 0) && (() => {
              const conf = priceConfidence.conf || 0;
              const col =
                !priceConfidence.source || priceConfidence.source === 'none'
                  ? 'bg-zinc-400'
                  : conf >= 0.8
                    ? 'bg-emerald-400'
                    : conf >= 0.5
                      ? 'bg-amber-400'
                      : 'bg-rose-400';
              const label =
                `Preisquelle: ${priceConfidence.source || 'unbekannt'} · Konfidenz ${(conf * 100).toFixed(0)} %` +
                (priceConfidence.checked ? ` · geprüft ${priceConfidence.checked}` : '');
              return <span title={label} aria-label={label} className={`h-1.5 w-1.5 shrink-0 rounded-full ${col}`} />;
            })()}
          </span>
        )}
      </div>
      <div className="px-2 pb-2 pt-1.5">
        <div className="truncate text-[11.5px] font-semibold leading-tight text-foreground/95">{name}</div>
        {sealed ? (
          <div className="mt-0.5 flex items-center gap-1 truncate text-[9px] font-extrabold uppercase tracking-wide text-primary">
            Versiegelt
          </div>
        ) : condition && !grade ? (
          <div className="mt-0.5 truncate text-[10px] leading-none text-dim">{condition}</div>
        ) : null}
      </div>
    </div>
  );
}
