'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Home, Library, Settings, ScanLine, BookOpen, ArrowLeftRight } from 'lucide-react';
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

const RIGHT_WITH_TRADE: NavItem[] = [
  { id: 'trade', labelKey: 'nav.trade', Icon: ArrowLeftRight },
  { id: 'settings', labelKey: 'nav.settings', Icon: Settings },
];

export default function BottomNav({
  active,
  onChange,
  hidePokedex = false,
  hideScan = false,
  orange = false,
  green = false,
}: {
  active: Tab;
  onChange: (tab: Tab) => void;
  hidePokedex?: boolean;
  hideScan?: boolean;
  orange?: boolean;
  green?: boolean;
}) {
  const { t } = useLanguage();
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const tabBtn = ({ id, labelKey, Icon }: NavItem) => {
    const act = active === id;
    const displayLabel = id === 'trade' ? 'Trade' : t(labelKey);
    return (
      <button
        key={id}
        onClick={() => onChange(id)}
        aria-label={displayLabel}
        className={`relative flex flex-col items-center gap-0.5 rounded-2xl py-2 text-[9px] font-semibold transition-all duration-200 ${
          act
            ? 'text-primary drop-shadow-[0_0_10px_rgba(46,230,214,0.75)]'
            : 'text-dim hover:text-foreground/80'
        }`}
      >
        <Icon size={20} strokeWidth={act ? 2.4 : 2} />
        <span className="max-w-full truncate leading-none">{displayLabel}</span>
        {act && (
          <span className="absolute bottom-0 h-[2.5px] w-6 rounded-full bg-primary shadow-[0_0_12px_2px_rgba(46,230,214,0.7)]" />
        )}
      </button>
    );
  };

  const nav = (
    <nav
      style={{
        position: 'fixed',
        bottom: 'calc(0.75rem + env(safe-area-inset-bottom, 0px))',
        left: '50%',
        transform: 'translateX(-50%)',
        WebkitTransform: 'translateX(-50%)',
      }}
      className={`bottom-nav fixed left-1/2 z-[45] grid w-[calc(100%-1.5rem)] max-w-md grid-cols-5 items-center rounded-[26px] border border-primary/20 bg-[#081120]/80 px-1.5 py-2 shadow-[0_18px_46px_-16px_rgba(0,0,0,0.7),0_0_28px_-14px_rgba(46,230,214,0.55)] backdrop-blur-2xl ${orange ? 'op-nav' : ''} ${green ? 'mg-nav' : ''}`}
    >
      {LEFT.map(tabBtn)}
      {/* Kamera-Button: mittig, groß, ragt über die Nav hinaus */}
      {hideScan ? (
        <span className="block h-[56px] w-[56px]" aria-hidden />
      ) : (
        <button
          onClick={() => onChange('scan')}
          aria-label={t('nav.scan')}
          className={`relative -top-1.5 mx-auto flex h-[56px] w-[56px] items-center justify-center rounded-full border-4 border-background bg-gradient-to-b from-primary to-primary/85 text-background shadow-[0_12px_28px_-6px_var(--primary)] transition hover:brightness-110 active:scale-95 ${
            active === 'scan' ? 'ring-2 ring-primary/60' : ''
          }`}
        >
          <ScanLine size={27} strokeWidth={2.3} />
        </button>
      )}
      {(hidePokedex ? RIGHT_WITH_TRADE : RIGHT).map(tabBtn)}
    </nav>
  );

  // Portal direkt in <body>: löst das iOS-Safari-Problem, dass position:fixed
  // innerhalb animierter/transformierter Container beim Scrollen mitscrollt.
  if (!mounted) return null;
  return createPortal(nav, document.body);
}
