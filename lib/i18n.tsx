'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';

export type Lang = 'de' | 'en';

const DE: Record<string, string> = {
  'nav.home': 'Home',
  'nav.scan': 'Scannen',
  'nav.collection': 'Sammlung',
  'nav.pokedex': 'Pokédex',
  'nav.settings': 'Einstellungen',
  'loading': 'Lade …',
  'login.first': 'Bitte zuerst in den Einstellungen anmelden, um Karten zu speichern.',
  'added': 'Karte zur Sammlung hinzugefügt',
  'home.title': 'Karten suchen',
  'home.subtitle': 'Namen eingeben und Treffer zur Sammlung hinzufügen',
  'search.placeholder': 'Karte suchen… (z. B. Glurak jap)',
  'collection.empty': 'Sammlung',
  'collection.count': 'Sammlung · {n} Karten',
  'portfolio.total': 'Gesamtwert',
  'portfolio.hide': 'Gesamtwert ausblenden',
  'portfolio.show': 'Gesamtwert anzeigen',
  'portfolio.noHistory': 'Noch zu wenig Verlaufsdaten',
  'sort.value': 'Wert',
  'sort.gain': 'Gewinn',
  'sort.name': 'Name',
  'sort.new': 'Neu',
  'sort.roi': 'Rendite',
  'detail.prices': 'Preise',
  'detail.priceHistory': 'Preisverlauf',
  'detail.avg': 'Ø Preis',
  'detail.total': 'Gesamt ({n}×)',
  'detail.quantity': 'Anzahl',
  'detail.condition': 'Zustand',
  'detail.ungraded': 'Ungraded',
  'detail.graded': 'Gegradet',
  'detail.variants': 'Varianten',
  'detail.gradeCompany': 'Grading-Firma',
  'detail.gradeNumber': 'Grade',
  'detail.edition': 'Edition',
  'detail.firstEdition': '1. Edition',
  'detail.unlimited': 'Unlimitiert',
  'detail.wishlist': 'Wunschliste',
  'detail.collection': 'Sammlung',
  'add.version': 'Version',
  'add.language': 'Sprache',
  'add.quantity': 'Anzahl',
  'add.condition': 'Zustand der Karte',
  'add.grading': 'Grading',
  'add.purchase': 'Kaufpreis',
  'add.market': 'Aktueller Marktwert',
  'add.manual': 'Manuell eingeben',
  'add.manualPlaceholder': 'Betrag in €',
  'add.wishlistToggle': 'Auf die Wunschliste',
  'add.wishlistHint': 'Nur vormerken – zählt nicht zum Sammlungswert.',
  'add.toCollection': 'Zur Sammlung hinzufügen',
  'detail.purchasePrice': 'Einkauf',
  'filter.all': 'Alle',
  'filter.collection': 'Sammlung',
  'filter.wishlist': 'Wunschliste',
  'detail.add': 'Zur Sammlung hinzufügen',
  'detail.delete': 'Entfernen',
  'settings.title': 'Einstellungen',
  'settings.subtitle': 'Darstellung und App-Einstellungen',
  'settings.account': 'Konto',
  'settings.loggedInAs': 'Angemeldet als',
  'settings.logout': 'Abmelden',
  'settings.login': 'Anmelden',
  'settings.register': 'Registrieren',
  'settings.username': 'Benutzername',
  'settings.password': 'Passwort',
  'settings.language': 'Sprache',
  'settings.appLang': 'App-Sprache',
  'settings.cardLang': 'Karten-Sprache',
  'settings.de': 'Deutsch',
  'settings.en': 'Englisch',
};

const EN: Record<string, string> = {
  'nav.home': 'Home',
  'nav.scan': 'Scan',
  'nav.collection': 'Collection',
  'nav.pokedex': 'Pokédex',
  'nav.settings': 'Settings',
  'loading': 'Loading …',
  'login.first': 'Please log in first in Settings to save cards.',
  'added': 'Card added to collection',
  'home.title': 'Search cards',
  'home.subtitle': 'Type a name and add matches to your collection',
  'search.placeholder': 'Search card… (e.g. Charizard jap)',
  'collection.empty': 'Collection',
  'collection.count': 'Collection · {n} cards',
  'portfolio.total': 'Total value',
  'portfolio.hide': 'Hide total value',
  'portfolio.show': 'Show total value',
  'portfolio.noHistory': 'Not enough history yet',
  'sort.value': 'Value',
  'sort.gain': 'Gain',
  'sort.name': 'Name',
  'sort.new': 'New',
  'sort.roi': 'ROI',
  'detail.prices': 'Prices',
  'detail.priceHistory': 'Price history',
  'detail.avg': 'Avg. price',
  'detail.total': 'Total ({n}×)',
  'detail.quantity': 'Quantity',
  'detail.condition': 'Condition',
  'detail.ungraded': 'Ungraded',
  'detail.graded': 'Graded',
  'detail.variants': 'Variants',
  'detail.gradeCompany': 'Grading company',
  'detail.gradeNumber': 'Grade',
  'detail.edition': 'Edition',
  'detail.firstEdition': '1st Edition',
  'detail.unlimited': 'Unlimited',
  'detail.wishlist': 'Wishlist',
  'detail.collection': 'Collection',
  'add.version': 'Version',
  'add.language': 'Language',
  'add.quantity': 'Quantity',
  'add.condition': 'Card condition',
  'add.grading': 'Grading',
  'add.purchase': 'Purchase price',
  'add.market': 'Current market value',
  'add.manual': 'Enter manually',
  'add.manualPlaceholder': 'Amount in €',
  'add.wishlistToggle': 'Add to wishlist',
  'add.wishlistHint': 'Just a reminder – does not count toward collection value.',
  'add.toCollection': 'Add to collection',
  'detail.purchasePrice': 'Paid',
  'filter.all': 'All',
  'filter.collection': 'Collection',
  'filter.wishlist': 'Wishlist',
  'detail.add': 'Add to collection',
  'detail.delete': 'Remove',
  'settings.title': 'Settings',
  'settings.subtitle': 'Display and app settings',
  'settings.account': 'Account',
  'settings.loggedInAs': 'Logged in as',
  'settings.logout': 'Log out',
  'settings.login': 'Log in',
  'settings.register': 'Register',
  'settings.username': 'Username',
  'settings.password': 'Password',
  'settings.language': 'Language',
  'settings.appLang': 'App language',
  'settings.cardLang': 'Card language',
  'settings.de': 'German',
  'settings.en': 'English',
};

const DICTS: Record<Lang, Record<string, string>> = { de: DE, en: EN };

function readLang(key: string, def: Lang): Lang {
  if (typeof window === 'undefined') return def;
  try {
    const v = localStorage.getItem(key);
    if (v === 'de' || v === 'en') return v;
  } catch {
    /* ignore */
  }
  return def;
}

interface LangContextValue {
  appLang: Lang;
  cardLang: Lang;
  setAppLang: (l: Lang) => void;
  setCardLang: (l: Lang) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
  cardName: (name: string, nameEn?: string) => string;
}

const LangContext = createContext<LangContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [appLang, setAppLangState] = useState<Lang>('de');
  const [cardLang, setCardLangState] = useState<Lang>('de');

  useEffect(() => {
    setAppLangState(readLang('appLang', 'de'));
    setCardLangState(readLang('cardLang', 'de'));
  }, []);

  const setAppLang = (l: Lang) => {
    setAppLangState(l);
    try {
      localStorage.setItem('appLang', l);
    } catch {
      /* ignore */
    }
  };
  const setCardLang = (l: Lang) => {
    setCardLangState(l);
    try {
      localStorage.setItem('cardLang', l);
    } catch {
      /* ignore */
    }
  };

  const t = (key: string, vars?: Record<string, string | number>) => {
    let s = DICTS[appLang][key] ?? DICTS.de[key] ?? key;
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        s = s.replace(`{${k}}`, String(v));
      }
    }
    return s;
  };

  const cardName = (name: string, nameEn?: string) =>
    cardLang === 'en' ? nameEn || name : name;

  return (
    <LangContext.Provider
      value={{ appLang, cardLang, setAppLang, setCardLang, t, cardName }}
    >
      {children}
    </LangContext.Provider>
  );
}

export function useLanguage(): LangContextValue {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error('useLanguage muss innerhalb von LanguageProvider verwendet werden');
  return ctx;
}
