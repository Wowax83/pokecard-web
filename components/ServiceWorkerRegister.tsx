'use client';

import { useEffect } from 'react';

export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') return;
    if (!('serviceWorker' in navigator)) return;
    const reg = () => {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/', updateViaCache: 'none' })
        .then((r) => r.update().catch(() => {}))
        .catch(() => {});
    };
    reg();
    const t = window.setTimeout(reg, 2500);
    return () => window.clearTimeout(t);
  }, []);

  // Hochformat erzwingen:
  // 1) Screen-Orientation-Lock (installierte PWA / Chromium mit Berechtigung)
  // 2) CSS-Klasse force-portrait (rotiert die Oberfläche zurück, wenn das Gerät quer steht)
  useEffect(() => {
    const lockPortrait = () => {
      try {
        const so = getOrientation();
        if (so && typeof so.lock === 'function') {
          so.lock('portrait').catch(() => {});
        }
      } catch {
        /* Browser unterstützt Lock nicht → CSS-Fallback */
      }
    };

    const applyPortrait = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const touch =
        (navigator.maxTouchPoints || 0) > 0 ||
        'ontouchstart' in window ||
        window.matchMedia('(pointer: coarse)').matches;
      const isPhone = Math.min(w, h) <= 640 && touch;
      const needsRotate = isPhone && w > h;
      document.documentElement.classList.toggle('force-portrait', needsRotate);
      if (needsRotate) lockPortrait();
    };

    applyPortrait();
    lockPortrait();

    const onVis = () => {
      if (document.visibilityState === 'visible') {
        applyPortrait();
        lockPortrait();
      }
    };
    const onGesture = () => lockPortrait();
    window.addEventListener('resize', applyPortrait);
    window.addEventListener('orientationchange', applyPortrait);
    document.addEventListener('visibilitychange', onVis);
    document.addEventListener('pointerdown', onGesture, { passive: true });
    return () => {
      window.removeEventListener('resize', applyPortrait);
      window.removeEventListener('orientationchange', applyPortrait);
      document.removeEventListener('visibilitychange', onVis);
      document.removeEventListener('pointerdown', onGesture);
      document.documentElement.classList.remove('force-portrait');
    };
  }, []);

  return null;
}

type LockableOrientation = ScreenOrientation & { lock?: (orientation: string) => Promise<void> };

function getOrientation(): LockableOrientation | null {
  const o = (screen as Screen & { orientation?: LockableOrientation }).orientation;
  return o || null;
}
