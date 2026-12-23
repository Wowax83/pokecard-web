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

  const tabBtn = ({ id, labelKey, Icon }: NavItem) => {
    const act = active === id;
    return (
      <button
        key={id}
        onClick={() => onChange(id)}
        aria-label={t(labelKey)}
        className={`relative flex flex-col items-center gap-0.5 rounded-2xl py-2 text-[9px] font-semibold transition-all duration-200 ${
          act
            ? 'bg-gradient-to-b from-primary/25 to-primary/10 text-primary shadow-[0_0_18px_-8px_var(--primary)]'
            : 'text-dim hover:text-foreground/80'
        }`}
      >
        <Icon size={20} strokeWidth={act ? 2.4 : 2} />
        <span className="max-w-full truncate leading-none">{t(labelKey)}</span>
        {act && (
          <span className="absolute bottom-0.5 h-[2px] w-5 rounded-full bg-primary/85" />
        )}
      </button>
    );
  };

  return (
    <nav
      style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
      className="bottom-nav fixed bottom-3 left-1/2 z-20 grid w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2 grid-cols-5 items-center rounded-[26px] border border-edge/60 bg-surface/85 px-1.5 py-2 shadow-[0_18px_46px_-16px_rgba(0,0,0,0.55)] backdrop-blur-2xl"
    >
      {LEFT.map(tabBtn)}
      {/* Kamera-Button: mittig, groß, ragt über die Nav hinaus */}
      <button
        onClick={() => onChange('scan')}
        aria-label={t('nav.scan')}
        className={`relative -top-1.5 mx-auto flex h-[56px] w-[56px] items-center justify-center rounded-full border-4 border-background bg-gradient-to-b from-primary to-primary/85 text-background shadow-[0_12px_28px_-6px_var(--primary)] transition hover:brightness-110 active:scale-95 ${
          active === 'scan' ? 'ring-2 ring-primary/60' : ''
        }`}
      >
        <ScanLine size={27} strokeWidth={2.3} />
      </button>
      {RIGHT.map(tabBtn)}
    </nav>
  );
}
