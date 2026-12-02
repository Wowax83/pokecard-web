'use client';

import { useEffect, useState } from 'react';
import { AuthUser, login, register, logout } from '@/lib/api';
import { useLanguage } from '@/lib/i18n';

type Theme = 'dark' | 'light';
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

type Props = {
  user: AuthUser | null;
  onLogin: (u: AuthUser) => void;
  onLogout: () => void;
};

export default function Settings({ user, onLogin, onLogout }: Props) {
  const { appLang, cardLang, setAppLang, setCardLang, t } = useLanguage();
  const [theme, setTheme] = useState<Theme>('dark');
  const [mode, setMode] = useState<AuthMode>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const t = readStoredTheme();
    setTheme(t);
    document.documentElement.setAttribute('data-theme', t);
  }, []);

  function toggleTheme() {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem('theme', next);
    } catch {
      /* ignore */
    }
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

  return (
    <div className="px-5 pt-10">
      <h1 className="text-2xl font-bold">Einstellungen</h1>
      <p className="mt-1 text-sm text-dim">Darstellung und App-Einstellungen</p>

      <div className="mt-6 rounded-xl bg-surface p-4">
        <div className="text-[15px] font-semibold">Konto</div>
        {user ? (
          <div className="mt-3">
            <div className="text-sm">
              Angemeldet als{' '}
              <span className="font-semibold text-primary">{user.username}</span>
            </div>
            <button
              onClick={() => {
                logout();
                onLogout();
              }}
              className="mt-3 w-full rounded-lg bg-loss/20 py-2.5 text-sm font-semibold text-loss"
            >
              Abmelden
            </button>
          </div>
        ) : (
          <div className="mt-3">
            <div className="mb-3 flex rounded-lg bg-surface-light p-1">
              <button
                onClick={() => setMode('login')}
                className={`flex-1 rounded-md py-1.5 text-sm font-semibold ${
                  mode === 'login' ? 'bg-primary text-background' : 'text-dim'
                }`}
              >
                Anmelden
              </button>
              <button
                onClick={() => setMode('register')}
                className={`flex-1 rounded-md py-1.5 text-sm font-semibold ${
                  mode === 'register' ? 'bg-primary text-background' : 'text-dim'
                }`}
              >
                Registrieren
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-2">
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Benutzername"
                autoComplete="username"
                className="w-full rounded-lg border border-edge bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"
              />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Passwort (mind. 6 Zeichen)"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                className="w-full rounded-lg border border-edge bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"
              />
              {error && <div className="text-xs text-loss">{error}</div>}
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-lg bg-primary py-2.5 text-sm font-semibold text-background disabled:opacity-50"
              >
                {busy ? 'Bitte warten …' : mode === 'login' ? 'Anmelden' : 'Konto erstellen'}
              </button>
            </form>
          </div>
        )}
      </div>

      <div className="mt-4 rounded-xl bg-surface p-4">
        <div className="text-[15px] font-semibold">{t('settings.language')}</div>

        <div className="mt-3">
          <div className="text-xs font-semibold text-dim">{t('settings.appLang')}</div>
          <div className="mt-1.5 flex rounded-lg bg-surface-light p-1">
            <button
              onClick={() => setAppLang('de')}
              className={`flex-1 rounded-md py-1.5 text-sm font-semibold ${
                appLang === 'de' ? 'bg-primary text-background' : 'text-dim'
              }`}
            >
              {t('settings.de')}
            </button>
            <button
              onClick={() => setAppLang('en')}
              className={`flex-1 rounded-md py-1.5 text-sm font-semibold ${
                appLang === 'en' ? 'bg-primary text-background' : 'text-dim'
              }`}
            >
              {t('settings.en')}
            </button>
          </div>
        </div>

        <div className="mt-3">
          <div className="text-xs font-semibold text-dim">{t('settings.cardLang')}</div>
          <div className="mt-1.5 flex rounded-lg bg-surface-light p-1">
            <button
              onClick={() => setCardLang('de')}
              className={`flex-1 rounded-md py-1.5 text-sm font-semibold ${
                cardLang === 'de' ? 'bg-primary text-background' : 'text-dim'
              }`}
            >
              {t('settings.de')}
            </button>
            <button
              onClick={() => setCardLang('en')}
              className={`flex-1 rounded-md py-1.5 text-sm font-semibold ${
                cardLang === 'en' ? 'bg-primary text-background' : 'text-dim'
              }`}
            >
              {t('settings.en')}
            </button>
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between rounded-xl bg-surface p-4">
        <div>
          <div className="text-[15px] font-semibold">Erscheinungsbild</div>
          <div className="text-xs text-dim">{theme === 'dark' ? 'Dunkel' : 'Hell'}</div>
        </div>
        <button
          onClick={toggleTheme}
          aria-label="Hell/Dunkel umschalten"
          className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
            theme === 'dark' ? 'bg-primary' : 'bg-edge'
          }`}
        >
          <span
            className={`absolute top-0.5 h-6 w-6 rounded-full bg-foreground shadow transition-all ${
              theme === 'dark' ? 'left-[22px]' : 'left-0.5'
            }`}
          />
        </button>
      </div>
    </div>
  );
}
