import { getPushKey, getPushStatus, subscribePush, unsubscribePush } from '@/lib/api';

function isIOS(): boolean {
  if (typeof navigator === 'undefined') return false;
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function pushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export function pushPermission(): NotificationPermission | 'unsupported' {
  if (!pushSupported()) return 'unsupported';
  return Notification.permission;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(base64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

/** Service Worker explizit registrieren und mit Timeout auf „aktiv“ warten. */
async function ensureServiceWorker(): Promise<ServiceWorkerRegistration> {
  if (!('serviceWorker' in navigator)) throw new Error('Service Worker nicht verfügbar');
  try {
    await navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' });
  } catch {
    /* evtl. schon registriert → ready probiert es trotzdem */
  }
  const ready = navigator.serviceWorker.ready;
  const timeout = new Promise<never>((_, rej) =>
    setTimeout(() => rej(new Error('Service Worker wird nicht aktiv (Timeout)')), 10000),
  );
  return Promise.race([ready, timeout]) as Promise<ServiceWorkerRegistration>;
}

export async function currentPushSubscription(): Promise<PushSubscription | null> {
  if (!pushSupported()) return null;
  try {
    const reg = await ensureServiceWorker();
    return await reg.pushManager.getSubscription();
  } catch {
    return null;
  }
}

export async function enableWebPush(): Promise<{ ok: boolean; message: string }> {
  if (isIOS() && !isStandalone()) {
    return {
      ok: false,
      message:
        'iPhone: Push geht nur in der installierten App – in Safari „Teilen“ → „Zum Home-Bildschirm“ → dann aus der Home-Bildschirm-App aktivieren.',
    };
  }
  if (!pushSupported()) {
    return {
      ok: false,
      message: 'Push wird von diesem Browser nicht unterstützt (HTTPS erforderlich; ggf. Home-Bildschirm-App nutzen).',
    };
  }
  try {
    const perm =
      Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    if (perm !== 'granted') {
      return { ok: false, message: 'Benachrichtigungen wurden nicht erlaubt (Browser-Einstellungen prüfen).' };
    }
    const { key, enabled } = await getPushKey();
    if (!enabled || !key) return { ok: false, message: 'Push ist serverseitig nicht verfügbar' };

    const reg = await ensureServiceWorker();
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      try {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(key) as BufferSource,
        });
      } catch (e) {
        const err = e as Error;
        return {
          ok: false,
          message: `Abo fehlgeschlagen: ${err.name || 'Fehler'}${err.message ? ` – ${err.message}` : ''}`,
        };
      }
    }
    const json = sub.toJSON() as { endpoint?: string; keys?: { p256dh?: string; auth?: string } };
    if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
      return { ok: false, message: 'Ungültige Push-Subscription vom Browser erhalten' };
    }
    await subscribePush({ endpoint: json.endpoint, keys: { p256dh: json.keys.p256dh, auth: json.keys.auth } });
    const st = await getPushStatus();
    if (st.devices < 1) return { ok: false, message: 'Abo konnte nicht gespeichert werden' };
    return {
      ok: true,
      message: st.devices > 1 ? `Push aktiviert (${st.devices} Geräte)` : 'Push-Benachrichtigungen aktiviert',
    };
  } catch (e) {
    const err = e as Error;
    console.error('Push aktivieren fehlgeschlagen:', e);
    return {
      ok: false,
      message: `Push konnte nicht aktiviert werden: ${err.name || ''} ${err.message || ''}`.trim(),
    };
  }
}

export async function disableWebPush(): Promise<{ ok: boolean; message: string }> {
  try {
    const sub = await currentPushSubscription();
    if (sub) {
      await unsubscribePush(sub.endpoint).catch(() => {});
      await sub.unsubscribe().catch(() => {});
    }
    await unsubscribePush().catch(() => {});
    return { ok: true, message: 'Push-Benachrichtigungen deaktiviert' };
  } catch {
    return { ok: false, message: 'Deaktivieren fehlgeschlagen' };
  }
}
