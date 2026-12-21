'use client';

import { Home, Library, Settings, ScanLine, BookOpen } from 'lucide-react';
import { Tab } from '@/types';
import { useLanguage } from '@/lib/i18n';

type NavItem = { id: Tab; labelKey: string; Icon: typeof Home };

const LEFT: NavItem[] = [
  { id: 'home', labelKey: 'nav.home', Icon: Home },
  { id: 'collection', labelKey: 'nav.collection', Icon: Library },
];

const RIGHT: NavItem[] = [
  { id: 'pokedex', labelKey: 'nav.pokedex', Icon: BookOpen },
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

  const tabBtn = ({ id, labelKey, Icon }: NavItem) => (
    <button
      key={id}
      onClick={() => onChange(id)}
      aria-label={t(labelKey)}
      className={`flex flex-col items-center gap-0.5 rounded-xl py-2 text-[9px] font-semibold transition-colors ${
        active === id ? 'bg-primary/15 text-primary' : 'text-dim'
      }`}
    >
      <Icon size={20} strokeWidth={active === id ? 2.4 : 2} />
      <span className="max-w-full truncate leading-none">{t(labelKey)}</span>
    </button>
  );

  return (
    <nav className="fixed inset-x-3 bottom-3 z-20 grid grid-cols-5 items-center rounded-2xl border border-edge bg-surface/90 px-1.5 py-2 shadow-[0_14px_40px_-14px_rgba(0,0,0,0.95)] backdrop-blur-xl">
      {LEFT.map(tabBtn)}
      {/* Kamera-Button: mittig, groß, ragt über die Nav hinaus */}
      <button
        onClick={() => onChange('scan')}
        aria-label={t('nav.scan')}
        className={`relative -top-1.5 mx-auto flex h-[56px] w-[56px] items-center justify-center rounded-full border-4 border-background bg-primary text-background shadow-[0_10px_26px_-6px_var(--primary)] transition active:scale-95 ${
          active === 'scan' ? 'ring-2 ring-primary/60' : ''
        }`}
      >
        <ScanLine size={27} strokeWidth={2.3} />
      </button>
      {RIGHT.map(tabBtn)}
    </nav>
  );
}
