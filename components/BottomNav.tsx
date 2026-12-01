'use client';

import { Home, Camera, Library, Settings } from 'lucide-react';
import { Tab } from '@/types';

const TABS: { id: Tab; label: string; Icon: typeof Home }[] = [
  { id: 'home', label: 'Home', Icon: Home },
  { id: 'scan', label: 'Scannen', Icon: Camera },
  { id: 'collection', label: 'Sammlung', Icon: Library },
  { id: 'settings', label: 'Einstellungen', Icon: Settings },
];

export default function BottomNav({
  active,
  onChange,
}: {
  active: Tab;
  onChange: (tab: Tab) => void;
}) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-10 flex border-t border-edge bg-surface">
      {TABS.map(({ id, label, Icon }) => (
        <button
          key={id}
          onClick={() => onChange(id)}
          aria-label={label}
          className={`flex flex-1 flex-col items-center gap-1 py-3 text-[11px] transition-colors ${
            active === id ? 'text-primary' : 'text-dim'
          }`}
        >
          <Icon size={20} />
          {label}
        </button>
      ))}
    </nav>
  );
}
