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

export interface AddCardOptions {
  language: string;
  condition: string;
  quantity: number;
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

        {/* Zustand */}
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
          onClick={() => onConfirm({ language: lang, condition: cond, quantity: qty })}
          className="w-full rounded-xl bg-primary py-3 text-base font-bold text-background"
        >
          {t('detail.add')}
        </button>
      </div>
    </div>
  );
}
