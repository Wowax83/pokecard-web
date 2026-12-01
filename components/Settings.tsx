'use client';

import { useEffect, useState } from 'react';

type Theme = 'dark' | 'light';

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

export default function Settings() {
  const [theme, setTheme] = useState<Theme>('dark');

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

  return (
    <div className="px-5 pt-10">
      <h1 className="text-2xl font-bold">Einstellungen</h1>
      <p className="mt-1 text-sm text-dim">Darstellung und App-Einstellungen</p>

      <div className="mt-6 flex items-center justify-between rounded-xl bg-surface p-4">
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
