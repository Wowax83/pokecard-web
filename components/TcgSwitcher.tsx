'use client';

export type TcgId = 'pokemon' | 'one-piece' | 'magic';

export default function TcgSwitcher({ value, onChange }: { value: TcgId; onChange: (next: TcgId) => void }) {
  return (
    <label className="inline-flex items-center gap-1.5 rounded-full border border-edge/80 bg-surface/90 px-2.5 py-1 text-[10px] font-bold text-dim shadow-lg backdrop-blur-xl">
      <span className="uppercase tracking-wider text-dim/80">TCG</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as TcgId)}
        className="cursor-pointer rounded-full bg-transparent text-[11px] font-extrabold text-foreground outline-none"
        aria-label="Trading Card Game wählen"
      >
        <option value="pokemon" className="bg-surface text-foreground">Pokémon</option>
        <option value="one-piece" className="bg-surface text-foreground">One Piece</option>
        <option value="magic" className="bg-surface text-foreground">Magic</option>
      </select>
    </label>
  );
}
