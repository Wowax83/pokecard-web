'use client';

import { useEffect, useState } from 'react';
import PokeLogo from '@/components/PokeLogo';
import {
  Bell,
  Coins,
  Database,
  Download,
  Globe,
  Info,
  LogOut,
  Moon,
  Palette,
  RefreshCw,
  Share2,
  Sun,
  FileText,
  Trash2,
  Upload,
  User as UserIcon,
} from 'lucide-react';
import {
  AuthUser,
  getCollection,
  login,
  register,
  logout,
  exportCollectionCsv,
  importCollectionCsv,
  getPushPrefs,
  updatePushPrefs,
  createShareLink,
  getPushStatus,
  sendTestPush,
  CURRENCY_OPTIONS,
  getSelectedCurrency,
  setSelectedCurrency,
  refreshFxRates,
  getSystemStatus,
  getShareProfile,
  updateShareProfile,
  uploadShareAvatar,
  deleteShareAvatar,
  type CurrencyCode,
  getPushHistory,
} from '@/lib/api';
import { enableWebPush, disableWebPush } from '@/lib/push';
import SalesSection from '@/components/SalesSection';
import { useLanguage } from '@/lib/i18n';

type Theme = 'dark' | 'light';

type SettingsLang = 'de' | 'en' | 'es' | 'fr' | 'it' | 'nl';
const SETTINGS_I18N: Record<string, Record<SettingsLang, string>> = {
  appearance: { de: 'Darstellung', en: 'Appearance', es: 'Apariencia', fr: 'Apparence', it: 'Aspetto', nl: 'Weergave' },
  notifications: { de: 'Benachrichtigungen', en: 'Notifications', es: 'Notificaciones', fr: 'Notifications', it: 'Notifiche', nl: 'Meldingen' },
  data: { de: 'Sammlung & Daten', en: 'Collection & data', es: 'Colección y datos', fr: 'Collection et données', it: 'Collezione e dati', nl: 'Collectie & gegevens' },
  about: { de: 'Über', en: 'About', es: 'Acerca de', fr: 'À propos', it: 'Informazioni', nl: 'Over' },
  currency: { de: 'Währung', en: 'Currency', es: 'Moneda', fr: 'Devise', it: 'Valuta', nl: 'Valuta' },
  currencyHint: {
    de: 'Preise werden aus EUR umgerechnet (tagesaktueller Kurs) und überall in der gewählten Währung angezeigt.',
    en: 'Prices are converted from EUR (daily rate) and shown everywhere in the selected currency.',
    es: 'Los precios se convierten desde EUR (tipo diario) y se muestran en todos lados en la moneda elegida.',
    fr: 'Les prix sont convertis depuis EUR (taux du jour) et affichés partout dans la devise choisie.',
    it: 'I prezzi vengono convertiti da EUR (tasso giornaliero) e mostrati ovunque nella valuta scelta.',
    nl: 'Prijzen worden omgerekend vanuit EUR (dagkoers) en overal in de gekozen valuta getoond.',
  },
  appearanceLabel: { de: 'Erscheinungsbild', en: 'Appearance', es: 'Tema', fr: 'Apparence', it: 'Tema', nl: 'Weergave' },
  dark: { de: 'Dunkel', en: 'Dark', es: 'Oscuro', fr: 'Sombre', it: 'Scuro', nl: 'Donker' },
  light: { de: 'Hell', en: 'Light', es: 'Claro', fr: 'Clair', it: 'Chiaro', nl: 'Licht' },
  cardLangHint: {
    de: 'Bevorzugte Sprache für neue Karten (Scan & Suche)',
    en: 'Preferred language for new cards (scan & search)',
    es: 'Idioma preferido para nuevas cartas (escaneo y búsqueda)',
    fr: 'Langue préférée pour les nouvelles cartes (scan et recherche)',
    it: 'Lingua preferita per le nuove carte (scansione e ricerca)',
    nl: 'Voorkeurstaal voor nieuwe kaarten (scan & zoeken)',
  },
  priceChanges: { de: 'Preisänderungen', en: 'Price changes', es: 'Cambios de precio', fr: 'Variations de prix', it: 'Variazioni di prezzo', nl: 'Prijsveranderingen' },
  wishlistAlerts: { de: 'Wunschliste', en: 'Wishlist', es: 'Lista de deseos', fr: 'Liste de souhaits', it: 'Lista dei desideri', nl: 'Verlanglijst' },
  pushDevice: { de: 'Push aufs Gerät', en: 'Push to device', es: 'Push al dispositivo', fr: 'Push sur l’appareil', it: 'Push sul dispositivo', nl: 'Push naar apparaat' },
  pushWhich: { de: 'Welche Push-Nachrichten?', en: 'Which push notifications?', es: '¿Qué notificaciones push?', fr: 'Quelles notifications push ?', it: 'Quali notifiche push?', nl: 'Welke pushmeldingen?' },
  testPush: { de: 'Test senden', en: 'Send test', es: 'Enviar prueba', fr: 'Envoyer un test', it: 'Invia test', nl: 'Test sturen' },
  disablePush: { de: 'Deaktivieren', en: 'Disable', es: 'Desactivar', fr: 'Désactiver', it: 'Disattiva', nl: 'Uitschakelen' },
  enablePush: { de: 'Push aktivieren', en: 'Enable push', es: 'Activar push', fr: 'Activer le push', it: 'Attiva push', nl: 'Push inschakelen' },
  priceUpdate: { de: 'Preis-Aktualisierung', en: 'Price updates', es: 'Actualización de precios', fr: 'Mise à jour des prix', it: 'Aggiornamento prezzi', nl: 'Prijsupdate' },
  automatic: { de: 'Automatisch', en: 'Automatic', es: 'Automático', fr: 'Automatique', it: 'Automatico', nl: 'Automatisch' },
  exportJson: { de: 'Sammlung exportieren (JSON)', en: 'Export collection (JSON)', es: 'Exportar colección (JSON)', fr: 'Exporter la collection (JSON)', it: 'Esporta collezione (JSON)', nl: 'Collectie exporteren (JSON)' },
  exportCsv: { de: 'Sammlung exportieren (CSV)', en: 'Export collection (CSV)', es: 'Exportar colección (CSV)', fr: 'Exporter la collection (CSV)', it: 'Esporta collezione (CSV)', nl: 'Collectie exporteren (CSV)' },
  importCsv: { de: 'Sammlung importieren (CSV)', en: 'Import collection (CSV)', es: 'Importar colección (CSV)', fr: 'Importer la collection (CSV)', it: 'Importa collezione (CSV)', nl: 'Collectie importeren (CSV)' },
  shareLink: { de: 'Öffentliches Profil / Sammlungs-Link', en: 'Public profile / collection link', es: 'Compartir enlace de colección', fr: 'Partager le lien de collection', it: 'Condividi link collezione', nl: 'Collectielink delen' },
  clearCache: { de: 'Cache leeren', en: 'Clear cache', es: 'Borrar caché', fr: 'Vider le cache', it: 'Svuota cache', nl: 'Cache wissen' },
  serverStatus: { de: 'Server-Status', en: 'Server status', es: 'Estado del servidor', fr: 'État du serveur', it: 'Stato server', nl: 'Serverstatus' },
  active: { de: 'aktiv', en: 'active', es: 'activo', fr: 'actif', it: 'attivo', nl: 'actief' },
  off: { de: 'aus', en: 'off', es: 'desactivado', fr: 'désactivé', it: 'spento', nl: 'uit' },
  online: { de: 'Online', en: 'Online', es: 'En línea', fr: 'En ligne', it: 'Online', nl: 'Online' },
  offline: { de: 'Offline', en: 'Offline', es: 'Sin conexión', fr: 'Hors ligne', it: 'Offline', nl: 'Offline' },
};

function settingsText(lang: string, key: string): string {
  const row = SETTINGS_I18N[key];
  if (!row) return key;
  return row[(lang as SettingsLang) || 'de'] || row.de || key;
}

type AuthMode = 'login' | 'register';

function readStoredTheme(): Theme {
  if (typeof window === 'undefined') return 'dark';
  try {
    const t = localStorage.getItem('theme');
    if (t === 'light' || t === 'dark') return t;
  } catch {
    /* ignore */
  }
  return 'dark';
}

function readFlag(key: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

function Toggle({
  on,
  onChange,
  label,
}: {
  on: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      onClick={() => onChange(!on)}
      role="switch"
      aria-checked={on}
      aria-label={label}
      className={`relative h-7 w-12 shrink-0 rounded-full ring-1 ring-inset transition-colors ${
        on ? 'bg-primary/90 ring-primary/40' : 'bg-surface-light ring-edge'
      }`}
    >
      <span
        className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,0.35)] transition-all duration-200 ${
          on ? 'left-[22px]' : 'left-0.5'
        }`}
      />
    </button>
  );
}

function SectionTitle({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-2 px-1">
      <div className="flex items-center gap-2.5">
        <span className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-primary/30 bg-gradient-to-br from-primary/25 via-primary/10 to-sky-500/10 text-primary shadow-[0_0_20px_-8px_var(--primary)]">
          {icon}
        </span>
        <span className="text-[15px] font-extrabold tracking-tight">{title}</span>
      </div>
      <span className="h-px flex-1 bg-gradient-to-r from-edge/80 to-transparent" />
    </div>
  );
}

type Props = {
  user: AuthUser | null;
  onLogin: (u: AuthUser) => void;
  onLogout: () => void;
  onOpenInventoryReport?: () => void;
};

const APP_VERSION = '1.0.0';

export default function Settings({ user, onLogin, onLogout, onOpenInventoryReport }: Props) {
  const { appLang, cardLang, setAppLang, setCardLang, t } = useLanguage();
  const s = (key: string) => settingsText(appLang, key);
  const [theme, setTheme] = useState<Theme>('dark');
  const [mode, setMode] = useState<AuthMode>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notifPrice, setNotifPrice] = useState(false);
  const [notifWishlist, setNotifWishlist] = useState(false);
  const [notice, setNotice] = useState('');
  const [cacheCleared, setCacheCleared] = useState(false);
  const [online, setOnline] = useState<boolean | null>(null);
  const [sharedUrl, setSharedUrl] = useState('');
  const [shareBio, setShareBio] = useState('');
  const [shareShowValue, setShareShowValue] = useState(true);
  const [shareAvatar, setShareAvatar] = useState('');
  const [shareSlug, setShareSlug] = useState('');
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [pushDevices, setPushDevices] = useState<number | null>(null);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushHistory, setPushHistory] = useState<{ id: number; title: string; body: string; created_at: string }[]>([]);
  const [importBusy, setImportBusy] = useState(false);
  const [pushPrefs, setPushPrefs] = useState<{ price_alerts: number; movers: number; trade_wish: number; price_alerts_op: number; price_alerts_mtg: number }>({
    price_alerts: 1,
    movers: 1,
    trade_wish: 1,
    price_alerts_op: 1,
    price_alerts_mtg: 1,
  });
  const [currency, setCurrencyState] = useState<CurrencyCode>('EUR');
  const [sysStatus, setSysStatus] = useState<{
    cards: number;
    sets: number;
    missing_prices: number;
    missing_images: number;
    price_checked_at: string;
    backups?: { name: string; size_mb: number; mtime: string }[];
    restore_test?: { ok?: boolean; time?: string; backup?: string; integrity?: string; cards?: number; sets?: number; error?: string };
    meta_updated?: string;
    cron_status?: { updated_at?: string; jobs?: { id?: string; name?: string; schedule?: string; enabled?: boolean; state?: string; last_run_at?: string | null; last_status?: string | null; last_error?: string; next_run_at?: string | null }[] };
    errors_24h?: number;
  } | null>(null);

  useEffect(() => {
    if (!user) return;
    getPushStatus()
      .then((d) => setPushDevices(d.devices))
      .catch(() => setPushDevices(0));
  }, [user]);

  useEffect(() => {
    if (!user) return;
    let alive = true;
    getPushPrefs()
      .then((r) => {
        if (alive) setPushPrefs({ price_alerts: r.price_alerts, movers: r.movers, trade_wish: r.trade_wish, price_alerts_op: r.price_alerts_op ?? 1, price_alerts_mtg: r.price_alerts_mtg ?? 1 });
      })
      .catch(() => {});
    getPushHistory()
      .then((r) => { if (alive) setPushHistory((r.events || []).slice(0, 8)); })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [user]);

  useEffect(() => {
    let alive = true;
    getSystemStatus()
      .then((d) => {
        if (alive && d && d.ok) setSysStatus(d);
      })
      .catch(() => {});
    getShareProfile()
      .then((d) => {
        if (alive && d && d.ok) {
          setShareBio(d.bio || '');
          setShareShowValue(d.show_value !== false);
          setShareAvatar(d.avatar_url || '');
          setShareSlug(d.slug || '');
          if (d.token) setSharedUrl(`${window.location.origin}${d.slug ? `/u/${d.slug}` : `/share/${d.token}`}`);
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    setCurrencyState(getSelectedCurrency());
  }, []);

  async function changeCurrency(code: CurrencyCode) {
    if (code === currency) return;
    setCurrencyState(code);
    await refreshFxRates();
    setSelectedCurrency(code);
    window.location.reload();
  }

  async function togglePushPref(key: 'price_alerts' | 'movers' | 'trade_wish' | 'price_alerts_op' | 'price_alerts_mtg', value: boolean) {
    const next = { ...pushPrefs, [key]: value ? 1 : 0 };
    setPushPrefs(next);
    try {
      const r = await updatePushPrefs({ [key]: value ? 1 : 0 });
      setPushPrefs({ price_alerts: r.price_alerts, movers: r.movers, trade_wish: r.trade_wish, price_alerts_op: r.price_alerts_op ?? 1, price_alerts_mtg: r.price_alerts_mtg ?? 1 });
    } catch {
      setPushPrefs(pushPrefs);
      setNotice('Push-Einstellung konnte nicht gespeichert werden');
    }
  }

  async function enablePush() {
    setPushBusy(true);
    try {
      const r = await enableWebPush();
      setNotice(r.message);
      if (r.ok) {
        const st = await getPushStatus();
        setPushDevices(st.devices);
      }
    } finally {
      setPushBusy(false);
    }
  }

  async function disablePush() {
    setPushBusy(true);
    try {
      const r = await disableWebPush();
      setNotice(r.message);
      const st = await getPushStatus();
      setPushDevices(st.devices);
    } finally {
      setPushBusy(false);
    }
  }

  async function testPush() {
    setPushBusy(true);
    try {
      const r = await sendTestPush();
      setNotice(
        r.sent
          ? `Test-Benachrichtigung gesendet (${r.sent} Gerät${r.sent > 1 ? 'e' : ''})`
          : r.error
            ? `Test fehlgeschlagen: ${r.error}`
            : 'Kein Gerät abonniert – erst „Push aktivieren“ drücken',
      );
      const st = await getPushStatus();
      setPushDevices(st.devices);
    } catch (e) {
      setNotice(`Test fehlgeschlagen: ${(e as Error).message || 'Fehler'}`);
    } finally {
      setPushBusy(false);
    }
  }

  useEffect(() => {
    const th = readStoredTheme();
    setTheme(th);
    document.documentElement.setAttribute('data-theme', th);
    setNotifPrice(readFlag('notif_price'));
    setNotifWishlist(readFlag('notif_wishlist'));
    fetch('https://cards.merdia.de/health')
      .then((r) => setOnline(r.ok))
      .catch(() => setOnline(false));
  }, []);

  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(''), 2500);
    return () => clearTimeout(id);
  }, [notice]);

  function toggleTheme() {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', next === 'dark' ? '#0d1117' : '#f5f5f7');
    try {
      localStorage.setItem('theme', next);
    } catch {
      /* ignore */
    }
  }

  async function requestNotifPermission() {
    try {
      if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
        await Notification.requestPermission();
      }
    } catch {
      /* ignore */
    }
  }

  function setNotif(key: 'notif_price' | 'notif_wishlist', v: boolean) {
    if (v) requestNotifPermission();
    try {
      localStorage.setItem(key, v ? '1' : '0');
    } catch {
      /* ignore */
    }
    if (key === 'notif_price') setNotifPrice(v);
    else setNotifWishlist(v);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const u =
        mode === 'login'
          ? await login(username, password)
          : await register(username, password);
      onLogin(u);
      setUsername('');
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Fehler');
    } finally {
      setBusy(false);
    }
  }

  async function exportCollection() {
    try {
      const cards = await getCollection();
      const blob = new Blob([JSON.stringify(cards, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `pokecard-sammlung-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setNotice('Sammlung als JSON exportiert');
    } catch {
      setNotice('Export fehlgeschlagen');
    }
  }

  async function exportCollectionCsvFile() {
    try {
      const blob = await exportCollectionCsv();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `pokecard-sammlung-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      setNotice('Sammlung als CSV exportiert');
    } catch {
      setNotice('CSV-Export fehlgeschlagen');
    }
  }

  async function importCollectionCsvFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportBusy(true);
    setNotice('Importiere Sammlung …');
    try {
      const r = await importCollectionCsv(file);
      setNotice(
        `Importiert: ${r.imported} neu, ${r.updated} ergänzt` +
          (r.skipped ? `, ${r.skipped} übersprungen` : '') +
          (r.errors?.length ? ` · ${r.errors[0]}` : ''),
      );
      window.setTimeout(() => window.location.reload(), 1400);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'CSV-Import fehlgeschlagen');
    } finally {
      setImportBusy(false);
    }
  }

  async function uploadAvatarFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAvatarBusy(true);
    try {
      const r = await uploadShareAvatar(file);
      if (r.avatar_url) setShareAvatar(r.avatar_url);
      if (r.slug) setShareSlug(r.slug);
      if (r.token) setSharedUrl(`${window.location.origin}${r.slug ? `/u/${r.slug}` : `/share/${r.token}`}`);
      setNotice('Profilbild gespeichert');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Profilbild fehlgeschlagen');
    } finally {
      setAvatarBusy(false);
    }
  }

  async function removeAvatar() {
    setAvatarBusy(true);
    try {
      await deleteShareAvatar();
      setShareAvatar('');
      setNotice('Profilbild entfernt');
    } catch {
      setNotice('Profilbild konnte nicht entfernt werden');
    } finally {
      setAvatarBusy(false);
    }
  }

  async function saveShareProfile() {
    try {
      const r = await updateShareProfile({ bio: shareBio, show_value: shareShowValue, slug: shareSlug });
      if ((r as { ok?: boolean; error?: string }).ok === false) throw new Error((r as { error?: string }).error || 'Speichern fehlgeschlagen');
      setShareBio(r.bio || '');
      setShareShowValue(r.show_value !== false);
      setShareSlug(r.slug || '');
      if (r.token) setSharedUrl(`${window.location.origin}${r.slug ? `/u/${r.slug}` : `/share/${r.token}`}`);
      setNotice('Profil gespeichert');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Profil konnte nicht gespeichert werden');
    }
  }

  async function openShareSettings() {
    setProfileOpen(true);
    if (!sharedUrl) {
      try {
        const r = await createShareLink();
        const url = `${window.location.origin}${(r as { slug?: string }).slug ? `/u/${(r as { slug?: string }).slug}` : `/share/${r.token}`}`;
        setSharedUrl(url);
        const prof = await getShareProfile();
        if (prof && prof.ok) {
          setShareSlug(prof.slug || '');
          setShareBio(prof.bio || '');
          setShareShowValue(prof.show_value !== false);
          setShareAvatar(prof.avatar_url || '');
        }
      } catch {
        /* Profil wird beim Speichern erstellt */
      }
    }
  }

  async function clearCache() {
    try {
      const keep = new Set(['token', 'theme', 'appLang', 'cardLang', 'currency', 'fx_rates', 'notif_price', 'notif_wishlist']);
      Object.keys(localStorage)
        .filter((k) => !keep.has(k))
        .forEach((k) => localStorage.removeItem(k));
      sessionStorage.clear();
      try {
        if (typeof caches !== 'undefined') {
          const keys = await caches.keys();
          await Promise.all(keys.map((k) => caches.delete(k)));
        }
      } catch { /* Cache Storage nicht verfügbar */ }
      setNotice('Cache geleert');
      setCacheCleared(true);
      window.setTimeout(() => setCacheCleared(false), 3000);
    } catch {
      setNotice('Cache konnte nicht geleert werden');
    }
  }

  return (
    <div className="px-4 pb-28 pt-5">
      <div className="relative mb-5 overflow-hidden rounded-3xl border border-edge/70 bg-gradient-to-br from-primary/20 via-surface/80 to-sky-500/10 p-4 shadow-[0_26px_60px_-34px_var(--primary)]">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-12 -top-16 h-40 w-40 rounded-full bg-primary/25 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-20 -left-10 h-36 w-36 rounded-full bg-sky-500/20 blur-3xl"
        />
        <div className="relative flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-primary/30 bg-background/40 shadow-inner">
              <PokeLogo size={40} />
            </span>
            <div className="min-w-0">
              <div className="bg-gradient-to-r from-primary via-emerald-300 to-sky-400 bg-clip-text text-[23px] font-black leading-none tracking-tight text-transparent">
                {t('settings.title')}
              </div>
              <div className="mt-1.5 text-[8px] font-bold uppercase tracking-[0.32em] text-dim">
                Konto · Design · App
              </div>
            </div>
          </div>
          <span className="rounded-full border border-primary/25 bg-background/40 px-2.5 py-1 text-[10px] font-extrabold text-primary backdrop-blur-sm">
            {user ? '@' + user.username.slice(0, 14) : 'Gast'}
          </span>
        </div>
        <p className="relative mt-3 text-[11px] leading-relaxed text-dim">
          Konto, Währung, Sprachen, Benachrichtigungen &amp; App-Infos an einem Ort.
        </p>
      </div>

      {notice && (
        <div className="mb-4 flex items-center gap-2 rounded-2xl border border-primary/25 bg-gradient-to-r from-primary/20 to-sky-500/10 px-4 py-3 text-[13px] font-semibold text-primary shadow-[0_14px_30px_-22px_var(--primary)]">
          <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />
          <span className="flex-1">{notice}</span>
        </div>
      )}

      {/* Konto */}
      <div className="mt-7">
        <SectionTitle icon={<UserIcon size={15} />} title={t('settings.account')} />
        <div className="glass p-4">
          {user ? (
            <div>
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-primary/30 bg-gradient-to-br from-primary/30 to-sky-500/15 text-lg font-extrabold text-primary shadow-[0_0_22px_-10px_var(--primary)]">
                  {user.username.slice(0, 2).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <div className="truncate text-base font-bold">{user.username}</div>
                  <div className="text-xs text-dim">Angemeldet · Sammlung synchronisiert</div>
                </div>
              </div>
              <button
                onClick={() => {
                  logout();
                  onLogout();
                }}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-loss/20 bg-loss/10 py-2.5 text-sm font-bold text-loss transition active:scale-[0.99]"
              >
                <LogOut size={15} /> {t('settings.logout')}
              </button>
            </div>
          ) : (
            <div>
              <div className="mb-3 flex rounded-lg bg-surface-light p-1">
                <button
                  onClick={() => setMode('login')}
                  className={`flex-1 rounded-md py-1.5 text-sm font-semibold ${
                    mode === 'login' ? 'bg-primary text-background' : 'text-dim'
                  }`}
                >
                  {t('settings.login')}
                </button>
                <button
                  onClick={() => setMode('register')}
                  className={`flex-1 rounded-md py-1.5 text-sm font-semibold ${
                    mode === 'register' ? 'bg-primary text-background' : 'text-dim'
                  }`}
                >
                  {t('settings.register')}
                </button>
              </div>
              <form onSubmit={handleSubmit} className="space-y-2">
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={t('settings.username')}
                  autoComplete="username"
                  className="w-full rounded-xl border border-edge/80 bg-background/60 px-3.5 py-2.5 text-sm outline-none transition focus:border-primary/70"
                />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={`${t('settings.password')} (mind. 6 Zeichen)`}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  className="w-full rounded-xl border border-edge/80 bg-background/60 px-3.5 py-2.5 text-sm outline-none transition focus:border-primary/70"
                />
                {error && <div className="text-xs text-loss">{error}</div>}
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full rounded-xl bg-gradient-to-r from-primary to-emerald-400 py-2.5 text-sm font-extrabold text-background shadow-[0_10px_24px_-12px_var(--primary)] transition active:scale-[0.99] disabled:opacity-50"
                >
                  {busy ? 'Bitte warten …' : mode === 'login' ? t('settings.login') : 'Konto erstellen'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* Darstellung */}
      <div className="mt-7">
        <SectionTitle icon={<Palette size={15} />} title={s('appearance')} />
        <div className="glass space-y-3 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-surface-light text-foreground/80">
                {theme === 'dark' ? <Moon size={16} /> : <Sun size={16} />}
              </span>
              <div>
                <div className="text-sm font-semibold">{s('appearanceLabel')}</div>
                <div className="text-xs text-dim">
                  {theme === 'dark' ? s('dark') : s('light')}
                </div>
              </div>
            </div>
            <Toggle on={theme === 'dark'} onChange={toggleTheme} label="Dunkel/Hell" />
          </div>

          <div className="border-t border-edge pt-3">
            <div className="mb-1.5 flex items-center gap-2 text-sm font-semibold">
              <Globe size={14} className="text-dim" /> {t('settings.appLang')}
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  ['de', 'Deutsch'],
                  ['en', 'English'],
                  ['es', 'Español'],
                  ['fr', 'Français'],
                  ['it', 'Italiano'],
                  ['nl', 'Nederlands'],
                ] as const
              ).map(([code, label]) => (
                <button
                  key={code}
                  onClick={() => setAppLang(code)}
                  className={`rounded-xl border px-2 py-2 text-[12px] font-bold transition active:scale-[0.98] ${
                    appLang === code ? 'border-primary/40 bg-gradient-to-r from-primary to-emerald-400 text-background shadow-[0_8px_20px_-12px_var(--primary)]' : 'border-edge/70 bg-surface-light/70 text-dim hover:text-foreground'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-edge pt-3">
            <div className="mb-1.5 text-sm font-semibold">{t('settings.cardLang')}</div>
            <div className="mb-2 text-xs text-dim">
              {s('cardLangHint')}
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {(
                [
                  ['de', 'Deutsch'],
                  ['en', 'English'],
                  ['ja', '日本語'],
                  ['zh', '中文'],
                ] as const
              ).map(([code, label]) => (
                <button
                  key={code}
                  onClick={() => setCardLang(code)}
                  className={`rounded-xl border px-2 py-2 text-[12px] font-bold transition active:scale-[0.98] ${
                    cardLang === code
                      ? 'border-primary/40 bg-gradient-to-r from-primary to-emerald-400 text-background shadow-[0_8px_20px_-12px_var(--primary)]'
                      : 'border-edge/70 bg-surface-light/70 text-dim hover:text-foreground'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-edge pt-3">
            <div className="mb-1.5 flex items-center gap-2 text-sm font-semibold">
              <Coins size={14} className="text-dim" /> {s('currency')}
            </div>
            <div className="mb-2 text-xs text-dim">
              {s('currencyHint')}
            </div>
            <select
              value={currency}
              onChange={(e) => changeCurrency(e.target.value as CurrencyCode)}
              className="w-full rounded-xl border border-edge/80 bg-background/60 px-3.5 py-2.5 text-sm outline-none transition focus:border-primary/70"
            >
              {CURRENCY_OPTIONS.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Benachrichtigungen */}
      <div className="mt-7">
        <SectionTitle icon={<Bell size={15} />} title={s('notifications')} />
        <div className="glass space-y-3 p-4">
          <div className="flex items-center justify-between">
            <div className="pr-4">
              <div className="text-sm font-semibold">{s('priceChanges')}</div>
              <div className="text-xs text-dim">
                Hinweis, wenn sich der Wert deiner Sammlung deutlich ändert
              </div>
            </div>
            <Toggle
              on={notifPrice}
              onChange={(v) => setNotif('notif_price', v)}
              label="Preisänderungen"
            />
          </div>
          <div className="flex items-center justify-between border-t border-edge pt-3">
            <div className="pr-4">
              <div className="text-sm font-semibold">{s('wishlistAlerts')}</div>
              <div className="text-xs text-dim">
                Erinnerung, wenn Karten auf deiner Wunschliste günstiger werden
              </div>
            </div>
            <Toggle
              on={notifWishlist}
              onChange={(v) => setNotif('notif_wishlist', v)}
              label="Wunschliste"
            />
          </div>
          <div className="border-t border-edge pt-3">
            <div className="flex items-start justify-between gap-3">
              <div className="pr-2">
                <div className="text-sm font-semibold">{s('pushDevice')}</div>
                <div className="text-xs text-dim">
                  Preisalarm bei Wunschziel &amp; Tagesbewegungen ab 10 % – auch wenn die App geschlossen ist
                </div>
              </div>
              {pushDevices !== null && pushDevices > 0 ? (
                <span className="shrink-0 rounded-full bg-gain/15 px-2 py-0.5 text-[10px] font-bold text-gain">
                  {s('active')}{pushDevices > 1 ? ` · ${pushDevices}` : ''}
                </span>
              ) : (
                <span className="shrink-0 rounded-full bg-surface-light px-2 py-0.5 text-[10px] font-bold text-dim">
                  {s('off')}
                </span>
              )}
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {pushDevices !== null && pushDevices > 0 ? (
                <>
                  <button
                    onClick={testPush}
                    disabled={pushBusy}
                    className="rounded-lg bg-primary/15 px-3 py-1.5 text-xs font-bold text-primary disabled:opacity-50"
                  >
                    {s('testPush')}
                  </button>
                  <button
                    onClick={disablePush}
                    disabled={pushBusy}
                    className="rounded-lg bg-surface-light px-3 py-1.5 text-xs font-bold text-dim disabled:opacity-50"
                  >
                    {s('disablePush')}
                  </button>
                </>
              ) : (
                <button
                  onClick={enablePush}
                  disabled={pushBusy}
                  className="rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-background disabled:opacity-50"
                >
                  {s('enablePush')}
                </button>
              )}
            </div>
            {user && (
              <div className="mt-3 space-y-2 border-t border-edge pt-3">
                <div className="text-[11px] font-semibold text-dim">{s('pushWhich')}</div>
                {(
                  [
                    ['price_alerts', 'Wunschziel-Alarm', 'Wenn eine Wunschkarte deinen Zielpreis erreicht'],
                    ['movers', 'Tagesbewegungen', 'Wenn der Wert deiner Sammlung um ≥ 10 % in 24 h springt'],
                    ['trade_wish', 'Tauschbörse', 'Wenn jemand eine Karte deiner Wunschliste zum Tausch anbietet'],
                    ['price_alerts_op', 'One-Piece-Preisalarme', 'Wunschziel-Alarm für One-Piece-Karten'],
                    ['price_alerts_mtg', 'Magic-Preisalarme', 'Wunschziel-Alarm für Magic-Karten'],
                  ] as const
                ).map(([key, label, desc]) => (
                  <div key={key} className="flex items-center justify-between gap-2">
                    <div className="min-w-0 pr-2">
                      <div className="text-[12px] font-semibold">{label}</div>
                      <div className="text-[10px] leading-snug text-dim">{desc}</div>
                    </div>
                    <Toggle
                      on={!!pushPrefs[key]}
                      onChange={(v) => togglePushPref(key, v)}
                      label={label}
                    />
                  </div>
                ))}
                {pushHistory.length > 0 && (
                  <div className="mt-3 space-y-1.5 border-t border-edge pt-3">
                    <div className="text-[11px] font-semibold text-dim">Letzte Push-Alarme</div>
                    {pushHistory.map((ev) => (
                      <div key={ev.id} className="rounded-lg bg-surface-light/60 px-2.5 py-1.5">
                        <div className="text-[11px] font-bold">{ev.title}</div>
                        <div className="text-[10px] leading-snug text-dim">{ev.body}</div>
                        <div className="mt-0.5 text-[9px] text-dim/70">{ev.created_at}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
            <div className="mt-2 text-[10px] text-dim">
              iPhone: Seite zuerst „Zum Home-Bildschirm“ hinzufügen und aus der installierten App aktivieren.
            </div>
          </div>
        </div>
      </div>

      {/* Sammlung & Daten */}
      <div className="mt-7">
        <SectionTitle icon={<Database size={15} />} title={s('data')} />
        <div className="overflow-hidden glass">
          <div className="flex items-center justify-between px-4 py-3.5">
            <div className="flex items-center gap-3">
              <RefreshCw size={16} className="text-dim" />
              <div>
                <div className="text-sm font-semibold">{s('priceUpdate')}</div>
                <div className="text-xs text-dim">Täglich 04:00 Rohpreise · 05:00 Graded</div>
              </div>
            </div>
            <span className="rounded-full bg-gain/15 px-2 py-0.5 text-[10px] font-bold text-gain">
              {s('automatic')}
            </span>
          </div>
          {onOpenInventoryReport && (
            <button
              onClick={onOpenInventoryReport}
              className="flex w-full items-center justify-between border-t border-edge/70 px-4 py-3.5 text-left transition hover:bg-white/[0.03]"
            >
              <span className="flex items-center gap-3">
                <FileText size={16} className="text-dim" />
                <span>
                  <span className="block text-sm font-semibold">Inventar- &amp; Versicherungsreport (PDF)</span>
                  <span className="block text-xs text-dim">
                    Druckbare Liste mit Bildern, Kaufpreisen, Zeitwert &amp; Graded getrennt
                  </span>
                </span>
              </span>
            </button>
          )}
          <button
            onClick={exportCollection}
            className="flex w-full items-center justify-between border-t border-edge/70 px-4 py-3.5 text-left transition hover:bg-white/[0.03]"
          >
            <span className="flex items-center gap-3">
              <Download size={16} className="text-dim" />
              <span>
                <span className="block text-sm font-semibold">{s('exportJson')}</span>
                <span className="block text-xs text-dim">Alle Karten als JSON-Datei sichern</span>
              </span>
            </span>
          </button>
          <button
            onClick={exportCollectionCsvFile}
            className="flex w-full items-center justify-between border-t border-edge/70 px-4 py-3.5 text-left transition hover:bg-white/[0.03]"
          >
            <span className="flex items-center gap-3">
              <Download size={16} className="text-dim" />
              <span>
                <span className="block text-sm font-semibold">{s('exportCsv')}</span>
                <span className="block text-xs text-dim">
                  Tabelle für Excel/Sheets (Name, Set, Preis, Kaufpreis, Wert …)
                </span>
              </span>
            </span>
          </button>
          <label
            className={`flex w-full cursor-pointer items-center justify-between border-t border-edge px-4 py-3.5 text-left ${
              importBusy ? 'pointer-events-none opacity-60' : ''
            }`}
          >
            <span className="flex items-center gap-3">
              <Upload size={16} className="text-dim" />
              <span>
                <span className="block text-sm font-semibold">
                  {importBusy ? '…' : s('importCsv')}
                </span>
                <span className="block text-xs text-dim">
                  CSV aus PokéScan/Excel (Semikolon oder Komma) – neue Karten werden ergänzt
                </span>
              </span>
            </span>
            <input
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={importCollectionCsvFile}
              disabled={importBusy}
            />
          </label>
          <button
            onClick={openShareSettings}
            className="flex w-full items-center justify-between border-t border-edge/70 px-4 py-3.5 text-left transition hover:bg-white/[0.03]"
          >
            <span className="flex items-center gap-3">
              <Share2 size={16} className="text-dim" />
              <span>
                <span className="block text-sm font-semibold">{s('shareLink')}</span>
                <span className="block text-xs text-dim">
                  Öffentliche Ansicht (ohne Login) – zeigt Karten &amp; Gesamtwert
                </span>
              </span>
            </span>
          </button>
          {profileOpen && (
            <div
              className="fixed inset-0 z-[80] flex items-end justify-center bg-black/65 p-3 backdrop-blur-sm sm:items-center"
              onClick={() => setProfileOpen(false)}
            >
              <div
                className="max-h-[88vh] w-full max-w-md overscroll-y-contain overflow-y-auto rounded-3xl border border-primary/25 bg-[#07101d] p-4 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[15px] font-extrabold text-foreground">Öffentliches Profil</div>
                    <div className="text-[10px] text-dim">URL, Profilbild, Bio und Sichtbarkeit</div>
                  </div>
                  <button
                    onClick={() => setProfileOpen(false)}
                    className="rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-bold text-foreground"
                  >
                    Fertig
                  </button>
                </div>
                {sharedUrl ? (
<div className="space-y-3">
              <div className="break-all rounded-lg bg-background px-2.5 py-2 text-[11px] text-dim">
                {sharedUrl}
              </div>
              <div className="mt-2 flex gap-2">
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(sharedUrl).then(() => setNotice('Link kopiert')).catch(() => {});
                  }}
                  className="flex-1 rounded-lg bg-primary/15 py-2 text-xs font-bold text-primary"
                >
                  Kopieren
                </button>
                <a
                  href={sharedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 rounded-lg bg-surface-light py-2 text-center text-xs font-bold text-foreground"
                >
                  Öffnen
                </a>
              </div>
              <div className="mt-3 space-y-2">
                <div className="flex items-center gap-3 rounded-xl border border-edge/70 bg-background/50 p-2.5">
                  {shareAvatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={shareAvatar} alt="Profilbild" className="h-12 w-12 rounded-full border border-edge object-cover" />
                  ) : (
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-[10px] text-dim">Bild</span>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-bold text-foreground">Profilbild</div>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      <label className="cursor-pointer rounded-lg bg-primary/15 px-2.5 py-1 text-[10px] font-bold text-primary">
                        {avatarBusy ? '…' : shareAvatar ? 'Ändern' : 'Hochladen'}
                        <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={uploadAvatarFile} disabled={avatarBusy} />
                      </label>
                      {shareAvatar && (
                        <button
                          onClick={removeAvatar}
                          disabled={avatarBusy}
                          className="rounded-lg bg-loss/15 px-2.5 py-1 text-[10px] font-bold text-loss disabled:opacity-50"
                        >
                          Entfernen
                        </button>
                      )}
                    </div>
                    <div className="mt-0.5 text-[9px] text-dim">JPG/PNG/WEBP · max. 2 MB</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="shrink-0 text-[10px] text-dim">/u/</span>
                  <input
                    value={shareSlug}
                    onChange={(e) => setShareSlug(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''))}
                    maxLength={30}
                    placeholder="dein-name"
                    className="min-w-0 flex-1 rounded-lg border border-edge bg-background px-2.5 py-2 text-[11px] outline-none focus:border-primary"
                  />
                </div>
                <input
                  value={shareBio}
                  onChange={(e) => setShareBio(e.target.value)}
                  maxLength={240}
                  placeholder="Kurzbeschreibung für dein öffentliches Profil"
                  className="w-full rounded-lg border border-edge bg-background px-2.5 py-2 text-[11px] outline-none focus:border-primary"
                />
                <label className="flex items-center justify-between text-[11px] text-dim">
                  <span>Gesamtwert öffentlich anzeigen</span>
                  <input
                    type="checkbox"
                    checked={shareShowValue}
                    onChange={(e) => setShareShowValue(e.target.checked)}
                    className="h-4 w-4 accent-[var(--primary)]"
                  />
                </label>
                <button
                  onClick={saveShareProfile}
                  className="w-full rounded-lg bg-primary/15 py-2 text-xs font-bold text-primary"
                >
                  Profil speichern
                </button>
              </div>
            </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-edge p-4 text-center text-[11px] text-dim">
                    Profil wird erstellt …
                  </div>
                )}
              </div>
            </div>
          )}
          <button
            onClick={clearCache}
            className="flex w-full items-center justify-between border-t border-edge/70 px-4 py-3.5 text-left transition hover:bg-white/[0.03]"
          >
            <span className="flex items-center gap-3">
              <Trash2 size={16} className="text-dim" />
              <span>
                <span className="block text-sm font-semibold">{s('clearCache')}</span>
                <span className="block text-xs text-dim">
                  Zwischenspeicher &amp; Suchverlauf zurücksetzen
                </span>
              </span>
            </span>
            <span aria-live="polite" className={`text-[11px] font-bold ${cacheCleared ? 'text-emerald-400' : 'text-dim'}`}>
              {cacheCleared ? '✓ Geleert' : ''}
            </span>
          </button>
        </div>
      </div>

      <SalesSection />

      {/* Über */}
      <div className="mt-7">
        <SectionTitle icon={<Info size={15} />} title={s('about')} />
        <div className="overflow-hidden glass">
          <div className="flex items-center justify-between px-4 py-3.5">
            <div className="flex items-center gap-3">
              <PokeLogo size={36} />
              <div>
                <div className="text-sm font-semibold">PokéScan</div>
                <div className="text-xs text-dim">Version {APP_VERSION} · Web-App</div>
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between border-t border-edge px-4 py-3">
            <span className="text-sm text-dim">{s('serverStatus')}</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                online === null
                  ? 'bg-surface-light text-dim'
                  : online
                    ? 'bg-gain/15 text-gain'
                    : 'bg-loss/15 text-loss'
              }`}
            >
              {online === null ? '…' : online ? s('online') : s('offline')}
            </span>
          </div>
          {sysStatus && (
            <>
              <div className="flex items-center justify-between border-t border-edge/70 px-4 py-3">
                <span className="text-sm text-dim">Karten / Sets</span>
                <span className="text-[12px] font-bold tabular-nums text-foreground">
                  {sysStatus.cards.toLocaleString('de-DE')} / {sysStatus.sets}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-edge/70 px-4 py-3">
                <span className="text-sm text-dim">Ohne Preis / ohne Bild</span>
                <span className="text-[12px] font-bold tabular-nums text-foreground">
                  {sysStatus.missing_prices} / {sysStatus.missing_images}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-edge/70 px-4 py-3">
                <span className="text-sm text-dim">Preisstand</span>
                <span className="text-[12px] font-bold text-foreground">
                  {sysStatus.price_checked_at || '—'}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-edge/70 px-4 py-3">
                <span className="text-sm text-dim">Client-Fehler (24 h)</span>
                <span className={`text-[12px] font-bold ${(sysStatus.errors_24h || 0) > 0 ? 'text-amber-300' : 'text-foreground'}`}>
                  {sysStatus.errors_24h || 0}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-edge/70 px-4 py-3">
                <span className="text-sm text-dim">Meta-Decks</span>
                <span className="text-[12px] font-bold text-foreground">
                  {sysStatus.meta_updated || '—'}
                </span>
              </div>
              {sysStatus.cron_status?.jobs && sysStatus.cron_status.jobs.length > 0 && (
                <div className="border-t border-edge/70 px-4 py-3">
                  <div className="mb-1.5 text-sm text-dim">
                    Cron-Jobs <span className="text-[10px] text-dim/70">({sysStatus.cron_status.updated_at?.slice(0, 16).replace('T', ' ')})</span>
                  </div>
                  <div className="space-y-1">
                    {sysStatus.cron_status.jobs.map((j) => (
                      <div key={j.id || j.name} className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="flex min-w-0 items-center gap-1.5">
                          <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                            j.last_status === 'ok' ? 'bg-gain' : j.last_status ? 'bg-rose-400' : 'bg-zinc-500'
                          }`} />
                          <span className="truncate text-dim">{j.name}</span>
                        </span>
                        <span className="shrink-0 font-bold text-foreground/80">
                          {j.last_status || 'noch nicht gelaufen'}
                          {j.last_run_at ? ` · ${j.last_run_at.slice(5, 16).replace('T', ' ')}` : ''}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <div className="flex items-center justify-between border-t border-edge/70 px-4 py-3">
                <span className="text-sm text-dim">Backup / Restore-Test</span>
                <span className={`text-[11px] font-bold ${sysStatus.restore_test?.ok ? 'text-gain' : 'text-amber-300'}`}>
                  {sysStatus.restore_test?.time
                    ? `${sysStatus.restore_test.ok ? '✓' : '⚠'} ${sysStatus.restore_test.time}`
                    : 'noch kein Test'}
                  {sysStatus.backups?.[0] ? ` · ${sysStatus.backups[0].size_mb} MB` : ''}
                </span>
              </div>
            </>
          )}
          <div className="border-t border-edge px-4 py-3.5 text-xs leading-relaxed text-dim">
            Preise: Cardmarket &amp; TCGplayer (via TCGdex), PokeMarketCap (Graded), eBay.
            Alle Angaben ohne Gewähr – keine Anlageberatung.
          </div>
        </div>
      </div>
    </div>
  );
}
