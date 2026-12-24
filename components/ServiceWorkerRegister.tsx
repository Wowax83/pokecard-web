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
  return null;
}
