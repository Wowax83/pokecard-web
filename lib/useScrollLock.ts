'use client';

import { useEffect } from 'react';

let lockCount = 0;
let prevBodyOverflow = '';
let prevOverscroll = '';

/** Sperrt das Scrollen der darunterliegenden Seite, solange eine Vollbild-Ansicht offen ist (referenzgezählt). */
export function useScrollLock(active = true) {
  useEffect(() => {
    if (!active || typeof document === 'undefined') return;
    if (lockCount === 0) {
      prevBodyOverflow = document.body.style.overflow;
      prevOverscroll = document.documentElement.style.overscrollBehavior;
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overscrollBehavior = 'none';
    }
    lockCount += 1;
    return () => {
      lockCount = Math.max(0, lockCount - 1);
      if (lockCount === 0) {
        document.body.style.overflow = prevBodyOverflow;
        document.documentElement.style.overscrollBehavior = prevOverscroll;
      }
    };
  }, [active]);
}
