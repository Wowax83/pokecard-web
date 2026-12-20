'use client';

import { Home, Camera, Library, Settings } from 'lucide-react';
import { Tab } from '@/types';
import { useLanguage } from '@/lib/i18n';

const TABS: { id: Tab; labelKey: string; Icon: typeof Home }[] = [
  { id: 'home', labelKey: 'nav.home', Icon: Home },
  { id: 'scan', labelKey: 'nav.scan', Icon: Camera },
  { id: 'collection', labelKey: 'nav.collection', Icon: Library },
  { id: 'settings', labelKey: 'nav.settings', Icon: Settings },
];

export default function BottomNav({
  active,
  onChange,
}: {
  active: Tab;
  onChange: (tab: Tab) => void;
}) {
  const { t } = useLanguage();
  return (
    <nav className="fixed inset-x-3 bottom-3 z-20 flex rounded-2xl border border-edge bg-surface/90 px-1.5 py-1.5 shadow-[0_14px_40px_-14px_rgba(0,0,0,0.95)] backdrop-blur-xl">
      {TABS.map(({ id, labelKey, Icon }) => (
        <button
          key={id}
          onClick={() => onChange(id)}
          aria-label={t(labelKey)}
          className={`flex flex-1 flex-col items-center gap-0.5 rounded-xl py-2 text-[10px] font-semibold transition-colors ${
            active === id ? 'bg-primary/15 text-primary' : 'text-dim'
          }`}
        >
          <Icon size={20} strokeWidth={active === id ? 2.4 : 2} />
          {t(labelKey)}
        </button>
      ))}
    </nav>
  );
}
