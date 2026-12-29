'use client';

import { useState } from 'react';
import { Card, SortMode, TimeRange } from '@/types';
import { Heart } from 'lucide-react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { fmtEur, effectiveValue, imageUrl, cardGain, addSale, bulkCollection, updateCollectionItem } from '@/lib/api';
import SellSheet from '@/components/SellSheet';
import AddCardSheet from '@/components/AddCardSheet';
import CompareChart from '@/components/CompareChart';
import { useLanguage } from '@/lib/i18n';

function langName(l?: string) {
  if (l === 'EN') return 'Englisch';
  if (l === 'DE') return 'Deutsch';
  return l || '—';
}

function editionName(e?: string) {
  if (e === '1st') return '1. Edition';
  if (e === 'unlimited') return 'Unlimitiert';
  return '';
}

function variantName(v?: string) {
  if (v === 'normal') return 'Normal';
  if (v === 'holo') return 'Holo';
  if (v === 'reverse') return 'Reverse Holo';
  return '';
}
import CardDetail from '@/components/CardDetail';
import { type CardTileTrend } from '@/components/CardTile';
import CollectionTile from '@/components/CollectionTile';
import Sparkline from '@/components/Sparkline';
import ViewToggle from '@/components/ViewToggle';

const SORTS: { id: SortMode; labelKey: string }[] = [
{ id: 'value', labelKey: 'sort.value' },
{ id: 'gain', labelKey: 'sort.gain' },
{ id: 'roi', labelKey: 'sort.roi' },
{ id: 'name', labelKey: 'sort.name' },
{ id: 'new', labelKey: 'sort.new' },
];

export default function CollectionList({
  cards,
  sortMode,
  onSort,
  withDelete,
  onDelete,
  onQuantityChange,
  onLanguageChange,
  onConditionChange,
  onPurchasePriceChange,
  onRefreshPrice,
  wishlistIds,
  onToggleWishlist,
  onEditionChange,
  onGradeChange,
  onVariantChange,
  onReload,
  onTargetPriceChange,
  onSealedChange,
  onOpenTrade,
  onSeekTrade,
  timeRange,
}: {
  cards: Card[];
  sortMode: SortMode;
  onSort: (s: SortMode) => void;
  withDelete: boolean;
  onDelete: (id: number) => void;
  onQuantityChange: (id: number, qty: number) => void;
  onLanguageChange: (id: number, language: string) => void;
  onConditionChange: (id: number, condition: string) => void;
  onPurchasePriceChange?: (id: number, price: number) => void;
  onRefreshPrice?: (id: number) => Promise<void>;
  wishlistIds?: Set<string>;
  onToggleWishlist?: (c: Card) => void;
  onEditionChange?: (id: number, ed: string) => void;
  onGradeChange?: (id: number, grade: string) => void;
  onVariantChange?: (id: number, variant: string) => void;
  onReload?: () => void | Promise<void>;
  onTargetPriceChange?: (id: number, price: number) => void;
  onSealedChange?: (id: number, sealed: boolean) => void;
  onOpenTrade?: () => void;
  onSeekTrade?: (card: { card_id?: string; name: string; set_name?: string; number?: string; image_url?: string; language?: string }) => void;
  timeRange: TimeRange;
}) {
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);
  const [sellCard, setSellCard] = useState<Card | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [gradeFilter, setGradeFilter] = useState<'all' | 'graded' | 'raw'>('all');
  const [ppOnly, setPpOnly] = useState(false);
  const [editionOnly, setEditionOnly] = useState(false);
  const [stampOnly, setStampOnly] = useState(false);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const bulkPromptMoney = (field: 'purchase_price' | 'target_price', label: string) => {
    if (selectedIds.size === 0) return;
    const raw = window.prompt(`${label} für ${selectedIds.size} Karte(n) in € (leer = 0):`, '');
    if (raw === null) return;
    const v = Math.max(0, parseFloat(raw.replace(',', '.')) || 0);
    runBulk('update', { [field]: v });
  };

  const runBulk = async (action: 'update' | 'delete', patch?: Record<string, unknown>) => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    setBulkBusy(true);
    try {
      await bulkCollection(ids, action, patch);
      setSelectedIds(new Set());
      setConfirmBulkDelete(false);
      if (action === 'delete') setSelectMode(false);
      await onReload?.();
    } catch {
      /* ignore */
    } finally {
      setBulkBusy(false);
    }
  };
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('grid');
  const { cardName, t, tr } = useLanguage();

  if (selectedCard) {
    // Live-Daten aus der neu geladenen Liste (z. B. Graded-Preis nach Grade-Wechsel),
    // lokale UI-States (Menge, Sprache, Grading …) bleiben sofort sichtbar.
    const liveCard = cards.find((c) => c.id === selectedCard.id) || selectedCard;
    const variants = cards
      .filter((c) => c.card_id === liveCard.card_id && c.id !== liveCard.id)
      .map((v) => ({ ...v, price_eur: effectiveValue(v) }));
    return (
      <>
      <CardDetail
        card={{
          ...liveCard,
          sealed: selectedCard.sealed,
          grade: selectedCard.grade,
          variant: selectedCard.variant,
          language: selectedCard.language,
          condition: selectedCard.condition,
          quantity: selectedCard.quantity,
          purchase_price: selectedCard.purchase_price,
          edition: selectedCard.edition,
          stamp: selectedCard.stamp,
          price_eur: effectiveValue(liveCard),
        }}
        variants={variants}
        onBack={() => setSelectedCard(null)}
        quantity={selectedCard.quantity}
        onQuantityChange={(qty) => {
          onQuantityChange(selectedCard.id, qty);
          if (qty <= 0) {
            setSelectedCard(null);
          } else {
            setSelectedCard({ ...selectedCard, quantity: qty });
          }
        }}
        language={selectedCard.language}
        onLanguageChange={(lang) => {
          onLanguageChange(selectedCard.id, lang);
          setSelectedCard({ ...selectedCard, language: lang });
        }}
        condition={selectedCard.condition}
        onConditionChange={(cond) => {
          onConditionChange(selectedCard.id, cond);
          setSelectedCard({ ...selectedCard, condition: cond });
        }}
        purchasePrice={selectedCard.purchase_price}
        onPurchasePriceChange={(price) => {
          onPurchasePriceChange?.(selectedCard.id, price);
          setSelectedCard({ ...selectedCard, purchase_price: price });
        }}
        onRefreshPrice={async () => {
          await onRefreshPrice?.(selectedCard.id);
        }}
        onEditionChange={
          onEditionChange
            ? (ed) => {
                onEditionChange(selectedCard.id, ed);
                setSelectedCard({ ...selectedCard, edition: ed });
              }
            : undefined
        }
        onGradeChange={
          onGradeChange
            ? (g) => {
                onGradeChange(selectedCard.id, g);
                setSelectedCard({ ...selectedCard, grade: g });
              }
            : undefined
        }
        onVariantChange={
          onVariantChange
            ? (v) => {
                onVariantChange(selectedCard.id, v);
                setSelectedCard({ ...selectedCard, variant: v });
              }
            : undefined
        }
        onEdit={() => setEditOpen(true)}
        onSell={() => setSellCard(liveCard)}
        onSealedChange={
          onSealedChange
            ? (v) => {
                onSealedChange(selectedCard.id, v);
                setSelectedCard({ ...selectedCard, sealed: v ? 1 : 0 });
              }
            : undefined
        }
        onOpenTrade={onOpenTrade}
        onSeekTrade={onSeekTrade ? (c) => onSeekTrade(c) : undefined}
        onTradeFlagsChange={async (patch) => {
          const next = { ...selectedCard, ...patch };
          setSelectedCard(next);
          try {
            await updateCollectionItem(selectedCard.id, patch);
            await onReload?.();
          } catch (e) {
            console.error('Verkauf/Tausch speichern fehlgeschlagen:', e);
          }
        }}
        targetPrice={selectedCard.target_price}
        onTargetPriceChange={
          onTargetPriceChange
            ? (v) => {
                onTargetPriceChange(selectedCard.id, v);
                setSelectedCard({ ...selectedCard, target_price: v });
              }
            : undefined
        }
        onLocationChange={(v) => {
          updateCollectionItem(selectedCard.id, { location: v } as never).then(() => onReload?.()).catch(() => {});
          setSelectedCard({ ...selectedCard, location: v });
        }}
        onSlabChange={(grader, cert) => {
          updateCollectionItem(selectedCard.id, { grader, cert_number: cert } as never).then(() => onReload?.()).catch(() => {});
          setSelectedCard({ ...selectedCard, grader, cert_number: cert });
        }}
        onDelete={() => {
          onDelete(selectedCard.id);
          setSelectedCard(null);
        }}
      />
      {editOpen && (
        <AddCardSheet
          card={{
            id: liveCard.card_id || '',
            name: liveCard.name,
            name_en: liveCard.name_en,
            set_name: liveCard.set_name || '',
            number: liveCard.number || '',
            price_eur: effectiveValue(liveCard),
            price_usd: liveCard.price_usd || 0,
            avg7: liveCard.avg7 || 0,
            avg30: liveCard.avg30 || 0,
            image_url: liveCard.image_url,
            price_de: liveCard.price_de,
            price_en: liveCard.price_en,
            price_normal: liveCard.price_normal,
            price_holo: liveCard.price_holo,
            price_reverse: liveCard.price_reverse,
            variants: liveCard.variants,
            rarity: liveCard.rarity,
            edition_possible: liveCard.edition_possible,
            sealed_promo: liveCard.sealed_promo,
            lang: liveCard.language ? liveCard.language.toLowerCase() : undefined,
          }}
          mode="edit"
          initial={{
            language: liveCard.language || 'DE',
            condition: liveCard.condition || 'NM',
            quantity: liveCard.quantity || 1,
            grade: liveCard.grade || '',
            edition: liveCard.edition || '',
            variant: liveCard.variant || '',
            stamp: liveCard.stamp || '',
            purchasePrice: liveCard.purchase_price || 0,
            sealed: !!liveCard.sealed,
            wishlist: false,
          }}
          onClose={() => setEditOpen(false)}
          onConfirm={async (opts) => {
            try {
              await updateCollectionItem(liveCard.id, {
                language: opts.language,
                condition: opts.condition,
                quantity: opts.quantity,
                grade: opts.grade,
                edition: opts.edition,
                variant: opts.variant,
                stamp: opts.stamp || '',
                purchase_price: opts.purchasePrice,
                sealed: opts.sealed ? 1 : 0,
              });
              setSelectedCard({
                ...liveCard,
                language: opts.language,
                condition: opts.condition,
                quantity: opts.quantity,
                grade: opts.grade,
                edition: opts.edition,
                variant: opts.variant,
                stamp: opts.stamp || '',
                purchase_price: opts.purchasePrice,
                sealed: opts.sealed ? 1 : 0,
              });
              await onReload?.();
            } catch (e) {
              console.error('Karte bearbeiten fehlgeschlagen:', e);
            } finally {
              setEditOpen(false);
            }
          }}
        />
      )}
      {sellCard && (
        <SellSheet
          card={sellCard}
          onClose={() => setSellCard(null)}
          onConfirm={async (opts) => {
            await addSale({ collection_id: sellCard.id, quantity: opts.quantity, sale_price: opts.sale_price, fees: opts.fees, sold_at: opts.sold_at, note: opts.note });
            setSellCard(null);
            setSelectedCard(null);
            await onReload?.();
          }}
        />
      )}
      </>
    );
  }

  const visible = cards.filter((c) => {
    if (gradeFilter === 'graded' && !c.grade) return false;
    if (gradeFilter === 'raw' && c.grade) return false;
    if (ppOnly && !((c.purchase_price || 0) > 0)) return false;
    if (editionOnly && c.edition !== '1st') return false;
    if (stampOnly && !c.stamp) return false;
    return true;
  });
  const sorted = [...visible].sort((a, b) => {
    if (sortMode === 'value') return effectiveValue(b) - effectiveValue(a);
    if (sortMode === 'gain') {
      const gb = cardGain(b)?.gain ?? -Infinity;
      const ga = cardGain(a)?.gain ?? -Infinity;
      return gb - ga;
    }
    if (sortMode === 'roi') {
      const pb = cardGain(b)?.pct ?? -Infinity;
      const pa = cardGain(a)?.pct ?? -Infinity;
      return pb - pa;
    }
    if (sortMode === 'alarm') {
      const gap = (c: Card) => {
        const t = c.target_price || 0; const p = effectiveValue(c);
        if (t <= 0 || p <= 0) return -Infinity;
        return (p - t) / t;
      };
      const gb = gap(b), ga = gap(a);
      if (ga === -Infinity && gb === -Infinity) return 0;
      return gb - ga;
    }
    if (sortMode === 'name') return (a.name || '').localeCompare(b.name || '');
    return b.id - a.id;
  });

  // Jede Variante (Sprache/Zustand/Grade) separat anzeigen — nur exakt gleiche Karten bündeln
  const grouped = (() => {
    const map = new Map<string, Card[]>();
    for (const c of sorted) {
      const key = `${c.card_id}|${c.language || ''}|${c.condition || ''}|${c.grade || ''}|${c.edition || ''}|${c.variant || ''}|${c.sealed || 0}`;
      const arr = map.get(key) || [];
      arr.push(c);
      map.set(key, arr);
    }
    return Array.from(map.entries());
  })();

  if (!cards.length) {
    return (
      <div className="px-5 py-10 text-center text-[15px] text-dim">
        Noch keine Karten.
      </div>
    );
  }

  const renderCard = (c: Card) => {
    const p = effectiveValue(c);
    const priceText = p > 0 ? fmtEur(p) : '—';
    const title = c.number
      ? `${cardName(c.name, c.name_en)} | ${c.number}`
      : cardName(c.name, c.name_en);
    let trend: CardTileTrend | null = null;
    const histPct = timeRange === '7D' ? c.hist_pct_7d : timeRange === '1M' ? c.hist_pct_30d : null;
    if (histPct != null && Number.isFinite(histPct) && p > 0) {
      const pct = histPct;
      const abs = 100 + pct !== 0 ? (p * pct) / (100 + pct) : 0;
      if (pct > 1) trend = { cls: 'up', text: `↗ +${fmtEur(abs)} (+${pct.toFixed(0)}%)` };
      else if (pct < -1) trend = { cls: 'down', text: `↘ ${fmtEur(abs)} (${pct.toFixed(0)}%)` };
      else trend = { cls: 'flat', text: '→ 0%' };
    }
    const variant = (c.grade
      ? [c.grade, c.language]
      : [c.language, c.condition]
    )
      .concat(c.edition === '1st' ? ['1. Edition'] : [])
      .concat(c.variant ? [variantName(c.variant)] : [])
      .concat(c.sealed ? [tr("Versiegelt")] : [])
      .filter(Boolean)
      .join(' · ');
    const details = variant ? (c.set_name ? `${variant} · ${c.set_name}` : variant) : c.set_name || '';
    const spark = [c.avg30, c.avg7, p].filter((v) => v > 0);
    return { priceText, title, trend, details, spark };
  };

  return (
    <div>
      {withDelete && (
        <div className="flex items-center justify-between gap-2 px-5 pt-2">
          <div className="flex gap-1.5">
            {SORTS.map(({ id, labelKey }) => (
              <button
                key={id}
                onClick={() => onSort(id)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                  sortMode === id
                    ? 'border-surface-light bg-surface-light text-foreground'
                    : 'border-edge text-dim'
                }`}
              >
                {t(labelKey)}
              </button>
            ))}
          </div>
          <ViewToggle view={viewMode} onChange={setViewMode} />
        </div>
      )}
      {withDelete && cards.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5 px-5">
          {(
            [
              ['all', 'Alle'],
              ['graded', 'Gegradet'],
              ['raw', 'Roh'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setGradeFilter(id)}
              className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                gradeFilter === id ? 'bg-primary text-background' : 'bg-surface-light text-dim'
              }`}
            >
              {label}
            </button>
          ))}
          <button
            onClick={() => setPpOnly((v) => !v)}
            className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
              ppOnly ? 'bg-primary text-background' : 'bg-surface-light text-dim'
            }`}
          >
            mit Kaufpreis
          </button>
          <button
            onClick={() => setEditionOnly((v) => !v)}
            className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
              editionOnly ? 'bg-primary text-background' : 'bg-surface-light text-dim'
            }`}
          >
            1. Edition
          </button>
          <button
            onClick={() => setStampOnly((v) => !v)}
            className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
              stampOnly ? 'bg-primary text-background' : 'bg-surface-light text-dim'
            }`}
          >
            Stempel
          </button>
          <button
            onClick={() => {
              setSelectMode((v) => !v);
              setSelectedIds(new Set());
              setConfirmBulkDelete(false);
            }}
            className={`ml-auto rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
              selectMode ? 'bg-primary text-background' : 'border border-edge bg-surface text-dim'
            }`}
          >
            {selectMode ? 'Fertig' : tr("Auswählen")}
          </button>
        </div>
      )}
      {selectMode && (
        <div className="mx-4 mb-2 mt-2 rounded-2xl border border-primary/30 bg-surface p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold">{selectedIds.size} ausgewählt</span>
            <span className="text-[10px] text-dim">{tr("Tippen zum Aus-/Abwählen")}</span>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <button
              disabled={bulkBusy || selectedIds.size === 0}
              onClick={() => runBulk('update', { wishlist: 1 })}
              className="rounded-lg bg-surface-light px-2.5 py-1.5 text-[11px] font-bold text-foreground disabled:opacity-40"
            >
              ☆ Wunschliste
            </button>
            <button
              disabled={bulkBusy || selectedIds.size === 0}
              onClick={() => runBulk('update', { wishlist: 0 })}
              className="rounded-lg bg-surface-light px-2.5 py-1.5 text-[11px] font-bold text-foreground disabled:opacity-40"
            >
              ★ Kein Wunsch
            </button>
            <button
              disabled={bulkBusy || selectedIds.size === 0}
              onClick={() => runBulk('update', { language: 'DE' })}
              className="rounded-lg bg-surface-light px-2.5 py-1.5 text-[11px] font-bold text-foreground disabled:opacity-40"
            >
              🇩🇪 DE
            </button>
            <button
              disabled={bulkBusy || selectedIds.size === 0}
              onClick={() => runBulk('update', { language: 'EN' })}
              className="rounded-lg bg-surface-light px-2.5 py-1.5 text-[11px] font-bold text-foreground disabled:opacity-40"
            >
              🇬🇧 EN
            </button>
            <button
              disabled={bulkBusy || selectedIds.size === 0}
              onClick={() => runBulk('update', { for_sale: 1 })}
              className="rounded-lg bg-gain/15 px-2.5 py-1.5 text-[11px] font-bold text-gain disabled:opacity-40"
            >
              € Verkauf
            </button>
            <button
              disabled={bulkBusy || selectedIds.size === 0}
              onClick={() => runBulk('update', { for_sale: 0 })}
              className="rounded-lg bg-surface-light px-2.5 py-1.5 text-[11px] font-bold text-dim disabled:opacity-40"
            >
              € aus
            </button>
            <button
              disabled={bulkBusy || selectedIds.size === 0}
              onClick={() => runBulk('update', { for_trade: 1 })}
              className="rounded-lg bg-primary/15 px-2.5 py-1.5 text-[11px] font-bold text-primary disabled:opacity-40"
            >
              ⇄ Tausch
            </button>
            <button
              disabled={bulkBusy || selectedIds.size === 0}
              onClick={() => runBulk('update', { for_trade: 0 })}
              className="rounded-lg bg-surface-light px-2.5 py-1.5 text-[11px] font-bold text-dim disabled:opacity-40"
            >
              ⇄ aus
            </button>
            {(
              [
                ['NM', 'Zustand NM'],
                ['EX', 'EX'],
                ['GD', 'GD'],
                ['LP', 'LP'],
              ] as const
            ).map(([cond, label]) => (
              <button
                key={cond}
                disabled={bulkBusy || selectedIds.size === 0}
                onClick={() => runBulk('update', { condition: cond })}
                className="rounded-lg bg-surface-light px-2.5 py-1.5 text-[11px] font-bold text-foreground disabled:opacity-40"
              >
                {label}
              </button>
            ))}
            {(
              [
                ['normal', 'Normal'],
                ['holo', 'Holo'],
                ['reverse', 'Reverse'],
              ] as const
            ).map(([v, label]) => (
              <button
                key={v}
                disabled={bulkBusy || selectedIds.size === 0}
                onClick={() => runBulk('update', { variant: v })}
                className="rounded-lg bg-surface-light px-2.5 py-1.5 text-[11px] font-bold text-foreground disabled:opacity-40"
              >
                {label}
              </button>
            ))}
            <button
              disabled={bulkBusy || selectedIds.size === 0}
              onClick={() => bulkPromptMoney('purchase_price', 'Kaufpreis')}
              className="rounded-lg bg-surface-light px-2.5 py-1.5 text-[11px] font-bold text-foreground disabled:opacity-40"
            >
              Kaufpreis…
            </button>
            <button
              disabled={bulkBusy || selectedIds.size === 0}
              onClick={() => bulkPromptMoney('target_price', 'Zielpreis')}
              className="rounded-lg bg-surface-light px-2.5 py-1.5 text-[11px] font-bold text-foreground disabled:opacity-40"
            >
              Zielpreis…
            </button>
            <button
              disabled={bulkBusy || selectedIds.size === 0}
              onClick={() => runBulk('update', { grade: '' })}
              className="rounded-lg bg-surface-light px-2.5 py-1.5 text-[11px] font-bold text-foreground disabled:opacity-40"
            >
              Grading entfernen
            </button>
            <button
              disabled={selectedIds.size < 2 || selectedIds.size > 3}
              onClick={() => setCompareOpen(true)}
              className="rounded-lg bg-primary/15 px-2.5 py-1.5 text-[11px] font-bold text-primary disabled:opacity-40"
            >
              Verlauf vergleichen (2–3)
            </button>
            {confirmBulkDelete ? (
              <span className="flex items-center gap-1">
                <button
                  disabled={bulkBusy}
                  onClick={() => runBulk('delete')}
                  className="rounded-lg bg-loss/20 px-2.5 py-1.5 text-[11px] font-bold text-loss"
                >
                  Wirklich löschen ({selectedIds.size})
                </button>
                <button
                  onClick={() => setConfirmBulkDelete(false)}
                  className="rounded-lg bg-surface-light px-2.5 py-1.5 text-[11px] font-bold text-dim"
                >
                  Nein
                </button>
              </span>
            ) : (
              <button
                disabled={bulkBusy || selectedIds.size === 0}
                onClick={() => setConfirmBulkDelete(true)}
                className="rounded-lg bg-loss/15 px-2.5 py-1.5 text-[11px] font-bold text-loss disabled:opacity-40"
              >
                Löschen
              </button>
            )}
          </div>
        </div>
      )}

      {viewMode === 'grid' ? (
        <div className="grid grid-cols-3 gap-2.5 px-4 pb-5 pt-3 sm:grid-cols-4 md:grid-cols-5">
          {sorted.map((c) => {
            const r = renderCard(c);
            const sel = selectedIds.has(c.id);
            return (
              <div
                key={c.id}
                className={`relative ${sel ? 'rounded-2xl ring-2 ring-primary' : ''}`}
              >
                <CollectionTile
                  name={cardName(c.name, c.name_en)}
                  image_url={c.image_url || (c.card_id ? imageUrl(c.card_id) : undefined)}
                  language={c.language}
                  priceText={r.priceText}
                  badge={c.quantity > 1 ? `${c.quantity}×` : undefined}
                  grade={c.grade || undefined}
                  condition={c.condition || undefined}
                  sealed={!!c.sealed}
                  tradeBadge={
                    c.for_sale && c.for_trade ? '€ · ⇄' : c.for_sale ? '€' : c.for_trade ? '⇄' : undefined
                  }
                  demand={c.demand}
                  priceConfidence={{ source: c.price_source, conf: c.price_conf, checked: c.price_checked_at }}
                  onClick={() => (selectMode ? toggleSelect(c.id) : setSelectedCard(c))}
                  wishlisted={!!c.card_id && !!wishlistIds?.has(c.card_id)}
                  onToggleWishlist={
                    !selectMode && onToggleWishlist ? () => onToggleWishlist(c) : undefined
                  }
                />
                {selectMode && (
                  <span
                    className={`pointer-events-none absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-extrabold ${
                      sel ? 'bg-primary text-background' : 'border border-white/50 bg-black/40 text-white/80'
                    }`}
                  >
                    {sel ? '✓' : ''}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="px-4 pb-5 pt-2">
          {grouped.map(([key, group]) => {
            const main = group[0];
            const r = renderCard(main);
            const total = group.reduce((n, c) => n + effectiveValue(c) * (c.quantity || 1), 0);
            const totalQty = group.reduce((n, c) => n + (c.quantity || 1), 0);
            const multi = group.length > 1;
            const showBreakdown = multi;
            return (
              <div key={key} className="mb-2.5 rounded-2xl border border-edge bg-surface transition hover:border-primary/30">
                <div
                  onClick={() =>
                    selectMode
                      ? group.forEach((g) => toggleSelect(g.id))
                      : setSelectedCard(main)
                  }
                  className={`flex cursor-pointer items-center gap-3 px-3.5 py-3 transition active:bg-surface-light/40 ${
                    selectMode && group.some((g) => selectedIds.has(g.id)) ? 'bg-primary/10' : ''
                  }`}
                >
                  {(main.image_url || main.card_id) && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={main.image_url || imageUrl(main.card_id || '')}
                      alt={cardName(main.name, main.name_en)}
                      loading="lazy"
                      className="h-[64px] w-[46px] shrink-0 rounded-md bg-background object-contain shadow-md"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[17px] font-bold">{total > 0 ? fmtEur(total) : '—'}</span>
                      {r.trend && (
                        <span
                          className={`inline-flex items-center gap-0.5 rounded-lg px-2 py-0.5 text-[11px] font-bold num ${
                            r.trend.cls === 'up'
                              ? 'bg-gain/15 text-gain'
                              : r.trend.cls === 'down'
                                ? 'bg-loss/15 text-loss'
                                : 'bg-surface-light text-dim'
                          }`}
                        >
                          {r.trend.cls === 'up' ? (
                            <ArrowUpRight size={11} />
                          ) : r.trend.cls === 'down' ? (
                            <ArrowDownRight size={11} />
                          ) : null}
                          {r.trend.text.replace(/^[↗↘→]\s*/, '')}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex items-center gap-2">
                      <span className="truncate text-sm text-dim">{r.title}</span>
                      {totalQty > 1 && (
                        <span className="shrink-0 rounded bg-primary/15 px-1.5 py-0.5 text-[11px] font-bold text-primary">
                          {totalQty}×
                        </span>
                      )}
                    </div>
                    {r.details && (
                      <div className="mt-1 text-[11px] text-dim">{r.details}</div>
                    )}
                    {r.spark.length >= 2 && (
                      <div className="mt-1.5">
                        <Sparkline points={r.spark} width="100%" height={16} />
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {onToggleWishlist && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleWishlist(main);
                        }}
                        aria-label={
                          !!main.card_id && !!wishlistIds?.has(main.card_id)
                            ? tr("Von Wunschliste entfernen")
                            : 'Zur Wunschliste'
                        }
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-surface-light"
                      >
                        <Heart
                          size={14}
                          className={
                            !!main.card_id && !!wishlistIds?.has(main.card_id)
                              ? 'fill-red-500 text-red-500'
                              : 'text-dim'
                          }
                        />
                      </button>
                    )}

                  </div>
                </div>
                {showBreakdown && (
                  <div className="border-t border-edge">
                    {group.map((c) => (
                      <div
                        key={c.id}
                        onClick={() => (selectMode ? toggleSelect(c.id) : setSelectedCard(c))}
                        className={`flex cursor-pointer items-center gap-3 px-3.5 py-2 ${
                          selectMode && selectedIds.has(c.id) ? 'bg-primary/10' : ''
                        }`}
                      >
                        <span className="flex-1 truncate text-sm text-dim">
                          <span className="font-semibold text-foreground">
                            {c.quantity > 1 ? `${c.quantity}× ` : ''}
                          </span>
                          {c.language === 'EN' ? '🇬🇧' : c.language === 'DE' ? '🇩🇪' : ''} {langName(c.language)} · {c.grade || 'ungraded'}
                          {c.edition ? ` · ${editionName(c.edition)}` : ''}
                          {c.stamp === 'prerelease'
                            ? ' · Prerelease-Stempel'
                            : c.stamp === 'staff'
                              ? ' · Staff-Stempel'
                              : c.stamp === 'promo'
                                ? ' · Promo-Stempel'
                                : ''}
                          {c.variant ? ` · ${variantName(c.variant)}` : ''}
                          {c.sealed ? ' · versiegelt' : ''}
                        </span>
                        <span className="shrink-0 text-sm font-bold">
                          {effectiveValue(c) > 0 ? fmtEur(effectiveValue(c)) : '—'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {compareOpen && (
        <CompareChart
          cards={cards.filter((c) => selectedIds.has(c.id) && !!c.card_id).slice(0, 3)}
          onClose={() => setCompareOpen(false)}
        />
      )}
    </div>
  );
}
