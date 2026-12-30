'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Check, PieChart } from 'lucide-react';

export type TcgId = 'pokemon' | 'one-piece' | 'magic';

const OPTIONS: { id: TcgId; label: string; logo: string; short: string; dot: string }[] = [
  { id: 'pokemon', label: 'Pokémon', logo: '/logos/pokemon.png', short: 'PKM', dot: 'bg-[#2ee6d6]' },
  { id: 'one-piece', label: 'One Piece', logo: '/logos/op.png', short: 'OP', dot: 'bg-[#f97316]' },
  { id: 'magic', label: 'Magic', logo: '/logos/mtg.png', short: 'MTG', dot: 'bg-[#22c55e]' },
];

export default function TcgSwitcher({ value, onChange }: { value: TcgId; onChange: (next: TcgId) => void }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLLabelElement>(null);
  const current = OPTIONS.find((o) => o.id === value) || OPTIONS[0];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('touchstart', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <label ref={wrapRef} className="relative inline-block select-none">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Trading Card Game wählen"
        className="inline-flex items-center gap-2 rounded-2xl border border-edge/80 bg-surface/90 py-1.5 pl-2.5 pr-2 text-[11px] font-extrabold text-foreground shadow-[0_8px_24px_-14px_rgba(0,0,0,0.9)] backdrop-blur-xl transition active:scale-95"
      >
        <span className="flex h-7 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-black/25 px-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={current.logo} alt="" className={`max-h-full max-w-full object-contain ${current.id === 'magic' ? 'tcg-logo-mtg' : 'tcg-logo'}`} />
        </span>
        <span className="flex flex-col items-start leading-none">
          <span className="text-[7px] font-bold uppercase tracking-[0.18em] text-dim">TCG</span>
          <span className="mt-0.5 flex items-center gap-1.5">{current.label}</span>
        </span>
        <ChevronDown size={14} className={`ml-0.5 shrink-0 text-dim transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="TCG auswählen"
          className="absolute left-0 z-[90] mt-2 w-64 overflow-hidden rounded-3xl border border-edge bg-[#101418]/95 p-2 shadow-[0_24px_64px_-16px_rgba(0,0,0,0.95)] backdrop-blur-2xl"
        >
          <div className="px-2.5 pb-1.5 pt-1 text-[9px] font-extrabold uppercase tracking-[0.16em] text-foreground/40">
            Meine Spiele
          </div>
          {OPTIONS.map((o) => {
            const active = o.id === value;
            return (
              <button
                key={o.id}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  onChange(o.id);
                  setOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-2xl px-2 py-2 text-left transition ${
                  active ? 'bg-primary/15' : 'hover:bg-white/[0.05]'
                }`}
              >
                <span className="flex h-10 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-black/35 px-1.5 ring-1 ring-white/5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={o.logo} alt="" className={`max-h-8 max-w-full object-contain ${o.id === 'magic' ? 'tcg-logo-mtg' : 'tcg-logo'}`} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block truncate text-[13px] font-extrabold ${active ? 'text-primary' : 'text-foreground'}`}>{o.label}</span>
                  <span className="mt-0.5 flex items-center gap-1 text-[9px] font-semibold text-foreground/40">
                    <span className={`h-1.5 w-1.5 rounded-full ${o.dot}`} /> {o.short}
                  </span>
                </span>
                {active && <Check size={17} className="shrink-0 text-primary" />}
              </button>
            );
          })}

          <div className="my-1.5 h-px bg-edge/60" />
          <a
            href="/portfolio"
            onClick={() => setOpen(false)}
            className="flex w-full items-center gap-3 rounded-2xl px-2 py-2 text-left transition hover:bg-white/[0.05]"
          >
            <span className="flex h-10 w-16 shrink-0 items-center justify-center rounded-xl bg-black/35 text-foreground/70 ring-1 ring-white/5">
              <PieChart size={18} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-extrabold text-foreground">Gesamtportfolio</span>
              <span className="mt-0.5 block text-[9px] font-semibold text-foreground/40">Alle TCGs · Wert &amp; Verlauf</span>
            </span>
          </a>
        </div>
      )}
    </label>
  );
}
