'use client';

import { useState } from 'react';
import { SearchResult } from '@/types';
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

const COMPANIES = ['PSA', 'BGS', 'CGC', 'ACE'];

export interface AddCardOptions {
  language: string;
  condition: string;
  quantity: number;
  grade: string; // "PSA 10" oder "" (ungraded)
  edition: string; // "1st" | "unlimited" | "" (Set ohne 1st-Edition-Auflage)
  wishlist: boolean;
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
  const [lang, setLang] = useState('DE');
  const [cond, setCond] = useState('NM');
  const [qty, setQty] = useState(1);
  const [graded, setGraded] = useState(false);
  const [company, setCompany] = useState('PSA');
  const [gradeNum, setGradeNum] = useState(10);
  const [wishlist, setWishlist] = useState(false);
  const editionPossible = !!card.edition_possible;
  const [edition, setEdition] = useState('unlimited');

  const grade = graded ? `${company} ${gradeNum}` : '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-2xl bg-background px-5 pb-8 pt-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-1 h-1 w-10 rounded-full bg-edge" />
        <div className="mb-4 truncate text-center text-lg font-bold">
          {cardName(card.name, card.name_en)}
        </div>

        {/* Sammlung/Wunschliste */}
        <div className="mb-3 flex rounded-lg bg-surface-light p-1">
          <button
            onClick={() => setWishlist(false)}
            className={`flex-1 rounded-md py-1.5 text-sm font-semibold ${
              !wishlist ? 'bg-primary text-background' : 'text-dim'
            }`}
          >
            {t('detail.collection')}
          </button>
          <button
            onClick={() => setWishlist(true)}
            className={`flex-1 rounded-md py-1.5 text-sm font-semibold ${
              wishlist ? 'bg-primary text-background' : 'text-dim'
            }`}
          >
            {t('detail.wishlist')}
          </button>
        </div>

        {/* Gegradet-Toggle */}
        <div className="mb-3 flex rounded-lg bg-surface-light p-1">
          <button
            onClick={() => setGraded(false)}
            className={`flex-1 rounded-md py-1.5 text-sm font-semibold ${
              !graded ? 'bg-primary text-background' : 'text-dim'
            }`}
          >
            {t('detail.ungraded')}
          </button>
          <button
            onClick={() => setGraded(true)}
            className={`flex-1 rounded-md py-1.5 text-sm font-semibold ${
              graded ? 'bg-primary text-background' : 'text-dim'
            }`}
          >
            {t('detail.graded')}
          </button>
        </div>

        {/* Zustand (nur wenn nicht gegradet) */}
        {!graded && (
          <div className="mb-4">
            <div className="text-sm font-semibold text-dim">{t('detail.condition')}</div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {CONDITIONS.map(({ code, label }) => (
                <button
                  key={code}
                  onClick={() => setCond(code)}
                  title={label}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                    cond === code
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

        {/* Grading-Firma + Grade (wenn gegradet) */}
        {graded && (
          <div className="mb-4">
            <div className="text-sm font-semibold text-dim">{t('detail.gradeCompany')}</div>
            <div className="mt-2 flex gap-1.5">
              {COMPANIES.map((comp) => (
                <button
                  key={comp}
                  onClick={() => setCompany(comp)}
                  className={`rounded-md px-3 py-1.5 text-xs font-bold ${
                    company === comp
                      ? 'bg-primary text-background'
                      : 'bg-surface-light text-dim'
                  }`}
                >
                  {comp}
                </button>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between rounded-xl border border-edge bg-surface px-4 py-2.5">
              <span className="text-sm font-semibold text-dim">{t('detail.gradeNumber')}</span>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setGradeNum((n) => Math.max(1, n - 1))}
                  aria-label="Grade verringern"
                  className="h-9 w-9 rounded-full border border-edge bg-surface-light text-lg font-bold text-foreground"
                >
                  −
                </button>
                <span className="w-10 text-center text-lg font-bold">{gradeNum}</span>
                <button
                  onClick={() => setGradeNum((n) => Math.min(10, n + 1))}
                  aria-label="Grade erhöhen"
                  className="h-9 w-9 rounded-full bg-primary text-lg font-bold text-background"
                >
                  +
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Sprache */}
        <div className="mb-4">
          <div className="text-sm font-semibold text-dim">{t('settings.cardLang')}</div>
          <div className="mt-2 flex rounded-lg bg-surface-light p-1">
            <button
              onClick={() => setLang('DE')}
              className={`flex-1 rounded-md py-1.5 text-sm font-semibold ${
                lang === 'DE' ? 'bg-primary text-background' : 'text-dim'
              }`}
            >
              {t('settings.de')}
            </button>
            <button
              onClick={() => setLang('EN')}
              className={`flex-1 rounded-md py-1.5 text-sm font-semibold ${
                lang === 'EN' ? 'bg-primary text-background' : 'text-dim'
              }`}
            >
              {t('settings.en')}
            </button>
          </div>
        </div>

        {/* Edition (nur WotC-/e-Card-Ära: 1st Edition vs. Unlimited) */}
        {editionPossible && (
          <div className="mb-4">
            <div className="text-sm font-semibold text-dim">{t('detail.edition')}</div>
            <div className="mt-2 flex rounded-lg bg-surface-light p-1">
              <button
                onClick={() => setEdition('unlimited')}
                className={`flex-1 rounded-md py-1.5 text-sm font-semibold ${
                  edition === 'unlimited' ? 'bg-primary text-background' : 'text-dim'
                }`}
              >
                {t('detail.unlimited')}
              </button>
              <button
                onClick={() => setEdition('1st')}
                className={`flex-1 rounded-md py-1.5 text-sm font-semibold ${
                  edition === '1st' ? 'bg-primary text-background' : 'text-dim'
                }`}
              >
                {t('detail.firstEdition')}
              </button>
            </div>
          </div>
        )}

        {/* Menge */}
        <div className="mb-5 flex items-center justify-between rounded-xl border border-edge bg-surface px-4 py-2.5">
          <span className="text-sm font-semibold text-dim">{t('detail.quantity')}</span>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              aria-label="Anzahl verringern"
              className="h-9 w-9 rounded-full border border-edge bg-surface-light text-lg font-bold text-foreground"
            >
              −
            </button>
            <span className="w-8 text-center text-lg font-bold">{qty}×</span>
            <button
              onClick={() => setQty((q) => q + 1)}
              aria-label="Anzahl erhöhen"
              className="h-9 w-9 rounded-full bg-primary text-lg font-bold text-background"
            >
              +
            </button>
          </div>
        </div>

        <button
          onClick={() =>
            onConfirm({
              language: lang,
              condition: cond,
              quantity: qty,
              grade,
              edition: editionPossible ? edition : '',
              wishlist,
            })
          }
          className="w-full rounded-xl bg-primary py-3 text-base font-bold text-background"
        >
          {t('detail.add')}
        </button>
      </div>
    </div>
  );
}
