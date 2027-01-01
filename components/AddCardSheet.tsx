'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Minus, Plus, Heart, Package, Info } from 'lucide-react';
import { SearchResult } from '@/types';
import { fmtEur, getTradeDemand, getGradedMeta } from '@/lib/api';
import { useLanguage } from '@/lib/i18n';
import GradePicker from '@/components/GradePicker';

const CONDITIONS = [
  { code: 'M', label: 'Mint', color: '#34c48c' },
  { code: 'NM', label: 'Near Mint', color: '#34c4a4' },
  { code: 'EX', label: 'Excellent', color: '#5ac8fa' },
  { code: 'GD', label: 'Good', color: '#d4b33a' },
  { code: 'LP', label: 'Light Played', color: '#e0903c' },
  { code: 'PL', label: 'Played', color: '#e07a45' },
  { code: 'PO', label: 'Poor', color: '#e5484d' },
];

const COMPANIES = ['PSA', 'BGS', 'CGC', 'ACE', 'GSG', 'AOG', 'SGC', 'TAG', 'PCA'];

export interface AddCardOptions {
  language: string;
  condition: string;
  quantity: number;
  grade: string; // "PSA 10" oder "" (ungraded)
  edition: string; // "1st" | "unlimited" | "" (Set ohne 1st-Edition-Auflage)
  variant: string; // "normal" | "holo" | "reverse" | ""
  stamp?: string; // '' | 'prerelease' | 'staff' | 'promo'
  purchasePrice: number; // 0 = kein Einkaufspreis erfasst
  manualPrice?: number; // Black-Label-Marktpreis
  sealed?: boolean; // Karte noch in der versiegelten Originalverpackung (z. B. Promo-Tüte)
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
const STAMP_LABEL: Record<string, string> = {
  prerelease: 'Prerelease-Stempel',
  staff: 'Staff-Stempel',
  promo: 'Promo-Stempel',
};

function parseHintGrade(g?: string): { company: string; num: number; black?: boolean } | null {
  if (!g) return null;
  const parts = g.trim().split(/\s+/);
  if (parts.length < 2) return null;
  const company = COMPANIES.includes(parts[0]) ? parts[0] : 'PSA';
  const m = parts.slice(1).join(' ').match(/^(\d+(?:[.,]\d+)?)/);
  const num = m ? parseFloat(m[1].replace(',', '.')) : NaN;
  if (!isFinite(num) || num < 1 || num > 10) return null;
  return { company, num: Math.round(num * 2) / 2, black: /black\s*label/i.test(g) };
}

export default function AddCardSheet({
  card,
  onClose,
  onConfirm,
  mode = 'add',
  initial,
}: {
  card: SearchResult;
  onClose: () => void;
  onConfirm: (opts: AddCardOptions) => void;
  mode?: 'add' | 'edit';
  initial?: Partial<AddCardOptions>;
}) {
  const { t, cardName, cardLang: prefCardLang, tr } = useLanguage();
  const [demand, setDemand] = useState(0);
  useEffect(() => {
    let alive = true;
    if (!card.id) return;
    getTradeDemand(card.id)
      .then((r) => {
        if (alive && r && typeof r.count === 'number') setDemand(r.count);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [card.id]);
  const hints = card.scan_hints || {};
  const init = initial || {};
  const isEdit = mode === 'edit';
  const [imgOk, setImgOk] = useState(true);
  const hintGrade = parseHintGrade(hints.grade);
  const initGrade = parseHintGrade(init.grade);
  const hintCompany =
    hints.grade_company && COMPANIES.includes(hints.grade_company) ? hints.grade_company : undefined;
  const cardLang =
    card.lang === 'en'
      ? 'EN'
      : card.lang && card.lang !== 'de'
        ? EXTRA_LANGS[card.lang]?.code || 'DE'
        : 'DE';
  const prefLangCode = prefCardLang === 'en' ? 'EN' : prefCardLang === 'ja' ? 'JP' : prefCardLang === 'zh' ? 'CN' : 'DE';
  const [lang, setLang] = useState(
    init.language ||
      (hints.language
        ? hints.language === 'EN'
          ? 'EN'
          : hints.language !== 'DE'
            ? hints.language
            : prefCardLang === 'ja' || prefCardLang === 'zh'
              ? prefLangCode
              : 'DE'
        : prefCardLang === 'ja' || prefCardLang === 'zh'
          ? prefLangCode
          : cardLang),
  );
  const extraLang = card.lang ? EXTRA_LANGS[card.lang] : undefined;
  const [cond, setCond] = useState(init.condition || 'NM');
  const [qty, setQty] = useState(init.quantity || 1);
  const [graded, setGraded] = useState(isEdit ? !!initGrade : !!(hintGrade || hintCompany));
  const [company, setCompany] = useState(initGrade?.company || hintGrade?.company || hintCompany || 'PSA');
  const [gradeNum, setGradeNum] = useState<number>(initGrade?.num || hintGrade?.num || 10); // halbe Noten (9.5) erlaubt
  const [blackLabel, setBlackLabel] = useState<boolean>(!!(initGrade?.black || hintGrade?.black));
  const [gradedPrice, setGradedPrice] = useState<number>(0);
  const [blackLabelPrice, setBlackLabelPrice] = useState<string>('');
  const [wishlist, setWishlist] = useState(!!init.wishlist);
  const [sealed, setSealed] = useState(!!init.sealed);
  const [purchaseMode, setPurchaseMode] = useState<'market' | 'manual'>(
    init.purchasePrice && init.purchasePrice > 0 ? 'manual' : 'market',
  );
  const [manualPrice, setManualPrice] = useState(
    init.purchasePrice && init.purchasePrice > 0 ? String(init.purchasePrice).replace('.', ',') : '',
  );
  const editionPossible = !!card.edition_possible;
  const [edition, setEdition] = useState(
    init.edition ||
      ((hints.edition === '1st' || hints.first_edition) && editionPossible ? '1st' : 'unlimited'),
  );
  const stampInitial = (init.stamp || hints.stamp || (hints.promo_stamp?.present ? 'promo' : '') || '').toLowerCase();
  const [stamp, setStamp] = useState(stampInitial);
  const stampPossible =
    !!init.stamp ||
    !!hints.stamp ||
    !!hints.promo_stamp?.present ||
    /promo/i.test(card.set_name || '') ||
    /promo/i.test(card.name || '');
  // Druckvarianten laut TCGdex (z. B. "normal,holo,reverse") – Schalter nur bei >1 Option
  const variantOpts = (card.variants || '')
    .split(',')
    .map((v) => v.trim())
    .filter((v) => v in VARIANT_LABEL);
  const [variant, setVariant] = useState(
    init.variant !== undefined
      ? init.variant
      : hints.variant && variantOpts.includes(hints.variant)
        ? hints.variant
        : variantOpts.length === 1
          ? variantOpts[0]
          : '',
  );
  const hintParts = [
    hints.language ? LANG_LABEL[hints.language] || hints.language : '',
    hints.edition === '1st' || hints.first_edition
      ? t('detail.firstEdition')
      : hints.edition === 'unlimited'
        ? t('detail.unlimited')
        : '',
    hints.stamp ? STAMP_LABEL[hints.stamp] || `Stempel (${hints.stamp})` : '',
    !hints.stamp && hints.promo_stamp?.present ? 'Promo-Stempel' : '',
    hints.variant ? VARIANT_LABEL[hints.variant] || hints.variant : '',
    hints.grade
      ? hints.grade.replace('.', ',')
      : hintCompany
        ? `${hintCompany} (Note?)`
        : '',
  ].filter(Boolean);

  const gradeNumStr = gradeNum % 1 === 0 ? String(gradeNum) : gradeNum.toFixed(1);
  const grade = graded ? `${company} ${gradeNumStr}${(blackLabel && ['BGS','GSG'].includes(company) && gradeNum === 10) ? ' Black Label' : ''}` : '';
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
  const parsedBL = parseFloat(blackLabelPrice.replace(',', '.')) || 0;
  const marketPrice = blackLabel ? (parsedBL || gradedPrice) : graded && gradedPrice > 0 ? gradedPrice : (
    variantPrice > 0
      ? variantPrice
      : lang === 'EN' && (card.price_en || 0) > 0
        ? card.price_en || 0
        : lang === 'DE' && (card.price_de || 0) > 0
          ? card.price_de || 0
          : card.price_eur || 0);
  const parsedManual = parseFloat(manualPrice.replace(',', '.')) || 0;
  const purchasePrice = purchaseMode === 'manual' && parsedManual > 0 ? parsedManual : 0;

  // Graded-Marktpreis für ausgewählte Firma/Note (Black Label = eigene Auswahl, Komp über Markt-API)
  useEffect(() => {
    let alive = true;
    if (!graded || !grade) { setGradedPrice(0); return; }
    getGradedMeta(card.id, grade)
      .then((m) => {
        if (!alive) return;
        const comp = (m as unknown as { companies_eur?: Record<string, number> }).companies_eur || {};
        const blv = (m as unknown as { black_label_eur?: number | null }).black_label_eur || 0;
        const v = (blackLabel ? blv : 0) || (m.grade_eur || 0) || comp[company] || m.psa10_eur || m.last_sale_eur || 0;
        setGradedPrice(Number(v) || 0);
      })
      .catch(() => { if (alive) setGradedPrice(0); });
    return () => { alive = false; };
  }, [graded, grade, company, card.id, blackLabel]);

  const submit = () =>
    onConfirm({
      language: lang,
      condition: sealed ? 'NM' : cond,
      quantity: qty,
      grade: sealed ? '' : grade,
      edition: editionPossible ? edition : init.edition || '',
      variant: variant || init.variant || '',
      stamp: stamp || init.stamp || '',
      purchasePrice,
      manualPrice: blackLabel ? (parsedBL || gradedPrice) : undefined,
      wishlist,
      sealed: sealed && !!(card as SearchResult & { sealed_promo?: number }).sealed_promo,
    });

  return (
    <div
      className="fixed inset-0 z-[85] flex items-end justify-center bg-black/60 md:items-center"
      onClick={onClose}
    >
      <div
        style={{ height: "86dvh" }}
        className="sheet-in flex h-[86vh] w-full max-w-sm flex-col overflow-hidden rounded-t-3xl border-t border-primary/25 bg-gradient-to-b from-[#0a1526]/98 to-[#050a14]/98 shadow-[0_-18px_50px_-12px_rgba(46,230,214,0.25)] backdrop-blur-2xl md:h-auto md:max-h-[80vh] md:rounded-3xl md:border md:border-primary/25"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-4 pb-24 pt-2.5">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-edge" />

        {/* Header: Bild + Titel + Kartenname + Schließen */}
        <div className="mb-4 flex items-start gap-3">
          {card.image_url && imgOk && (
            <div className="relative shrink-0">
              <img
                src={card.image_url}
                alt={card.name}
                onError={() => setImgOk(false)}
                className="h-[68px] w-[52px] rounded-lg border border-edge bg-surface object-cover"
              />
              {/* Herz oben rechts: Wunschliste markieren (nur beim Hinzufügen) */}
              {!isEdit && (
              <button
                type="button"
                onClick={() => setWishlist((v) => !v)}
                aria-label={wishlist ? tr("Von Wunschliste entfernen") : tr(tr("Zur Wunschliste"))}
                className={`absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full border border-edge bg-background/95 shadow-md transition active:scale-90 ${
                  wishlist ? 'text-red-500' : 'text-dim'
                }`}
              >
                <Heart size={13} className={wishlist ? 'fill-red-500 text-red-500' : ''} />
              </button>
              )}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="text-[16px] font-bold leading-tight">
              {isEdit ? tr(tr("Karte bearbeiten")) : wishlist ? t('add.wishlistToggle') : t('add.toCollection')}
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
            aria-label={tr("Schließen")}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-light text-dim transition-colors hover:text-foreground"
          >
            <X size={17} />
          </button>
        </div>

        {/* VERSION (1. Edition / Unlimitiert) — nur bei WotC-/e-Card-Sets */}
        {editionPossible && (
          <div className="mb-4">
            <Label>{t('add.version')}</Label>
            <div className="flex gap-2">
              <button
                onClick={() => setEdition('unlimited')}
                className={`flex-1 rounded-full border py-2 text-[13px] font-semibold transition-colors ${
                  edition === 'unlimited'
                    ? 'border-primary bg-primary/10 text-foreground'
                    : 'border-edge bg-surface text-dim'
                }`}
              >
                {t('detail.unlimited')}
              </button>
              <button
                onClick={() => setEdition('1st')}
                className={`flex-1 rounded-full border py-2 text-[13px] font-semibold transition-colors ${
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

        {/* STEMPEL (Prerelease / Staff / Promo) */}
        {stampPossible && (
          <div className="mb-4">
            <Label>{tr("Stempel")}</Label>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['', 'Kein'],
                  ['prerelease', 'Prerelease'],
                  ['staff', 'Staff'],
                  ['promo', 'Promo'],
                ] as const
              ).map(([code, label]) => (
                <button
                  key={code || 'none'}
                  onClick={() => setStamp(code)}
                  className={`rounded-full border px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                    stamp === code
                      ? 'border-primary bg-primary/10 text-foreground'
                      : 'border-edge bg-surface text-dim'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ANZAHL */}
        <div className="mb-4">
          <Label>{t('add.quantity')}</Label>
          <div className="flex items-center justify-center gap-3">
            <button
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              aria-label="Anzahl verringern"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-light text-foreground transition active:scale-95"
            >
              <Minus size={18} />
            </button>
            <div className="flex h-9 w-16 items-center justify-center rounded-full bg-surface text-base font-bold tabular-nums">
              {qty}
            </div>
            <button
              onClick={() => setQty((q) => q + 1)}
              aria-label="Anzahl erhöhen"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-light text-foreground transition active:scale-95"
            >
              <Plus size={18} />
            </button>
          </div>
        </div>

        {/* SPRACHE */}
        <div className="mb-4">
          <Label>{t('add.language')}</Label>
          <div className="flex gap-2">
            <button
              onClick={() => setLang('DE')}
              className={`flex-1 rounded-full border py-2 text-[13px] font-semibold transition-colors ${
                lang === 'DE'
                  ? 'border-primary bg-primary/10 text-foreground'
                  : 'border-edge bg-surface text-dim'
              }`}
            >
              🇩🇪 {t('settings.de')}
            </button>
            <button
              onClick={() => setLang('EN')}
              className={`flex-1 rounded-full border py-2 text-[13px] font-semibold transition-colors ${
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
                className={`flex-1 rounded-full border py-2 text-[13px] font-semibold transition-colors ${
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

        {/* ZUSTAND DER KARTE (Kreise, nur ungraded & nicht versiegelt) */}
        {!graded && !sealed && (
          <div className="mb-4">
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
                    className="flex h-9 w-9 items-center justify-center rounded-full text-[10px] font-bold transition active:scale-95"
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
          <div className="mb-4">
            <Label>{tr("Variante")}</Label>
            <div className="flex gap-2">
              {variantOpts.map((v) => (
                <button
                  key={v}
                  onClick={() => setVariant(v)}
                  className={`flex-1 rounded-full border py-2 text-[13px] font-semibold transition-colors ${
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
        {!sealed && (
        <div className="mb-4">
          <Label>{t('add.grading')}</Label>
          <div className="flex gap-1 rounded-2xl bg-surface-light/70 p-1">
            <button
              onClick={() => setGraded(false)}
              className={`flex-1 rounded-xl py-1.5 text-[13px] font-bold transition ${
                !graded ? 'bg-primary text-background shadow-[0_6px_14px_-8px_var(--primary)]' : 'text-dim'
              }`}
            >
              {t('detail.ungraded')}
            </button>
            <button
              onClick={() => setGraded(true)}
              className={`flex-1 rounded-xl py-1.5 text-[13px] font-bold transition ${
                graded ? 'bg-primary text-background shadow-[0_6px_14px_-8px_var(--primary)]' : 'text-dim'
              }`}
            >
              {t('detail.graded')}
            </button>
          </div>
          {graded && (
            <div className="mt-3">
              <GradePicker
                value={grade}
                onChange={(g) => {
                  if (!g) {
                    setGraded(false);
                    setBlackLabel(false);
                    return;
                  }
                  const [c, n] = g.split(' ');
                  setCompany(c);
                  const v = parseFloat(String(n).replace(',', '.'));
                  if (Number.isFinite(v)) setGradeNum(v);
                  const bl = /black\s*label/i.test(g);
                  setBlackLabel(bl);
                  if (bl && !['BGS','GSG'].includes(c)) setCompany('BGS');
                }}
                allowUngraded={false}
              />
              {blackLabel && (
                <div className="mt-3 rounded-2xl border border-amber-400/30 bg-amber-400/[0.06] px-3 py-2.5">
                  <div className="text-[10px] font-bold uppercase tracking-wide text-amber-300">Black-Label-Marktpreis</div>
                  <div className="mt-0.5 text-[10px] text-dim">
                    {gradedPrice > 0 ? `Automatisch (eBay Black Label): ${fmtEur(gradedPrice)} – bei Bedarf überschreiben.` : 'Kein Black-Label-Angebot gefunden – tatsächlichen Verkaufspreis eintragen.'}
                  </div>
                  <div className="mt-2 flex items-center gap-2 rounded-xl bg-background/60 px-3 py-2">
                    <input
                      value={blackLabelPrice}
                      onChange={(e) => setBlackLabelPrice(e.target.value)}
                      inputMode="decimal"
                      placeholder="z. B. 1250"
                      className="w-full bg-transparent text-sm font-bold text-foreground outline-none placeholder:text-dim"
                    />
                    <span className="text-sm font-bold text-dim">€</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
        )}

        {/* VERSIEGELT: nur bei Karten, die es wirklich als Sealed Promo gibt */}
        {!!(card as SearchResult & { sealed_promo?: number }).sealed_promo && (
        <div className="mb-4">
          <div className="flex items-start justify-between gap-3 rounded-2xl border border-edge/70 bg-surface/70 px-3 py-2.5">
            <div className="flex min-w-0 items-start gap-3">
              <span className="icon-badge h-8 w-8 shrink-0">
                <Package size={15} />
              </span>
              <div className="min-w-0">
                <div className="text-sm font-semibold">{tr("Versiegelt")}</div>
                <div className="mt-0.5 text-[11px] leading-snug text-dim">
                  Noch in der Originalverpackung (z. B. Promo-Folientüte) – wird als eigene Variante geführt.
                </div>
              </div>
            </div>
            <button
              role="switch"
              aria-checked={sealed}
              aria-label={tr("Versiegelt")}
              onClick={() => {
                if (!sealed) setGraded(false);
                setSealed((v) => !v);
              }}
              className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full ring-1 ring-inset transition-colors ${
                sealed ? 'bg-primary/90 ring-primary/40' : 'bg-surface-light ring-edge'
              }`}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,0.35)] transition-all duration-200 ${
                  sealed ? 'left-[22px]' : 'left-0.5'
                }`}
              />
            </button>
          </div>
        </div>
        )}

        {/* KAUFPREIS */}
        <div className="mb-4">
          <Label>{t('add.purchase')}</Label>
          <div className="flex gap-2">
            <button
              onClick={() => setPurchaseMode('market')}
              className={`flex flex-1 flex-col items-start gap-0.5 rounded-xl border px-2.5 py-2 text-left transition-colors ${
                purchaseMode === 'market'
                  ? 'border-primary bg-primary/10'
                  : 'border-edge bg-surface'
              }`}
            >
              <span className="text-[11px] leading-tight text-dim">{t('add.market')}</span>
              <span className="text-sm font-bold">{marketPrice > 0 ? fmtEur(marketPrice) : '—'}</span>
            </button>
            <button
              onClick={() => setPurchaseMode('manual')}
              className={`flex flex-1 flex-col items-start gap-0.5 rounded-xl border px-2.5 py-2 text-left transition-colors ${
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

        {/* Direkter Hinzufügen-Button im sichtbaren Bereich */}
        <button
          type="button"
          onClick={submit}
          className="mb-4 w-full rounded-full bg-primary py-3 text-[15px] font-extrabold text-background shadow-[0_12px_28px_-14px_var(--primary)] transition active:scale-[0.99]"
        >
          {isEdit ? tr(tr("Speichern")) : wishlist ? t('add.wishlistToggle') : t('add.toCollection')}
        </button>

        {/* WUNSCHLISTE-Toggle (nur beim Hinzufügen) */}
        {!isEdit && (
        <div className="mb-5 flex items-start justify-between gap-3 rounded-2xl border border-edge bg-surface px-3 py-2.5">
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
        )}

        {demand > 0 && (
          <div className="mb-3 flex items-start gap-2 rounded-2xl border border-primary/25 bg-primary/10 px-3 py-2.5 text-[11px] font-semibold text-primary">
            <Info size={14} className="mt-0.5 shrink-0" />
            <span>
              <span className="font-extrabold">
                {demand} {demand === 1 ? 'Trainer sucht' : 'Trainer suchen'} diese Karte
              </span>
              <span className="block text-[10px] font-medium text-dim">
                In der Tauschbörse kannst du sie anbieten oder Tauschangebote ansehen.
              </span>
            </span>
          </div>
        )}

        </div>
      </div>
      {typeof document !== 'undefined' && createPortal(
      <div
        className="fixed inset-x-0 bottom-0 z-[9999] flex justify-center bg-gradient-to-t from-[#050a14] via-[#050a14]/95 to-transparent pt-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pointer-events-auto w-full max-w-sm px-4 pb-[calc(1.4rem+env(safe-area-inset-bottom,0px))]">
          <button
            type="button"
            onClick={submit}
            className="w-full rounded-full bg-primary py-3 text-[15px] font-bold text-background transition active:scale-[0.99]"
          >
            {isEdit ? tr(tr("Speichern")) : wishlist ? t('add.wishlistToggle') : t('add.toCollection')}
          </button>
        </div>
      </div>,
      document.body)}
    </div>
  );
}
