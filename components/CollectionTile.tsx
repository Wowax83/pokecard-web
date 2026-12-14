'use client';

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
  onClick: () => void;
  onDelete?: () => void;
}) {
  const flag = langFlag(language);
  return (
    <div
      onClick={onClick}
      className="relative cursor-pointer overflow-hidden rounded-xl border border-edge bg-surface"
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
      {onDelete && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          aria-label="Entfernen"
          className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-background/80 text-xs font-bold text-loss"
        >
          ✕
        </button>
      )}
      <div className="px-2 pb-2 pt-1.5">
        <div className="truncate text-xs font-semibold text-foreground">{name}</div>
        <div className="mt-0.5 flex items-center justify-between gap-1">
          <span className="flex min-w-0 items-center gap-1 text-xs leading-none">
            <span>{flag}</span>
            {grade ? (
              <span className="truncate rounded bg-primary/15 px-1 py-0.5 text-[10px] font-bold text-primary">
                {grade}
              </span>
            ) : condition ? (
              <span className="truncate text-[10px] text-dim">{condition}</span>
            ) : null}
          </span>
          <span className="shrink-0 truncate text-xs font-bold text-foreground">{priceText}</span>
        </div>
      </div>
    </div>
  );
}
