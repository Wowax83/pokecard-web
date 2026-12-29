'use client';

import { useEffect, useState } from 'react';

export default function ServiceWorkerRegister() {
  const [updateReady, setUpdateReady] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') return;
    if (!('serviceWorker' in navigator)) return;
    let timer = 0;
    const watch = (r: ServiceWorkerRegistration) => {
      if (r.waiting) setUpdateReady(true);
      r.addEventListener('updatefound', () => {
        const nw = r.installing;
        if (!nw) return;
        nw.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) setUpdateReady(true);
        });
      });
    };
    const reg = () => {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/', updateViaCache: 'none' })
        .then((r) => {
          watch(r);
          r.update().catch(() => {});
        })
        .catch(() => {});
    };
    // Neuer Service Worker hat übernommen → einmal neu laden, damit keine alten Daten/Chunks hängen bleiben
    let reloaded = false;
    const onCtrl = () => {
      if (reloaded) return;
      reloaded = true;
      try {
        if (sessionStorage.getItem('sw_reloaded') === '1') return;
        sessionStorage.setItem('sw_reloaded', '1');
        window.location.reload();
      } catch {
        window.location.reload();
      }
    };
    navigator.serviceWorker.addEventListener('controllerchange', onCtrl);
    reg();
    timer = window.setTimeout(reg, 2500);
    const onVis = () => {
      if (document.visibilityState === 'visible') navigator.serviceWorker.getRegistration().then((r) => r?.update().catch(() => {})).catch(() => {});
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVis);
      navigator.serviceWorker.removeEventListener('controllerchange', onCtrl);
    };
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

  if (!updateReady) return null;
  return (
    <div className="fixed bottom-24 left-1/2 z-[90] flex -translate-x-1/2 items-center gap-2 rounded-full border border-primary/40 bg-[#081120]/95 px-3 py-2 text-[11px] font-bold text-foreground shadow-xl backdrop-blur-xl">
      <span>Neue Version verfügbar</span>
      <button
        onClick={() => {
          navigator.serviceWorker.getRegistration().then((r) => {
            r?.waiting?.postMessage({ type: 'SKIP_WAITING' });
            window.setTimeout(() => window.location.reload(), 400);
          });
        }}
        className="rounded-full bg-primary px-3 py-1 text-[11px] font-extrabold text-background"
      >
        Neu laden
      </button>
    </div>
  );
}

type LockableOrientation = ScreenOrientation & { lock?: (orientation: string) => Promise<void> };

function getOrientation(): LockableOrientation | null {
  const o = (screen as Screen & { orientation?: LockableOrientation }).orientation;
  return o || null;
}
