'use client';

import { useEffect } from 'react';

/** Sperrt das Scrollen der darunterliegenden Seite, solange eine Vollbild-Ansicht offen ist. */
export function useScrollLock(active = true) {
  useEffect(() => {
    if (!active) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverscroll = document.documentElement.style.overscrollBehavior;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overscrollBehavior = 'none';
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overscrollBehavior = prevHtmlOverscroll;
    };
  }, [active]);
}
