'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Check } from 'lucide-react';

export type TcgId = 'pokemon' | 'one-piece' | 'magic';

const OPTIONS: { id: TcgId; label: string; short: string; dot: string; ring: string }[] = [
  { id: 'pokemon', label: 'Pokémon', short: 'PKM', dot: 'bg-[#2ee6d6]', ring: 'shadow-[0_0_10px_rgba(46,230,214,0.7)]' },
  { id: 'one-piece', label: 'One Piece', short: 'OP', dot: 'bg-[#f97316]', ring: 'shadow-[0_0_10px_rgba(249,115,22,0.7)]' },
  { id: 'magic', label: 'Magic', short: 'MTG', dot: 'bg-[#22c55e]', ring: 'shadow-[0_0_10px_rgba(34,197,94,0.7)]' },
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
        <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${current.dot} ${current.ring}`} />
        <span className="flex flex-col items-start leading-none">
          <span className="text-[7px] font-bold uppercase tracking-[0.18em] text-dim">TCG</span>
          <span className="mt-0.5 flex items-center gap-1.5">
            {current.label}
            <span className="rounded-md bg-primary/15 px-1 py-0.5 text-[8px] font-black tracking-wide text-primary">{current.short}</span>
          </span>
        </span>
        <ChevronDown size={14} className={`ml-0.5 shrink-0 text-dim transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="TCG auswählen"
          className="absolute left-0 z-[90] mt-2 w-44 overflow-hidden rounded-2xl border border-edge bg-surface/95 p-1.5 shadow-[0_18px_48px_-16px_rgba(0,0,0,0.95)] backdrop-blur-2xl"
        >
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
                className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[12px] font-extrabold transition ${
                  active ? 'bg-primary/15 text-primary' : 'text-foreground/80 hover:bg-surface-light'
                }`}
              >
                <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${o.dot} ${active ? o.ring : 'opacity-70'}`} />
                <span className="flex-1">{o.label}</span>
                <span className={`rounded-md px-1 py-0.5 text-[8px] font-black tracking-wide ${active ? 'bg-primary/20 text-primary' : 'bg-surface-light text-dim'}`}>
                  {o.short}
                </span>
                {active && <Check size={14} className="shrink-0 text-primary" />}
              </button>
            );
          })}
          <a
            href="/portfolio"
            onClick={() => setOpen(false)}
            className="mt-1 flex w-full items-center gap-2.5 rounded-xl border-t border-edge/60 px-2.5 py-2 text-left text-[11px] font-extrabold text-foreground/75 transition hover:bg-surface-light"
          >
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-white/70" />
            Gesamtportfolio
          </a>
        </div>
      )}
    </label>
  );
}
