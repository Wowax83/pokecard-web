'use client';

import { useEffect, useState } from 'react';
import PriceCompare from '@/components/PriceCompare';
import { ChevronRight, ExternalLink, Heart, Package } from 'lucide-react';
import { fmtEur } from '@/lib/api';
import PriceChart from '@/components/PriceChart';
import GradingMeta from '@/components/GradingMeta';
import CardInfoBox from '@/components/CardInfoBox';
import useSwipeBack from '@/lib/useSwipeBack';
import BackButton from '@/components/BackButton';
import GradeBadge from '@/components/GradeBadge';
import GradePicker from '@/components/GradePicker';
import { useLanguage } from '@/lib/i18n';

const CONDITIONS = [
  { code: 'M', label: 'Mint' },
  { code: 'NM', label: 'Near Mint' },
  { code: 'EX', label: 'Excellent' },
  { code: 'GD', label: 'Good' },
  { code: 'LP', label: 'Light Played' },
  { code: 'PL', label: 'Played' },
  { code: 'PO', label: 'Poor' },
];

export interface CardDetailData {
  name: string;
  name_en?: string;
  image_url: string;
  price_eur: number;
  price_usd: number;
  avg30: number;
  number?: string;
  set_name?: string;
  grade?: string;
  language?: string;
  edition?: string;
  edition_possible?: boolean;
  stamp?: string;
  variant?: string;
  purchase_price?: number;
  manual_price?: number;
  quantity?: number;
  target_price?: number;
  location?: string;
  grader?: string;
  cert_number?: string;
  alert_pct?: number;
  sealed?: number;
  sealed_promo?: number;
  for_sale?: number;
  for_trade?: number;
  sale_price?: number;
  demand?: number;
  wishlist?: number;
  price_de?: number;
  price_en?: number;
  price_normal?: number;
  price_holo?: number;
  price_reverse?: number;
  price_nm?: number;
  price_ex?: number;
  price_gd?: number;
  price_lp?: number;
  price_pl?: number;
  price_po?: number;
  price_source?: string;
  price_conf?: number;
  price_checked_at?: string;
  card_id?: string;
  ebay_sold?: number;
  variants?: string;
  hist_pct_24h?: number | null;
  hist_pct_7d?: number | null;
  hist_pct_30d?: number | null;
}

function cardmarketUrl(card: CardDetailData): string {
  const name = (card.name_en || card.name || '')
    .replace(/[☆★]/g, 'Star')
    .replace(/[δ]/g, 'Delta')
    .trim();
  const q = [name, card.number].filter(Boolean).join(' ');
  return `https://www.cardmarket.com/en/Pokemon/Products/Search?searchString=${encodeURIComponent(q)}`;
}

export default function CardDetail<T extends CardDetailData>({
  card,
  onBack,
  onAdd,
  onDelete,
  quantity,
  onQuantityChange,
  onEdit,
  language,
  onLanguageChange,
  condition,
  onConditionChange,
  variants,
  purchasePrice,
  onPurchasePriceChange,
  onRefreshPrice,
  wishlisted,
  onToggleWishlist,
  onEditionChange,
  onGradeChange,
  onVariantChange,
  onSell,
  targetPrice,
  onTargetPriceChange,
  onLocationChange,
  onSlabChange,
  alertPct,
  onAlertPctChange,
  onSealedChange,
  onTradeFlagsChange,
  onOpenTrade,
  onSeekTrade,
}: {
  card: T;
  onBack: () => void;
  onAdd?: (card: T) => void;
  onDelete?: () => void;
  quantity?: number;
  onQuantityChange?: (qty: number) => void;
  onEdit?: () => void;
  language?: string;
  onLanguageChange?: (lang: string) => void;
  condition?: string;
  onConditionChange?: (cond: string) => void;
  variants?: CardDetailData[];
  purchasePrice?: number;
  onPurchasePriceChange?: (price: number) => void;
  onRefreshPrice?: () => Promise<void> | void;
  wishlisted?: boolean;
  onToggleWishlist?: () => void;
  onEditionChange?: (ed: string) => void;
  onGradeChange?: (grade: string) => void;
  onVariantChange?: (variant: string) => void;
  onSell?: () => void;
  targetPrice?: number;
  onTargetPriceChange?: (price: number) => void;
  onLocationChange?: (loc: string) => void;
  onSlabChange?: (grader: string, cert: string) => void;
  alertPct?: number;
  onAlertPctChange?: (pct: number) => void;
  onSealedChange?: (sealed: boolean) => void;
  onTradeFlagsChange?: (patch: { for_sale?: number; for_trade?: number; sale_price?: number }) => void;
  onOpenTrade?: () => void;
  onSeekTrade?: (card: {
    card_id?: string;
    name: string;
    set_name?: string;
    number?: string;
    image_url?: string;
    language?: string;
  }) => void;
}) {
  const swipe = useSwipeBack(onBack);
  const { cardName, t, tr } = useLanguage();
  const [pp, setPp] = useState<string>(() => {
    const cur = purchasePrice ?? card.purchase_price ?? 0;
    return cur > 0 ? String(cur).replace('.', ',') : '';
  });
  useEffect(() => {
    const cur = purchasePrice ?? card.purchase_price ?? 0;
    setPp(cur > 0 ? String(cur).replace('.', ',') : '');
  }, [purchasePrice, card.purchase_price]);
  const [refreshing, setRefreshing] = useState(false);
  const [tp, setTp] = useState<string>(() => {
    const cur = targetPrice ?? card.target_price ?? 0;
    return cur > 0 ? String(cur).replace('.', ',') : '';
  });
  useEffect(() => {
    const cur = targetPrice ?? card.target_price ?? 0;
    setTp(cur > 0 ? String(cur).replace('.', ',') : '');
  }, [targetPrice, card.target_price]);
  const commitTp = () => {
    const raw = tp.trim().replace(',', '.');
    const v = raw === '' ? 0 : parseFloat(raw);
    const val = Number.isFinite(v) && v > 0 ? Math.round(v * 100) / 100 : 0;
    if (val !== (targetPrice ?? card.target_price ?? 0)) onTargetPriceChange?.(val);
  };
  const [ap, setAp] = useState<string>(() => {
    const cur = alertPct ?? card.alert_pct ?? 0;
    return cur > 0 ? String(cur).replace('.', ',') : '';
  });
  useEffect(() => {
    const cur = alertPct ?? card.alert_pct ?? 0;
    setAp(cur > 0 ? String(cur).replace('.', ',') : '');
  }, [alertPct, card.alert_pct]);
  const commitAp = () => {
    const raw = ap.trim().replace(',', '.');
    const v = raw === '' ? 0 : parseFloat(raw);
    const val = Number.isFinite(v) && v > 0 ? Math.round(Math.min(100, v) * 10) / 10 : 0;
    if (val !== (alertPct ?? card.alert_pct ?? 0)) onAlertPctChange?.(val);
  };
  const doRefresh = async () => {
    if (!onRefreshPrice) return;
    setRefreshing(true);
    try {
      await onRefreshPrice();
    } finally {
      setRefreshing(false);
    }
  };
  const commitPp = () => {
    const raw = pp.trim().replace(',', '.');
    const v = raw === '' ? 0 : parseFloat(raw);
    const val = Number.isFinite(v) && v > 0 ? Math.round(v * 100) / 100 : 0;
    if (val !== (purchasePrice ?? card.purchase_price ?? 0)) {
      onPurchasePriceChange?.(val);
    }
  };
  const displayName = cardName(card.name, card.name_en);
  // Gegradete Karte: Verkaufswert (manuell/eBay) statt Rohpreis anzeigen
  const price = card.grade
    ? (card.manual_price || 0) > 0
      ? card.manual_price || 0
      : (card.ebay_sold || 0) > 0
        ? card.ebay_sold || 0
        : card.price_eur
    : card.price_eur;
  const avg30 = card.avg30 || 0;
  const hist30 = card.hist_pct_30d;
  const change = hist30 != null && Number.isFinite(hist30)
    ? hist30
    : card.grade ? 0 : avg30 > 0 ? ((price - avg30) / avg30) * 100 : 0;
  const absChange = hist30 != null && Number.isFinite(hist30)
    ? 100 + hist30 !== 0 ? (price * hist30) / (100 + hist30) : 0
    : card.grade ? 0 : avg30 > 0 ? price - avg30 : 0;
  const down = change < 0;
  const variantQty = (variants || []).reduce((n, v) => n + (v.quantity || 1), 0);
  const totalQty = (quantity || 1) + variantQty;
  const totalValue =
    price * (quantity || 1) +
    (variants || []).reduce((n, v) => n + (v.price_eur || 0) * (v.quantity || 1), 0);

  return (
    <div className="relative px-4 pb-5 pt-1" {...swipe}>
      <BackButton onClick={onBack} />

      <div className="mb-3">
        <h3 className="truncate text-center text-[19px] font-extrabold tracking-tight">{displayName}</h3>
      </div>

      <div className="relative flex justify-center pt-1">
        <div
          aria-hidden
          className="pointer-events-none absolute top-4 h-52 w-52 rounded-full bg-primary/20 blur-3xl"
        />
        <div className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={card.image_url}
            alt={displayName}
            className="w-56 rounded-2xl shadow-[0_28px_55px_-26px_rgba(0,0,0,0.55)] ring-1 ring-edge/50 sm:w-64"
          />
          {onToggleWishlist && (
            <button
              onClick={onToggleWishlist}
              aria-label={wishlisted ? tr("Von Wunschliste entfernen") : tr("Als Favorit merken")}
              className={`absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-black/70 shadow-lg backdrop-blur-sm transition active:scale-90 ${
                wishlisted ? 'text-red-500' : 'text-white'
              }`}
            >
              <Heart size={17} className={wishlisted ? 'fill-red-500 text-red-500' : ''} />
            </button>
          )}
        </div>
      </div>

      {/* Edition wählen (nur WotC-/e-Card-Sets) – beeinflusst den Graded-Preis */}
      {card.edition_possible && onEditionChange && (
        <div className="mt-2.5 flex justify-center gap-1.5">
          {(
            [
              ['1st', '1. Edition'],
              ['unlimited', 'Unlimitiert'],
            ] as const
          ).map(([code, label]) => (
            <button
              key={code}
              onClick={() => onEditionChange(code)}
              className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                (card.edition || '') === code
                  ? 'bg-primary text-background'
                  : 'bg-surface-light text-foreground/80'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {(() => {
        const vName = card.variant === 'normal' ? 'Normal' : card.variant === 'holo' ? 'Holo' : card.variant === 'reverse' ? 'Reverse Holo' : '';
        const bits = [
          card.number,
          card.set_name,
          card.edition === '1st'
            ? t('detail.firstEdition')
            : card.edition === 'unlimited'
            ? t('detail.unlimited')
            : '',
          vName,
          card.stamp === 'prerelease'
            ? 'Prerelease-Stempel'
            : card.stamp === 'staff'
              ? 'Staff-Stempel'
              : card.stamp === 'promo'
                ? 'Promo-Stempel'
                : '',
          card.sealed ? tr("Versiegelt") : '',
          card.grade,
        ].filter(Boolean) as string[];
        if (bits.length === 0) return null;
        return (
          <div className="mt-3 flex flex-wrap justify-center gap-1.5 px-2">
            {bits.map((b, i) =>
              i === bits.length - 1 && card.grade ? (
                <span key={`${b}-${i}`} className="scale-110 self-center">
                  <GradeBadge grade={b} />
                </span>
              ) : (
                <span key={`${b}-${i}`} className="chip">
                  {b}
                </span>
              ),
            )}
          </div>
        );
      })()}

      {/* Kaufpreis / Einkaufspreis je Karte – bearbeitbar */}
      <div className="mt-2.5 flex items-center justify-center gap-2 text-xs text-dim">
        <span>{t('detail.purchasePrice')}:</span>
        <div className="flex items-center gap-1 rounded-full border border-edge bg-surface-light px-2 py-1">
          <input
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0"
            value={pp}
            onChange={(e) => setPp(e.target.value)}
            onBlur={commitPp}
            onKeyDown={(e) => {
              if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
            }}
            placeholder="0,00"
            className="w-20 bg-transparent text-right text-xs font-bold tabular-nums text-foreground outline-none"
          />
          <span className="text-xs font-bold text-dim">€</span>
        </div>
      </div>

      {/* Gewinn/Verlust (Kaufpreis vs. Wert) */}
      {(() => {
        const ppVal = purchasePrice ?? card.purchase_price ?? 0;
        const cost = ppVal * (quantity || 1);
        if (cost <= 0) return null;
        const val = price * (quantity || 1);
        const gain = val - cost;
        const pct = cost > 0 ? (gain / cost) * 100 : 0;
        const up = gain >= 0;
        return (
          <div className={`mt-1 text-center text-xs font-bold tabular-nums ${up ? 'text-gain' : 'text-loss'}`}>
            G/V: {up ? '+' : '−'}{fmtEur(Math.abs(gain))} ({up ? '+' : '−'}
            {Math.abs(pct).toFixed(1).replace('.', ',')} %)
          </div>
        );
      })()}

      {/* Preis automatisch aktualisieren */}
      {onRefreshPrice && (
        <div className="mt-2 flex justify-center">
          <button
            onClick={doRefresh}
            disabled={refreshing}
            className="rounded-full bg-surface-light px-3 py-1 text-[11px] font-semibold text-primary transition disabled:opacity-50"
          >
            {refreshing ? 'Aktualisiere …' : '↻ Preis aktualisieren'}
          </button>
        </div>
      )}

      {variants && variants.length > 0 && (
        <div className="mt-4 panel p-3">
          <div className="mb-1 text-sm font-semibold text-dim">{t('detail.variants')}</div>
          {variants.map((v, i) => (
            <div key={i} className="flex items-center gap-3 border-t border-edge py-2">
              <span className="flex-1 text-sm">
                <span className="font-semibold text-foreground">
                  {(v.quantity || 1) > 1 ? `${v.quantity}× ` : ''}
                </span>
                {v.language === 'EN' ? tr("Englisch") : v.language === 'DE' ? tr("Deutsch") : v.language || '—'} ·{' '}
                {v.grade || 'ungraded'}
                {v.edition === '1st' ? ` · ${t('detail.firstEdition')}` : ''}
                {v.variant === 'normal' ? ' · Normal' : v.variant === 'holo' ? ' · Holo' : v.variant === 'reverse' ? ' · Reverse Holo' : ''}
              </span>
              <span className="text-sm font-bold">{v.price_eur > 0 ? fmtEur(v.price_eur) : '—'}</span>
            </div>
          ))}
        </div>
      )}

      <div className="mt-4 flex items-center justify-between">
        <span className="text-sm font-semibold text-dim">{tr("Preise")}</span>
        <span className="rounded bg-loss/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-loss">
          Live
        </span>
      </div>

      <div className="mt-2 panel p-4">
        <div className="flex items-center justify-between">
          <span className="text-sm text-dim">{t('detail.avg')}</span>
          <span className="text-xl font-bold">{price > 0 ? fmtEur(price) : '—'}</span>
        </div>
        {totalQty > 1 && (
          <div className="mt-3 flex items-center justify-between border-t border-edge pt-3">
            <span className="text-sm text-dim">{t('detail.total', { n: totalQty })}</span>
            <span className="text-lg font-bold">
              {totalValue > 0 ? fmtEur(totalValue) : '—'}
            </span>
          </div>
        )}
        <div className="mt-3 flex items-center justify-between">
          <span
            className={`rounded px-2 py-1 text-xs font-semibold ${
              down
                ? 'bg-loss/15 text-loss'
                : 'bg-gain/15 text-gain'
            }`}
          >
            {down ? '↓' : '↑'} {down ? '-' : '+'}
            {fmtEur(Math.abs(absChange))} ({change.toFixed(0)}%)
          </span>
          <span className="text-xs text-dim">{tr("letzte 30 Tage")}</span>
        </div>
      </div>

      <a
        href={cardmarketUrl(card)}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 flex items-center justify-between panel px-4 py-3 transition hover:border-primary/40 active:scale-[0.99]"
      >
        <span className="flex items-center gap-2.5 text-sm font-semibold">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-400/20 text-[10px] font-extrabold text-amber-400">
            CM
          </span>
          Cardmarket öffnen
        </span>
        <ExternalLink size={15} className="text-dim" />
      </a>

      <a
        href={(() => {
          const nm = (card.name_en || card.name || '').trim();
          const q = [nm, card.number].filter(Boolean).join(' ');
          return `https://www.ebay.de/sch/i.html?_nkw=${encodeURIComponent(q)}&LH_Sold=1&LH_Complete=1`;
        })()}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-2 flex items-center justify-between panel px-4 py-3 transition hover:border-primary/40 active:scale-[0.99]"
      >
        <span className="flex items-center gap-2.5 text-sm font-semibold">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-400/20 text-[10px] font-extrabold text-sky-400">
            eB
          </span>
          eBay-Verkäufe ansehen
        </span>
        <ExternalLink size={15} className="text-dim" />
      </a>

      {((card.price_normal || 0) > 0 ||
        (card.price_holo || 0) > 0 ||
        (card.price_reverse || 0) > 0 ||
        (card.price_de || 0) > 0 ||
        (card.price_en || 0) > 0) && (
        <div className="mt-4 panel p-3.5">
          <div className="text-sm font-semibold text-foreground">Preise nach Variante &amp; Sprache</div>
          <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
            {(() => {
              const pe = card.price_eur || 0;
              const rows: [string, number, boolean][] = [
                ['Normal', card.price_normal || 0, false],
                ['Holo', card.price_holo || 0, false],
                ['Reverse Holo', card.price_reverse || 0, false],
                ['🇩🇪 Deutsch', card.price_de || 0, false],
                ['🇬🇧 Englisch', card.price_en || 0, false],
              ];
              const out = rows.filter(([, v]) => v > 0);
              // Fehlt ein Sprachpreis: nur wenn eine Sprache bekannt ist, die andere mit ≈ zeigen.
              // Fehlen beide (z. B. JP-/CN-Karten), einmal allgemeinen Marktpreis statt zwei identischer Zeilen.
              const hasDe = (card.price_de || 0) > 0;
              const hasEn = (card.price_en || 0) > 0;
              if (pe > 0) {
                if (!hasDe && !hasEn) {
                  out.push([tr("Marktpreis (allgemein)"), pe, true]);
                } else {
                  if (!hasDe) out.push(['🇩🇪 Deutsch ≈', pe, true]);
                  if (!hasEn) out.push(['🇬🇧 Englisch ≈', pe, true]);
                }
              }
              return out.map(([k, v, approx]) => (
                <div key={String(k)} className="flex items-center justify-between gap-2 py-0.5">
                  <span className="text-dim">{k}</span>
                  <span
                    className={`font-bold tabular-nums ${approx ? 'text-foreground/75' : 'text-foreground'}`}
                    title={approx ? 'Kein sprachspezifisches Angebot – allgemeiner Marktpreis als Näherung' : undefined}
                  >
                    {fmtEur(Number(v))}
                  </span>
                </div>
              ));
            })()}
          </div>
          <div className="mt-2 border-t border-edge/70 pt-2 text-[10px] text-dim">
            Zustand: M/NM 100 % · EX 85 % · GD 70 % · LP 50 % · PL 30 % · PO 15 %
          </div>
        </div>
      )}

      {(card.price_source || (card.price_conf || 0) > 0) && (
        <div className="mt-4 panel p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-foreground">Preisquelle &amp; Belastbarkeit</span>
            {(() => {
              const gradedEstimate = !!card.grade && (card.manual_price || 0) > 0;
              const gradedNoSold = !!card.grade && !gradedEstimate && !((card.ebay_sold || 0) > 0);
              const conf = gradedEstimate
                ? Math.max(85, Math.round((card.price_conf || 0) * 100))
                : gradedNoSold
                  ? Math.min(55, Math.round((card.price_conf || 0) * 100))
                  : Math.round((card.price_conf || 0) * 100);
              const label = conf >= 80 ? 'hoch' : conf >= 60 ? 'mittel' : 'niedrig';
              const cls =
                conf >= 80
                  ? 'text-emerald-300 bg-emerald-500/15'
                  : conf >= 60
                    ? 'text-amber-300 bg-amber-400/15'
                    : 'text-rose-300 bg-rose-500/15';
              return (
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${cls}`}>
                  {conf > 0 ? `${conf} % · ${label}` : 'keine Daten'}
                </span>
              );
            })()}
          </div>
          <div className="mt-1.5 text-[11px] text-dim">
            Quelle:{' '}
            <span className="font-semibold text-foreground/85">
              {card.grade
                ? (card.manual_price || 0) > 0
                  ? 'PokeMarket – Graded-Schätzung'
                  : (card.ebay_sold || 0) > 0
                    ? 'eBay-Verkäufe (Graded)'
                    : 'Rohpreis-Näherung (kein Graded-Sold-Treffer)'
                : card.price_source === 'cardmarket'
                  ? 'Cardmarket (TCGdex)'
                  : card.price_source === 'cardtrader'
                    ? 'CardTrader-Listings / eBay-Fallback'
                    : card.price_source === 'ebay'
                      ? 'eBay-Verkäufe'
                      : 'keine belastbare Quelle'}
            </span>
          </div>
          {!!card.grade && (card.manual_price || 0) <= 0 && (card.ebay_sold || 0) > 0 && (
            <div className="mt-1 text-[11px] text-dim">
              Letzter eBay-Verkauf (Graded): <span className="font-semibold text-foreground/85">{fmtEur(card.ebay_sold || 0)}</span>
            </div>
          )}
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
            <div
              className={`h-full rounded-full ${
                (card.price_conf || 0) * 100 >= 80
                  ? 'bg-emerald-400'
                  : (card.price_conf || 0) * 100 >= 60
                    ? 'bg-amber-400'
                    : 'bg-rose-400'
              }`}
              style={{ width: `${Math.max(4, Math.round((card.price_conf || 0) * 100))}%` }}
            />
          </div>
          <div className="mt-1.5 text-[10px] leading-snug text-dim">
            Konfidenz aus Quelle, Verfügbarkeit von Zustands-/Sprach-/Variantenpreisen und Preishistorie.
            Cardmarket-Werte sind Markt-Trends, CardTrader-Werte Listings – kein garantierter Verkaufspreis.
            {!!card.grade && (card.manual_price || 0) > 0 && (
              <span className="block text-emerald-300/90">
                Gegradete Karte: PokeMarket-Schätzung für {card.grade} (USD in EUR umgerechnet).
              </span>
            )}
            {!!card.grade && (card.manual_price || 0) <= 0 && !((card.ebay_sold || 0) > 0) && (
              <span className="block text-amber-300/90">
                Für gegradete Karten liegt aktuell kein Graded-Preis vor – der Wert ist eine Näherung über den Rohkartenpreis.
              </span>
            )}
          </div>
          {card.price_checked_at && (
            <div className="mt-1 text-[10px] text-dim">Zuletzt geprüft: {card.price_checked_at}</div>
          )}
        </div>
      )}

      {onLocationChange && !card.wishlist && (
        <div className="mt-4 panel p-3.5">
          <div className="text-sm font-semibold text-foreground">Standort</div>
          <input
            defaultValue={card.location || ''}
            placeholder="z. B. Binder 1, Seite 3 / Box A"
            onBlur={(e) => {
              const v = e.target.value.trim();
              if (v !== (card.location || '')) onLocationChange(v);
            }}
            className="mt-2 w-full rounded-lg border border-edge bg-background px-2.5 py-1.5 text-sm outline-none focus:border-primary"
          />
          {onSlabChange && (
            <>
              <div className="mt-3 text-sm font-semibold text-foreground">Graded-Slab / Zertifikat</div>
              <div className="mt-2 flex gap-2">
                <input
                  defaultValue={card.grader || ''}
                  placeholder="PSA / CGC / BGS"
                  onBlur={(e) => onSlabChange(e.target.value.trim().toUpperCase(), card.cert_number || '')}
                  className="w-28 rounded-lg border border-edge bg-background px-2.5 py-1.5 text-sm outline-none focus:border-primary"
                />
                <input
                  defaultValue={card.cert_number || ''}
                  placeholder="Zertifikat-Nr."
                  onBlur={(e) => onSlabChange(card.grader || '', e.target.value.trim())}
                  className="min-w-0 flex-1 rounded-lg border border-edge bg-background px-2.5 py-1.5 text-sm outline-none focus:border-primary"
                />
              </div>
            </>
          )}
        </div>
      )}

      {card.card_id && <PriceCompare tcg="pokemon" cardId={card.card_id} />}

      {(wishlisted || onTargetPriceChange || onAlertPctChange) && (
        <div className="mt-4 panel p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-foreground">Preisalarm – Zielpreis (€)</span>
            {(() => {
              const tpv = targetPrice ?? card.target_price ?? 0;
              return tpv > 0 && price > 0 && price <= tpv ? (
                <span className="rounded-full bg-gain/15 px-2 py-0.5 text-[10px] font-bold text-gain">
                  Ziel erreicht ✓
                </span>
              ) : null;
            })()}
          </div>
          <div className="mt-2 flex items-center gap-2">
            <input
              value={tp}
              onChange={(e) => setTp(e.target.value)}
              onBlur={commitTp}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  commitTp();
                  (e.target as HTMLInputElement).blur();
                }
              }}
              inputMode="decimal"
              placeholder="z. B. 50,00"
              className="w-28 rounded-lg border border-edge bg-background px-2.5 py-1.5 text-sm outline-none focus:border-primary"
            />
            <span className="text-[11px] text-dim">
              Hinweis, sobald der Preis darunter fällt (in-App + Push)
            </span>
          </div>
          {(() => {
            const tpv = targetPrice ?? card.target_price ?? 0;
            return tpv > 0 && price > 0 && price <= tpv ? (
              <div className="mt-2 rounded-lg bg-gain/10 px-2.5 py-2 text-[11px] font-semibold text-gain">
                Ziel bereits erreicht: aktueller Wert {fmtEur(price)} liegt unter {fmtEur(tpv)} – erscheint
                sofort in der Hinweise-Glocke und im nächsten Push.
              </div>
            ) : null;
          })()}
          {onAlertPctChange && (
            <div className="mt-3 border-t border-edge/70 pt-3">
              <div className="text-[12px] font-semibold text-foreground">Nur bei prozentualer Änderung</div>
              <div className="mt-2 flex items-center gap-2">
                <input
                  value={ap}
                  onChange={(e) => setAp(e.target.value)}
                  onBlur={commitAp}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      commitAp();
                      (e.target as HTMLInputElement).blur();
                    }
                  }}
                  inputMode="decimal"
                  placeholder="z. B. 15"
                  className="w-24 rounded-lg border border-edge bg-background px-2.5 py-1.5 text-sm outline-none focus:border-primary"
                />
                <span className="text-[11px] text-dim">
                  % in 24 h – meldet diese Karte nur bei so starker Bewegung (0 = aus)
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {card.card_id && (
        <PriceChart cardId={card.card_id} language={language} value={card.price_eur} grade={card.grade} condition={condition} />
      )}

      {card.card_id && (
        <GradingMeta cardId={card.card_id} grade={card.grade} rawValue={card.price_eur} />
      )}

      {card.card_id && <CardInfoBox cardId={card.card_id} />}

      {onEdit ? (
        <button
          onClick={onEdit}
          className="mt-4 flex w-full items-center justify-between panel px-4 py-3 text-left transition active:scale-[0.99]"
        >
          <span className="text-sm font-semibold text-dim">{t('detail.quantity')}</span>
          <span className="flex items-center gap-1.5 text-lg font-bold">
            {quantity || 1}× <ChevronRight size={16} className="text-dim" />
          </span>
        </button>
      ) : (
        onQuantityChange && (
          <div className="mt-4 flex items-center justify-between panel px-4 py-2.5">
            <span className="text-sm font-semibold text-dim">{t('detail.quantity')}</span>
            <div className="flex items-center gap-3">
              <button
                onClick={() => onQuantityChange((quantity || 1) - 1)}
                aria-label="Anzahl verringern"
                className="h-9 w-9 rounded-full border border-edge bg-surface-light text-lg font-bold text-foreground"
              >
                −
              </button>
              <span className="w-8 text-center text-lg font-bold">{quantity || 1}×</span>
              <button
                onClick={() => onQuantityChange((quantity || 1) + 1)}
                aria-label="Anzahl erhöhen"
                className="h-9 w-9 rounded-full bg-primary text-lg font-bold text-background"
              >
                +
              </button>
            </div>
          </div>
        )
      )}

      {onLanguageChange && (
        <div className="mt-4 panel px-4 py-3">
          <div className="text-sm font-semibold text-dim">{t('settings.cardLang')}</div>
          <div className="mt-2 flex rounded-lg bg-surface-light p-1">
            <button
              onClick={() => onLanguageChange('DE')}
              className={`flex-1 rounded-md py-1.5 text-sm font-semibold ${
                (language || 'DE') === 'DE' ? 'bg-primary text-background' : 'text-dim'
              }`}
            >
              {t('settings.de')}
            </button>
            <button
              onClick={() => onLanguageChange('EN')}
              className={`flex-1 rounded-md py-1.5 text-sm font-semibold ${
                (language || 'DE') === 'EN' ? 'bg-primary text-background' : 'text-dim'
              }`}
            >
              {t('settings.en')}
            </button>
          </div>
        </div>
      )}

      {onGradeChange ? (
        <div className="mt-4 panel px-4 py-3.5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-dim">{tr("Grading")}</span>
            {card.grade ? (
              <span className="scale-110">
                <GradeBadge grade={card.grade} />
              </span>
            ) : (
              <span className="text-[11px] font-semibold text-dim">{tr("Ungraded")}</span>
            )}
          </div>
          <div className="mt-3">
            <GradePicker value={card.grade || ''} onChange={onGradeChange} allowUngraded />
          </div>
        </div>
      ) : (
        card.grade && (
          <div className="mt-4 flex items-center justify-between panel px-4 py-3">
            <span className="text-sm font-semibold text-dim">Grade</span>
            <span className="scale-110">
              <GradeBadge grade={card.grade} />
            </span>
          </div>
        )
      )}

      {onTradeFlagsChange && (
        <div className="mt-4 panel p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-foreground">
              {card.wishlist ? tr("Gesucht aufgeben") : tr("Verkauf & Tausch")}
            </span>
            {!!(card.for_sale || card.for_trade) && (
              <button
                onClick={() => onOpenTrade?.()}
                className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-bold text-primary active:scale-95"
              >
                in der Tauschbörse ansehen ›
              </button>
            )}
          </div>
          {card.wishlist ? (
            <div className="mt-2">
              <div className="text-[11px] leading-snug text-dim">
                Du suchst diese Karte – stelle sie als Gesucht in die Tauschbörse, damit andere Trainer sie dir anbieten können.
              </div>
              <button
                onClick={() =>
                  onSeekTrade?.({
                    card_id: card.card_id,
                    name: card.name,
                    set_name: card.set_name,
                    number: card.number,
                    image_url: card.image_url,
                    language: card.language,
                  })
                }
                className="mt-2.5 w-full rounded-full border border-sky-400/40 bg-sky-400/10 py-2 text-[12px] font-bold text-sky-300 active:scale-[0.98]"
              >
                🔍 Als Gesucht in die Tauschbörse
              </button>
            </div>
          ) : (
            <>
          <div className="mt-2 flex gap-2">
            <button
              onClick={() => {
                const turningOn = !card.for_sale;
                onTradeFlagsChange({ for_sale: turningOn ? 1 : 0 });
                if (turningOn) onOpenTrade?.();
              }}
              className={`flex-1 rounded-full border py-2 text-[12px] font-bold transition active:scale-[0.98] ${
                card.for_sale
                  ? 'border-gain/60 bg-gain/15 text-gain'
                  : 'border-white/10 bg-white/[0.05] text-dim'
              }`}
            >
              € Zum Verkauf
            </button>
            <button
              onClick={() => {
                const turningOn = !card.for_trade;
                onTradeFlagsChange({ for_trade: turningOn ? 1 : 0 });
                if (turningOn) onOpenTrade?.();
              }}
              className={`flex-1 rounded-full border py-2 text-[12px] font-bold transition active:scale-[0.98] ${
                card.for_trade
                  ? 'border-primary/60 bg-primary/15 text-primary'
                  : 'border-white/10 bg-white/[0.05] text-dim'
              }`}
            >
              ⇄ Zum Tausch
            </button>
          </div>
          {!!card.demand && card.demand > 0 && (
            <div className="mt-2 flex items-center gap-1.5 rounded-xl border border-amber-400/25 bg-amber-400/10 px-2.5 py-1.5 text-[10px] font-bold text-amber-300">
              <span>🔍</span>
              {card.demand} {card.demand === 1 ? 'Trainer sucht' : 'Trainer suchen'} diese Karte gerade
            </div>
          )}
          {!!card.for_sale && (
            <div className="mt-2.5 flex items-center gap-2">
              <span className="text-[11px] text-dim">{tr("Verkaufspreis (€)")}</span>
              <input
                key={`sp-${card.card_id}-${card.sale_price || 0}`}
                type="number"
                min={0}
                step="0.01"
                inputMode="decimal"
                defaultValue={card.sale_price ? String(card.sale_price).replace('.', ',') : ''}
                placeholder="z. B. 19,99"
                onBlur={(e) => {
                  const v = parseFloat(e.target.value.replace(',', '.'));
                  const n = Number.isFinite(v) && v > 0 ? v : 0;
                  if (n !== (card.sale_price || 0)) onTradeFlagsChange({ sale_price: n });
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                }}
                className="w-28 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[12px] font-bold outline-none placeholder:text-dim focus:border-primary/60"
              />
            </div>
          )}
            </>
          )}
        </div>
      )}

      {!!(card.sealed || card.sealed_promo) && (
        <div className="mt-4 flex items-center justify-between gap-3 panel px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="icon-badge h-8 w-8 shrink-0">
              <Package size={15} />
            </span>
            <div className="min-w-0">
              <div className="text-sm font-semibold">{tr("Versiegelt")}</div>
              <div className="text-[11px] text-dim">Originalverpackung (z. B. Promo-Folientüte)</div>
            </div>
          </div>
          {onSealedChange && (card.sealed || card.sealed_promo) ? (
            <button
              role="switch"
              aria-checked={!!card.sealed}
              aria-label={tr("Versiegelt")}
              onClick={() => onSealedChange(!card.sealed)}
              className={`relative h-7 w-12 shrink-0 rounded-full ring-1 ring-inset transition-colors ${
                card.sealed ? 'bg-primary/90 ring-primary/40' : 'bg-surface-light ring-edge'
              }`}
            >
              <span
                className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,0.35)] transition-all duration-200 ${
                  card.sealed ? 'left-[22px]' : 'left-0.5'
                }`}
              />
            </button>
          ) : (
            <span className="shrink-0 rounded-full bg-primary/15 px-2.5 py-1 text-[11px] font-bold text-primary">
              Versiegelt
            </span>
          )}
        </div>
      )}

      {onVariantChange && (() => {
        const opts = (card.variants || '')
          .split(',')
          .map((v) => v.trim())
          .filter(Boolean);
        const list = opts.length > 0 ? opts : ['normal', 'holo', 'reverse'];
        if (list.length < 2 && card.variant) return null;
        const label = (v: string) =>
          v === 'normal' ? 'Normal' : v === 'holo' ? 'Holo' : v === 'reverse' ? 'Reverse Holo' : v;
        return (
          <div className="mt-4 panel px-4 py-3">
            <div className="text-sm font-semibold text-dim">{tr("Druckvariante")}</div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {list.map((v) => (
                <button
                  key={v}
                  onClick={() => onVariantChange((card.variant || '') === v ? '' : v)}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-semibold ${
                    card.variant === v ? 'bg-primary text-background' : 'bg-surface-light text-dim'
                  }`}
                >
                  {label(v)}
                </button>
              ))}
            </div>
          </div>
        );
      })()}

      {onConditionChange && !card.grade && (
        <div className="mt-4 panel px-4 py-3">
          <div className="text-sm font-semibold text-dim">{t('detail.condition')}</div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {CONDITIONS.map(({ code, label }) => (
              <button
                key={code}
                onClick={() => onConditionChange(code)}
                title={label}
                className={`rounded-md px-2.5 py-1.5 text-xs font-semibold ${
                  (condition || 'NM') === code
                    ? 'bg-primary text-background'
                    : 'bg-surface-light text-dim'
                }`}
              >
                {code}
              </button>
            ))}
          </div>
        </div>
      )}

      {onAdd && (
        <button
          onClick={() => onAdd(card)}
          className="mt-4 w-full rounded-xl bg-primary py-3 text-base font-bold text-background"
        >
          {t('detail.add')}
        </button>
      )}
      {onSell && (
        <button
          onClick={onSell}
          className="mt-3 w-full rounded-xl border border-primary/40 py-3 text-base font-bold text-primary"
        >
          Verkauf erfassen
        </button>
      )}
      {onDelete && (
        <button
          onClick={onDelete}
          className="mt-3 w-full rounded-xl border border-loss/40 py-3 text-base font-bold text-loss"
        >
          {t('detail.delete')}
        </button>
      )}
    </div>
  );
}