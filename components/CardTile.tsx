'use client';

import Sparkline from '@/components/Sparkline';

export interface CardTileTrend {
  cls: 'up' | 'down' | 'flat';
  text: string;
}

export default function CardTile({
  name,
  image_url,
  priceText,
  trend,
  subtitle,
  badge,
  spark,
  onClick,
  action,
}: {
  name: string;
  image_url?: string;
  priceText: string;
  trend?: CardTileTrend | null;
  subtitle?: string;
  badge?: string;
  spark?: number[];
  onClick: () => void;
  action?: React.ReactNode;
}) {
  return (
    <div
      onClick={onClick}
      className="cursor-pointer overflow-hidden rounded-2xl border border-edge bg-surface transition duration-150 hover:border-primary/40 active:scale-[0.98]"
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
          <div className="flex h-full w-full items-center justify-center text-xs text-dim">
            {name}
          </div>
        )}
      </div>
      <div className="px-2.5 pb-2.5 pt-1.5">
        <div className="flex items-center justify-between gap-1">
          <div className="truncate text-sm font-semibold">{name}</div>
          {badge && (
            <span className="shrink-0 rounded bg-primary/15 px-2 py-0.5 text-xs font-bold text-primary">
              {badge}
            </span>
          )}
        </div>
        {subtitle && (
          <div className="truncate text-[11px] text-dim">{subtitle}</div>
        )}
        <div className="mt-1.5 flex items-center justify-between gap-1">
          <span className="text-[15px] font-bold">{priceText}</span>
          {trend && (
            <span
              className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                trend.cls === 'up'
                  ? 'bg-gain/15 text-gain'
                  : trend.cls === 'down'
                    ? 'bg-loss/15 text-loss'
                    : 'bg-surface-light text-dim'
              }`}
            >
              {trend.text}
            </span>
          )}
        </div>
        {spark && spark.length >= 2 && (
          <div className="mt-1.5">
            <Sparkline points={spark} width="100%" height={20} />
          </div>
        )}
        {action}
      </div>
    </div>
  );
}
