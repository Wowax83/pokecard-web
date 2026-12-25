'use client';

import { useEffect } from 'react';

const API = process.env.NEXT_PUBLIC_API_URL || 'https://cards.merdia.de';

export default function ErrorTelemetry() {
  useEffect(() => {
    const recent: number[] = [];
    const send = (message: string, source: string) => {
      if (!message) return;
      const now = Date.now();
      while (recent.length && now - recent[0] > 30000) recent.shift();
      if (recent.length >= 3) return; // max. 3 Meldungen pro 30 s
      recent.push(now);
      const msg = message.slice(0, 380);
      if (/ResizeObserver|AbortError|NetworkError|Failed to fetch|Load failed|signal is aborted/i.test(msg)) return;
      try {
        fetch(`${API}/api/telemetry/error`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: msg, source, context: `${location.pathname}`.slice(0, 200) }),
          keepalive: true,
        }).catch(() => {});
      } catch {
        /* ignore */
      }
    };
    const onError = (e: ErrorEvent) => send(e.message || 'Unbekannter Fehler', 'window.error');
    const onReject = (e: PromiseRejectionEvent) => {
      const r = e.reason;
      send(r instanceof Error ? r.message : String(r || 'Promise rejection'), 'unhandledrejection');
    };
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onReject);
    return () => {
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onReject);
    };
  }, []);
  return null;
}
