'use client';

import { List, LayoutGrid } from 'lucide-react';

export default function ViewToggle({
  view,
  onChange,
}: {
  view: 'list' | 'grid';
  onChange: (v: 'list' | 'grid') => void;
}) {
  return (
    <div className="flex shrink-0 rounded-full border border-edge bg-surface p-0.5">
      <button
        onClick={() => onChange('list')}
        aria-label="Listenansicht"
        className={`rounded-full p-1.5 ${
          view === 'list' ? 'bg-surface-light text-foreground' : 'text-dim'
        }`}
      >
        <List size={16} />
      </button>
      <button
        onClick={() => onChange('grid')}
        aria-label="Kachelansicht"
        className={`rounded-full p-1.5 ${
          view === 'grid' ? 'bg-surface-light text-foreground' : 'text-dim'
        }`}
      >
        <LayoutGrid size={16} />
      </button>
    </div>
  );
}
