import { getPushKey, getPushStatus, subscribePush, unsubscribePush } from '@/lib/api';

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

export async function currentPushSubscription(): Promise<PushSubscription | null> {
  if (!pushSupported()) return null;
  try {
    const reg = await navigator.serviceWorker.ready;
    return await reg.pushManager.getSubscription();
  } catch {
    return null;
  }
}

export async function enableWebPush(): Promise<{ ok: boolean; message: string }> {
  if (!pushSupported()) {
    return {
      ok: false,
      message: 'Push nicht unterstützt – iPhone: Seite erst „Zum Home-Bildschirm“ hinzufügen, dann hier aktivieren',
    };
  }
  try {
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') return { ok: false, message: 'Benachrichtigungen wurden nicht erlaubt' };
    const { key } = await getPushKey();
    if (!key) return { ok: false, message: 'Push ist serverseitig nicht verfügbar' };
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(key) as BufferSource,
      });
    }
    await subscribePush(sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } });
    const st = await getPushStatus();
    return { ok: true, message: st.devices > 1 ? `Push aktiviert (${st.devices} Geräte)` : 'Push-Benachrichtigungen aktiviert' };
  } catch (e) {
    console.error(e);
    return { ok: false, message: 'Push konnte nicht aktiviert werden' };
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
