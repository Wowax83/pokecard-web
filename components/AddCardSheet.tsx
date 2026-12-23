'use client';

import { useState } from 'react';
import { X, Minus, Plus, Heart } from 'lucide-react';
import { SearchResult } from '@/types';
import { fmtEur } from '@/lib/api';
import { useLanguage } from '@/lib/i18n';

const CONDITIONS = [
  { code: 'M', label: 'Mint', color: '#34c48c' },
  { code: 'NM', label: 'Near Mint', color: '#34c4a4' },
  { code: 'EX', label: 'Excellent', color: '#5ac8fa' },
  { code: 'GD', label: 'Good', color: '#d4b33a' },
  { code: 'LP', label: 'Light Played', color: '#e0903c' },
  { code: 'PL', label: 'Played', color: '#e07a45' },
  { code: 'PO', label: 'Poor', color: '#e5484d' },
];

const COMPANIES = ['PSA', 'BGS', 'CGC', 'ACE', 'GSG', 'AOG'];
// Halbe Noten nur bei Firmen, die sie vergeben (PSA bewertet nur ganzzahlig 1–10)
const HALF_GRADE_COMPANIES = ['BGS', 'CGC', 'ACE', 'GSG', 'AOG'];

export interface AddCardOptions {
  language: string;
  condition: string;
  quantity: number;
  grade: string; // "PSA 10" oder "" (ungraded)
  edition: string; // "1st" | "unlimited" | "" (Set ohne 1st-Edition-Auflage)
  variant: string; // "normal" | "holo" | "reverse" | ""
  purchasePrice: number; // 0 = kein Einkaufspreis erfasst
  wishlist: boolean;
}

const VARIANT_LABEL: Record<string, string> = {
  normal: 'Normal',
  holo: 'Holo',
  reverse: 'Reverse Holo',
};

function Label({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-dim">
      {children}
    </div>
  );
}

const EXTRA_LANGS: Record<string, { code: string; flag: string; label: string }> = {
  ja: { code: 'JP', flag: '🇯🇵', label: 'Japanisch' },
  ko: { code: 'KR', flag: '🇰🇷', label: 'Koreanisch' },
  'zh-cn': { code: 'CN', flag: '🇨🇳', label: 'Chinesisch' },
  'zh-tw': { code: 'TW', flag: '🇹🇼', label: 'Taiwanesisch' },
};
const LANG_LABEL: Record<string, string> = {
  DE: 'Deutsch',
  EN: 'Englisch',
  JP: 'Japanisch',
  KR: 'Koreanisch',
  CN: 'Chinesisch',
  TW: 'Taiwanesisch',
};

function parseHintGrade(g?: string): { company: string; num: number } | null {
  if (!g) return null;
  const parts = g.trim().split(/\s+/);
  if (parts.length < 2) return null;
  const company = COMPANIES.includes(parts[0]) ? parts[0] : 'PSA';
  const num = parseFloat(parts.slice(1).join('').replace(',', '.'));
  if (!isFinite(num) || num < 1 || num > 10) return null;
  return { company, num: Math.round(num * 2) / 2 };
}

export default function AddCardSheet({
  card,
  onClose,
  onConfirm,
}: {
  card: SearchResult;
  onClose: () => void;
  onConfirm: (opts: AddCardOptions) => void;
}) {
  const { t, cardName } = useLanguage();
  const hints = card.scan_hints || {};
  const [imgOk, setImgOk] = useState(true);
  const hintGrade = parseHintGrade(hints.grade);
  const hintCompany =
    hints.grade_company && COMPANIES.includes(hints.grade_company) ? hints.grade_company : undefined;
  const [lang, setLang] = useState(
    hints.language === 'EN' ? 'EN' : hints.language && hints.language !== 'DE' ? hints.language : 'DE',
  );
  const extraLang = card.lang ? EXTRA_LANGS[card.lang] : undefined;
  const [cond, setCond] = useState('NM');
  const [qty, setQty] = useState(1);
  const [graded, setGraded] = useState(!!(hintGrade || hintCompany));
  const [company, setCompany] = useState(hintGrade?.company || hintCompany || 'PSA');
  const [gradeNum, setGradeNum] = useState<number>(hintGrade?.num || 10); // halbe Noten (9.5) erlaubt
  const [wishlist, setWishlist] = useState(false);
  const [purchaseMode, setPurchaseMode] = useState<'market' | 'manual'>('market');
  const [manualPrice, setManualPrice] = useState('');
  const editionPossible = !!card.edition_possible;
  const [edition, setEdition] = useState(hints.first_edition && editionPossible ? '1st' : 'unlimited');
  // Druckvarianten laut TCGdex (z. B. "normal,holo,reverse") – Schalter nur bei >1 Option
  const variantOpts = (card.variants || '')
    .split(',')
    .map((v) => v.trim())
    .filter((v) => v in VARIANT_LABEL);
  const [variant, setVariant] = useState(
    hints.variant && variantOpts.includes(hints.variant)
      ? hints.variant
      : variantOpts.length === 1
        ? variantOpts[0]
        : '',
  );
  const hintParts = [
    hints.language ? LANG_LABEL[hints.language] || hints.language : '',
    hints.variant ? VARIANT_LABEL[hints.variant] || hints.variant : '',
    hints.first_edition ? t('detail.firstEdition') : '',
    hints.grade
      ? hints.grade.replace('.', ',')
      : hintCompany
        ? `${hintCompany} (Note?)`
        : '',
  ].filter(Boolean);

  const step = HALF_GRADE_COMPANIES.includes(company) ? 0.5 : 1;
  const changeGrade = (dir: 1 | -1) =>
    setGradeNum((n) => Math.min(10, Math.max(1, Math.round((n + dir * step) * 2) / 2)));
  const gradeNumStr = gradeNum % 1 === 0 ? String(gradeNum) : gradeNum.toFixed(1);
  const grade = graded ? `${company} ${gradeNumStr}` : '';
  // Marktwert: gewählte Druckvariante (Normal/Holo/Reverse) geht vor,
  // sonst sprachspezifischer Preis, sonst price_eur
  const variantPrice =
    variant === 'normal'
      ? card.price_normal || 0
      : variant === 'holo'
        ? card.price_holo || 0
        : variant === 'reverse'
          ? card.price_reverse || 0
          : 0;
  const marketPrice =
    variantPrice > 0
      ? variantPrice
      : lang === 'EN' && (card.price_en || 0) > 0
        ? card.price_en || 0
        : lang === 'DE' && (card.price_de || 0) > 0
          ? card.price_de || 0
          : card.price_eur || 0;
  const parsedManual = parseFloat(manualPrice.replace(',', '.')) || 0;
  const purchasePrice = purchaseMode === 'manual' && parsedManual > 0 ? parsedManual : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 md:items-center"
      onClick={onClose}
    >
      <div
        className="sheet-in max-h-[88vh] w-full max-w-md overflow-y-auto rounded-t-3xl border-t border-edge bg-background px-5 pb-7 pt-3 md:max-h-[82vh] md:rounded-3xl md:border"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-edge" />

        {/* Header: Bild + Titel + Kartenname + Schließen */}
        <div className="mb-5 flex items-start gap-3">
          {card.image_url && imgOk && (
            <div className="relative shrink-0">
              <img
                src={card.image_url}
                alt={card.name}
                onError={() => setImgOk(false)}
                className="h-24 w-[74px] rounded-lg border border-edge bg-surface object-cover"
              />
              {/* Herz oben rechts: Wunschliste markieren */}
              <button
                type="button"
                onClick={() => setWishlist((v) => !v)}
                aria-label={wishlist ? 'Von Wunschliste entfernen' : 'Zur Wunschliste'}
                className={`absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full border border-edge bg-background/95 shadow-md transition active:scale-90 ${
                  wishlist ? 'text-red-500' : 'text-dim'
                }`}
              >
                <Heart size={13} className={wishlist ? 'fill-red-500 text-red-500' : ''} />
              </button>
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="text-[18px] font-bold leading-tight">
              {wishlist ? t('add.wishlistToggle') : t('add.toCollection')}
            </div>
            <div className="mt-0.5 truncate text-sm font-semibold text-foreground">
              {cardName(card.name, card.name_en)}
            </div>
            {(card.set_name || card.number) && (
              <div className="truncate text-[12px] text-dim">
                {card.set_name}
                {card.number ? ` · #${card.number}` : ''}
              </div>
            )}
            {hintParts.length > 0 && (
              <div className="mt-1 text-[11px] font-semibold text-primary">
                Erkannt: {hintParts.join(' · ')}
              </div>
            )}
          </div>
          <button
            onClick={onClose}
            aria-label="Schließen"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-light text-dim transition-colors hover:text-foreground"
          >
            <X size={17} />
          </button>
        </div>

        {/* VERSION (1. Edition / Unlimitiert) — nur bei WotC-/e-Card-Sets */}
        {editionPossible && (
          <div className="mb-5">
            <Label>{t('add.version')}</Label>
            <div className="flex gap-2">
              <button
                onClick={() => setEdition('unlimited')}
                className={`flex-1 rounded-full border py-2.5 text-sm font-semibold transition-colors ${
                  edition === 'unlimited'
                    ? 'border-primary bg-primary/10 text-foreground'
                    : 'border-edge bg-surface text-dim'
                }`}
              >
                {t('detail.unlimited')}
              </button>
              <button
                onClick={() => setEdition('1st')}
                className={`flex-1 rounded-full border py-2.5 text-sm font-semibold transition-colors ${
                  edition === '1st'
                    ? 'border-primary bg-primary/10 text-foreground'
                    : 'border-edge bg-surface text-dim'
                }`}
              >
                {t('detail.firstEdition')}
              </button>
            </div>
          </div>
        )}

        {/* ANZAHL */}
        <div className="mb-5">
          <Label>{t('add.quantity')}</Label>
          <div className="flex items-center justify-center gap-3">
            <button
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              aria-label="Anzahl verringern"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-surface-light text-foreground transition active:scale-95"
            >
              <Minus size={18} />
            </button>
            <div className="flex h-11 w-20 items-center justify-center rounded-full bg-surface text-lg font-bold tabular-nums">
              {qty}
            </div>
            <button
              onClick={() => setQty((q) => q + 1)}
              aria-label="Anzahl erhöhen"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-surface-light text-foreground transition active:scale-95"
            >
              <Plus size={18} />
            </button>
          </div>
        </div>

        {/* SPRACHE */}
        <div className="mb-5">
          <Label>{t('add.language')}</Label>
          <div className="flex gap-2">
            <button
              onClick={() => setLang('DE')}
              className={`flex-1 rounded-full border py-2.5 text-sm font-semibold transition-colors ${
                lang === 'DE'
                  ? 'border-primary bg-primary/10 text-foreground'
                  : 'border-edge bg-surface text-dim'
              }`}
            >
              🇩🇪 {t('settings.de')}
            </button>
            <button
              onClick={() => setLang('EN')}
              className={`flex-1 rounded-full border py-2.5 text-sm font-semibold transition-colors ${
                lang === 'EN'
                  ? 'border-primary bg-primary/10 text-foreground'
                  : 'border-edge bg-surface text-dim'
              }`}
            >
              🇬🇧 {t('settings.en')}
            </button>
            {extraLang && (
              <button
                onClick={() => setLang(extraLang.code)}
                className={`flex-1 rounded-full border py-2.5 text-sm font-semibold transition-colors ${
                  lang === extraLang.code
                    ? 'border-primary bg-primary/10 text-foreground'
                    : 'border-edge bg-surface text-dim'
                }`}
              >
                {extraLang.flag} {extraLang.label}
              </button>
            )}
          </div>
        </div>

        {/* ZUSTAND DER KARTE (Kreise, nur ungraded) */}
        {!graded && (
          <div className="mb-5">
            <Label>{t('add.condition')}</Label>
            <div className="flex flex-wrap items-center gap-2.5">
              {CONDITIONS.map(({ code, label, color }) => {
                const active = cond === code;
                return (
                  <button
                    key={code}
                    onClick={() => setCond(code)}
                    title={label}
                    aria-label={label}
                    className="flex h-11 w-11 items-center justify-center rounded-full text-[11px] font-bold transition active:scale-95"
                    style={{
                      backgroundColor: active ? color : `${color}22`,
                      color: active ? '#0b0f14' : color,
                      border: `2px solid ${color}`,
                      boxShadow: active ? `0 0 0 2px var(--background), 0 0 0 4px ${color}` : undefined,
                    }}
                  >
                    {code}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* DRUCK-VARIANTE (nur wenn die Karte mehrere Druckarten hat) */}
        {variantOpts.length > 1 && (
          <div className="mb-5">
            <Label>Variante</Label>
            <div className="flex gap-2">
              {variantOpts.map((v) => (
                <button
                  key={v}
                  onClick={() => setVariant(v)}
                  className={`flex-1 rounded-full border py-2.5 text-sm font-semibold transition-colors ${
                    variant === v
                      ? 'border-primary bg-primary/10 text-foreground'
                      : 'border-edge bg-surface text-dim'
                  }`}
                >
                  {VARIANT_LABEL[v]}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* GRADING */}
        <div className="mb-5">
          <Label>{t('add.grading')}</Label>
          <div className="flex gap-2">
            <button
              onClick={() => setGraded(false)}
              className={`flex-1 rounded-full border py-2.5 text-sm font-semibold transition-colors ${
                !graded ? 'border-primary bg-primary/10 text-foreground' : 'border-edge bg-surface text-dim'
              }`}
            >
              {t('detail.ungraded')}
            </button>
            <button
              onClick={() => setGraded(true)}
              className={`flex-1 rounded-full border py-2.5 text-sm font-semibold transition-colors ${
                graded ? 'border-primary bg-primary/10 text-foreground' : 'border-edge bg-surface text-dim'
              }`}
            >
              {t('detail.graded')}
            </button>
          </div>
          {graded && (
            <>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {COMPANIES.map((comp) => (
                  <button
                    key={comp}
                    onClick={() => {
                      setCompany(comp);
                      if (!HALF_GRADE_COMPANIES.includes(comp)) {
                        setGradeNum((n) => Math.round(n));
                      }
                    }}
                    className={`rounded-full border py-2 text-xs font-bold transition-colors ${
                      company === comp
                        ? 'border-primary bg-primary/10 text-foreground'
                        : 'border-edge bg-surface text-dim'
                    }`}
                  >
                    {comp}
                  </button>
                ))}
              </div>
              <div className="mt-3 flex items-center justify-between rounded-2xl border border-edge bg-surface px-4 py-2.5">
                <span className="text-sm font-semibold text-dim">{t('detail.gradeNumber')}</span>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => changeGrade(-1)}
                    aria-label="Grade verringern"
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-light text-foreground"
                  >
                    <Minus size={16} />
                  </button>
                  <span className="w-11 text-center text-lg font-bold tabular-nums">
                    {gradeNum % 1 === 0 ? gradeNum : gradeNum.toFixed(1).replace('.', ',')}
                  </span>
                  <button
                    onClick={() => changeGrade(1)}
                    aria-label="Grade erhöhen"
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-background"
                  >
                    <Plus size={16} />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* KAUFPREIS */}
        <div className="mb-5">
          <Label>{t('add.purchase')}</Label>
          <div className="flex gap-2">
            <button
              onClick={() => setPurchaseMode('market')}
              className={`flex flex-1 flex-col items-start gap-0.5 rounded-2xl border px-3 py-2.5 text-left transition-colors ${
                purchaseMode === 'market'
                  ? 'border-primary bg-primary/10'
                  : 'border-edge bg-surface'
              }`}
            >
              <span className="text-[11px] leading-tight text-dim">{t('add.market')}</span>
              <span className="text-sm font-bold">{fmtEur(marketPrice)}</span>
            </button>
            <button
              onClick={() => setPurchaseMode('manual')}
              className={`flex flex-1 flex-col items-start gap-0.5 rounded-2xl border px-3 py-2.5 text-left transition-colors ${
                purchaseMode === 'manual'
                  ? 'border-primary bg-primary/10'
                  : 'border-edge bg-surface'
              }`}
            >
              <span className="text-[11px] leading-tight text-dim">{t('add.manual')}</span>
              {purchaseMode === 'manual' ? (
                <input
                  value={manualPrice}
                  onChange={(e) => setManualPrice(e.target.value)}
                  inputMode="decimal"
                  placeholder={t('add.manualPlaceholder')}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full bg-transparent text-sm font-bold text-foreground outline-none placeholder:text-dim"
                />
              ) : (
                <span className="text-sm font-bold text-dim">—</span>
              )}
            </button>
          </div>
        </div>

        {/* WUNSCHLISTE-Toggle */}
        <div className="mb-6 flex items-start justify-between gap-4 rounded-2xl border border-edge bg-surface px-4 py-3">
          <div className="min-w-0">
            <div className="text-sm font-semibold">{t('add.wishlistToggle')}</div>
            <div className="mt-0.5 text-[11px] text-dim">{t('add.wishlistHint')}</div>
          </div>
          <button
            role="switch"
            aria-checked={wishlist}
            onClick={() => setWishlist((w) => !w)}
            className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors ${
              wishlist ? 'bg-primary' : 'bg-surface-light'
            }`}
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-foreground transition-transform ${
                wishlist ? 'translate-x-[22px]' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>

        <button
          onClick={() =>
            onConfirm({
              language: lang,
              condition: cond,
              quantity: qty,
              grade,
              edition: editionPossible ? edition : '',
              variant,
              purchasePrice,
              wishlist,
            })
          }
          className="w-full rounded-full bg-primary py-3.5 text-base font-bold text-background transition active:scale-[0.99]"
        >
          {wishlist ? t('add.wishlistToggle') : t('add.toCollection')}
        </button>
      </div>
    </div>
  );
}
