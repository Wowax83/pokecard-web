'use client';

import { useEffect } from 'react';

/** Sperrt das Scrollen der darunterliegenden Seite, solange eine Vollbild-Ansicht offen ist. */
export function useScrollLock(active = true) {
  useEffect(() => {
    if (!active) return;
    const prevBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevBodyOverflow;
    };
  }, [active]);
}
