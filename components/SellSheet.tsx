'use client';

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Card, SearchResult } from '@/types';
import { fmtEur } from '@/lib/api';

export interface SaleOptions {
  quantity: number;
  sale_price: number;
  fees: number;
  sold_at: string;
  note: string;
}

export default function SellSheet({
  card,
  onClose,
  onConfirm,
}: {
  card: Card | SearchResult;
  onClose: () => void;
  onConfirm: (opts: SaleOptions) => Promise<void> | void;
}) {
  const maxQty = Math.max(1, (card as Card).quantity || 1);
  const [qty, setQty] = useState(1);
  const [price, setPrice] = useState<string>('');
  const [fees, setFees] = useState<string>('');
  const [date, setDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    // Vorschlag: aktueller Kartenwert als Startwert
    const est = (card as Card).price_eur || 0;
    if (est > 0) setPrice(String(est).replace('.', ','));
  }, [card]);

  const submit = async () => {
    const p = parseFloat(price.replace(',', '.'));
    if (!Number.isFinite(p) || p < 0) {
      setErr('Bitte einen Verkaufspreis eingeben.');
      return;
    }
    const f = parseFloat(fees.replace(',', '.')) || 0;
    setBusy(true);
    try {
      await onConfirm({
        quantity: Math.min(maxQty, Math.max(1, qty)),
        sale_price: Math.round(p * 100) / 100,
        fees: Math.round(Math.max(0, f) * 100) / 100,
        sold_at: date,
        note: note.trim().slice(0, 300),
      });
    } catch {
      setErr('Speichern fehlgeschlagen.');
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 md:items-center" onClick={onClose}>
      <div
        className="sheet-in max-h-[88vh] w-full max-w-md overscroll-y-contain overflow-y-auto rounded-t-3xl border-t border-primary/25 bg-gradient-to-b from-[#0a1526]/98 to-[#050a14]/98 px-5 pb-7 pt-3 shadow-[0_-18px_50px_-12px_rgba(46,230,214,0.25)] backdrop-blur-2xl md:max-h-[82vh] md:rounded-3xl md:border md:border-primary/25"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-surface-light" />
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold">Verkauf erfassen</h2>
          <button onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-light text-dim">
            <X size={16} />
          </button>
        </div>
        <div className="mb-4 rounded-xl border border-edge bg-surface px-3.5 py-2.5">
          <div className="truncate text-sm font-bold">{card.name}</div>
          <div className="text-xs text-dim">
            {card.set_name || ''}
            {card.number ? ` · ${card.number}` : ''}
            {(card as Card).grade ? ` · ${(card as Card).grade}` : ''}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <div className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-dim">Anzahl</div>
            <div className="flex items-center gap-2 rounded-xl border border-edge bg-surface px-2 py-1.5">
              <button
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="h-8 w-8 rounded-full bg-surface-light text-lg font-bold text-foreground"
              >
                −
              </button>
              <span className="flex-1 text-center font-bold">{qty}×</span>
              <button
                onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
                className="h-8 w-8 rounded-full bg-surface-light text-lg font-bold text-foreground"
              >
                +
              </button>
            </div>
          </div>
          <div>
            <div className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-dim">Verkaufspreis (€)</div>
            <input
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              inputMode="decimal"
              placeholder="0,00"
              className="w-full rounded-xl border border-edge bg-surface px-3 py-2.5 text-[15px] outline-none focus:border-primary"
            />
          </div>
          <div>
            <div className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-dim">Gebühren (€)</div>
            <input
              value={fees}
              onChange={(e) => setFees(e.target.value)}
              inputMode="decimal"
              placeholder="0,00"
              className="w-full rounded-xl border border-edge bg-surface px-3 py-2.5 text-[15px] outline-none focus:border-primary"
            />
          </div>
          <div>
            <div className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-dim">Datum</div>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-xl border border-edge bg-surface px-3 py-2.5 text-[15px] outline-none focus:border-primary"
            />
          </div>
        </div>
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Notiz (optional, z. B. Käufer/Plattform)"
          className="mt-3 w-full rounded-xl border border-edge bg-surface px-3 py-2.5 text-sm outline-none focus:border-primary"
        />
        {(card as Card).purchase_price ? (
          <div className="mt-3 text-xs text-dim">
            Einsatz je Karte: {fmtEur((card as Card).purchase_price || 0)} · Gewinn bei diesem Verkauf:{' '}
            <span className="font-bold text-foreground">
              {fmtEur(qty * (parseFloat(price.replace(',', '.')) || 0) - qty * ((card as Card).purchase_price || 0) - (parseFloat(fees.replace(',', '.')) || 0))}
            </span>
          </div>
        ) : null}
        {err && <div className="mt-2 text-xs text-loss">{err}</div>}
        <div className="mt-4 flex gap-2">
          <button onClick={onClose} className="flex-1 rounded-xl border border-edge py-3 text-sm font-bold text-dim">
            Abbrechen
          </button>
          <button
            onClick={submit}
            disabled={busy}
            className="flex-1 rounded-xl bg-primary py-3 text-sm font-bold text-background disabled:opacity-60"
          >
            {busy ? 'Speichern…' : 'Verkauf speichern'}
          </button>
        </div>
        <div className="mt-2 text-center text-[10px] text-dim">
          Die Karte wird aus der Sammlung abgezogen ({maxQty}× vorhanden).
        </div>
      </div>
    </div>
  );
}
