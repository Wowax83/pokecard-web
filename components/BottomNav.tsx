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
    <nav className="fixed bottom-0 left-0 right-0 z-10 flex border-t border-edge bg-surface/90 backdrop-blur-md">
      {TABS.map(({ id, labelKey, Icon }) => (
        <button
          key={id}
          onClick={() => onChange(id)}
          aria-label={t(labelKey)}
          className={`flex flex-1 flex-col items-center gap-1 py-3 text-[11px] transition-colors ${
            active === id ? 'text-primary' : 'text-dim'
          }`}
        >
          <Icon size={20} />
          {t(labelKey)}
        </button>
      ))}
    </nav>
  );
}
