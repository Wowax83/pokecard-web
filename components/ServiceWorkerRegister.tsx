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

  // Hochformat erzwingen: Screen-Orientation-Lock (installierte PWA/Android),
  // für Browser-Tabs greift der CSS-Fallback in globals.css.
  useEffect(() => {
    const lockPortrait = () => {
      try {
        const so = typeOf(screen);
        if (so && typeof so.lock === 'function') {
          so.lock('portrait').catch(() => {});
        }
      } catch {
        /* Browser unterstützt Lock nicht → CSS-Fallback */
      }
    };
    lockPortrait();
    const onVis = () => {
      if (document.visibilityState === 'visible') lockPortrait();
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('orientationchange', lockPortrait);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('orientationchange', lockPortrait);
    };
  }, []);

  return null;
}

type LockableOrientation = ScreenOrientation & { lock?: (orientation: string) => Promise<void> };

function typeOf(s: Screen): LockableOrientation | null {
  const o = (s as Screen & { orientation?: LockableOrientation }).orientation;
  return o || null;
}
