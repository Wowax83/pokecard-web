'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';

export type Lang = 'de' | 'en' | 'es' | 'fr' | 'it' | 'nl';
export type CardLang = 'de' | 'en' | 'ja' | 'zh';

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

const ES: Record<string, string> = {
  "nav.home": "Inicio",
  "nav.scan": "Escanear",
  "nav.collection": "Colección",
  "nav.pokedex": "Pokédex",
  "nav.settings": "Ajustes",
  "loading": "Cargando …",
  "login.first": "Inicia sesión primero en Ajustes para guardar cartas.",
  "added": "Carta añadida a la colección",
  "home.title": "Buscar cartas",
  "home.subtitle": "Escribe un nombre y añade resultados a tu colección",
  "search.placeholder": "Buscar carta… (p. ej. Charizard jap)",
  "collection.empty": "Colección",
  "collection.count": "Colección · {n} cartas",
  "portfolio.total": "Valor total",
  "portfolio.hide": "Ocultar valor total",
  "portfolio.show": "Mostrar valor total",
  "portfolio.noHistory": "Aún hay pocos datos históricos",
  "sort.value": "Valor",
  "sort.gain": "Ganancia",
  "sort.name": "Nombre",
  "sort.new": "Nuevos",
  "sort.roi": "ROI",
  "detail.prices": "Precios",
  "detail.priceHistory": "Historial de precios",
  "detail.avg": "Precio medio",
  "detail.total": "Total ({n}×)",
  "detail.quantity": "Cantidad",
  "detail.condition": "Estado",
  "detail.ungraded": "Sin graduar",
  "detail.graded": "Graduada",
  "detail.variants": "Variantes",
  "detail.gradeCompany": "Empresa de graduación",
  "detail.gradeNumber": "Nota",
  "detail.edition": "Edición",
  "detail.firstEdition": "1.ª edición",
  "detail.unlimited": "Ilimitada",
  "detail.wishlist": "Lista de deseos",
  "detail.collection": "Colección",
  "add.version": "Versión",
  "add.language": "Idioma",
  "add.quantity": "Cantidad",
  "add.condition": "Estado de la carta",
  "add.grading": "Graduación",
  "add.purchase": "Precio de compra",
  "add.market": "Valor de mercado actual",
  "add.manual": "Introducir manualmente",
  "add.manualPlaceholder": "Importe en €",
  "add.wishlistToggle": "Añadir a la lista de deseos",
  "add.wishlistHint": "Solo recordatorio: no cuenta para el valor de la colección.",
  "add.toCollection": "Añadir a la colección",
  "detail.purchasePrice": "Compra",
  "filter.all": "Todas",
  "filter.collection": "Colección",
  "filter.wishlist": "Lista de deseos",
  "detail.add": "Añadir a la colección",
  "detail.delete": "Eliminar",
  "settings.title": "Ajustes",
  "settings.subtitle": "Apariencia y ajustes de la app",
  "settings.account": "Cuenta",
  "settings.loggedInAs": "Sesión iniciada como",
  "settings.logout": "Cerrar sesión",
  "settings.login": "Iniciar sesión",
  "settings.register": "Registrarse",
  "settings.username": "Usuario",
  "settings.password": "Contraseña",
  "settings.language": "Idioma",
  "settings.appLang": "Idioma de la app",
  "settings.cardLang": "Idioma de las cartas",
  "settings.de": "Alemán",
  "settings.en": "Inglés",
};

const FR: Record<string, string> = {
  "nav.home": "Accueil",
  "nav.scan": "Scanner",
  "nav.collection": "Collection",
  "nav.pokedex": "Pokédex",
  "nav.settings": "Paramètres",
  "loading": "Chargement …",
  "login.first": "Connectez-vous d’abord dans les paramètres pour enregistrer des cartes.",
  "added": "Carte ajoutée à la collection",
  "home.title": "Rechercher des cartes",
  "home.subtitle": "Saisissez un nom et ajoutez les résultats à votre collection",
  "search.placeholder": "Rechercher une carte… (p. ex. Charizard jap)",
  "collection.empty": "Collection",
  "collection.count": "Collection · {n} cartes",
  "portfolio.total": "Valeur totale",
  "portfolio.hide": "Masquer la valeur totale",
  "portfolio.show": "Afficher la valeur totale",
  "portfolio.noHistory": "Pas encore assez d’historique",
  "sort.value": "Valeur",
  "sort.gain": "Gain",
  "sort.name": "Nom",
  "sort.new": "Récentes",
  "sort.roi": "ROI",
  "detail.prices": "Prix",
  "detail.priceHistory": "Historique des prix",
  "detail.avg": "Prix moyen",
  "detail.total": "Total ({n}×)",
  "detail.quantity": "Quantité",
  "detail.condition": "État",
  "detail.ungraded": "Non gradée",
  "detail.graded": "Gradée",
  "detail.variants": "Variantes",
  "detail.gradeCompany": "Société de gradation",
  "detail.gradeNumber": "Note",
  "detail.edition": "Édition",
  "detail.firstEdition": "1re édition",
  "detail.unlimited": "Illimitée",
  "detail.wishlist": "Liste de souhaits",
  "detail.collection": "Collection",
  "add.version": "Version",
  "add.language": "Langue",
  "add.quantity": "Quantité",
  "add.condition": "État de la carte",
  "add.grading": "Gradation",
  "add.purchase": "Prix d’achat",
  "add.market": "Valeur de marché actuelle",
  "add.manual": "Saisir manuellement",
  "add.manualPlaceholder": "Montant en €",
  "add.wishlistToggle": "Ajouter à la liste de souhaits",
  "add.wishlistHint": "Simple rappel – ne compte pas dans la valeur de la collection.",
  "add.toCollection": "Ajouter à la collection",
  "detail.purchasePrice": "Acheté",
  "filter.all": "Toutes",
  "filter.collection": "Collection",
  "filter.wishlist": "Liste de souhaits",
  "detail.add": "Ajouter à la collection",
  "detail.delete": "Supprimer",
  "settings.title": "Paramètres",
  "settings.subtitle": "Affichage et paramètres de l’application",
  "settings.account": "Compte",
  "settings.loggedInAs": "Connecté en tant que",
  "settings.logout": "Se déconnecter",
  "settings.login": "Se connecter",
  "settings.register": "S’inscrire",
  "settings.username": "Nom d’utilisateur",
  "settings.password": "Mot de passe",
  "settings.language": "Langue",
  "settings.appLang": "Langue de l’application",
  "settings.cardLang": "Langue des cartes",
  "settings.de": "Allemand",
  "settings.en": "Anglais",
};

const IT: Record<string, string> = {
  "nav.home": "Home",
  "nav.scan": "Scansiona",
  "nav.collection": "Collezione",
  "nav.pokedex": "Pokédex",
  "nav.settings": "Impostazioni",
  "loading": "Caricamento …",
  "login.first": "Accedi prima nelle impostazioni per salvare le carte.",
  "added": "Carta aggiunta alla collezione",
  "home.title": "Cerca carte",
  "home.subtitle": "Inserisci un nome e aggiungi i risultati alla collezione",
  "search.placeholder": "Cerca carta… (es. Charizard jap)",
  "collection.empty": "Collezione",
  "collection.count": "Collezione · {n} carte",
  "portfolio.total": "Valore totale",
  "portfolio.hide": "Nascondi valore totale",
  "portfolio.show": "Mostra valore totale",
  "portfolio.noHistory": "Storico ancora insufficiente",
  "sort.value": "Valore",
  "sort.gain": "Guadagno",
  "sort.name": "Nome",
  "sort.new": "Recenti",
  "sort.roi": "ROI",
  "detail.prices": "Prezzi",
  "detail.priceHistory": "Storico prezzi",
  "detail.avg": "Prezzo medio",
  "detail.total": "Totale ({n}×)",
  "detail.quantity": "Quantità",
  "detail.condition": "Condizione",
  "detail.ungraded": "Non graduata",
  "detail.graded": "Graduata",
  "detail.variants": "Varianti",
  "detail.gradeCompany": "Società di gradazione",
  "detail.gradeNumber": "Voto",
  "detail.edition": "Edizione",
  "detail.firstEdition": "1ª edizione",
  "detail.unlimited": "Illimitata",
  "detail.wishlist": "Lista dei desideri",
  "detail.collection": "Collezione",
  "add.version": "Versione",
  "add.language": "Lingua",
  "add.quantity": "Quantità",
  "add.condition": "Condizione della carta",
  "add.grading": "Gradazione",
  "add.purchase": "Prezzo d’acquisto",
  "add.market": "Valore di mercato attuale",
  "add.manual": "Inserisci manualmente",
  "add.manualPlaceholder": "Importo in €",
  "add.wishlistToggle": "Aggiungi alla lista dei desideri",
  "add.wishlistHint": "Solo promemoria – non conta nel valore della collezione.",
  "add.toCollection": "Aggiungi alla collezione",
  "detail.purchasePrice": "Acquisto",
  "filter.all": "Tutte",
  "filter.collection": "Collezione",
  "filter.wishlist": "Lista dei desideri",
  "detail.add": "Aggiungi alla collezione",
  "detail.delete": "Rimuovi",
  "settings.title": "Impostazioni",
  "settings.subtitle": "Aspetto e impostazioni app",
  "settings.account": "Account",
  "settings.loggedInAs": "Accesso come",
  "settings.logout": "Esci",
  "settings.login": "Accedi",
  "settings.register": "Registrati",
  "settings.username": "Nome utente",
  "settings.password": "Password",
  "settings.language": "Lingua",
  "settings.appLang": "Lingua app",
  "settings.cardLang": "Lingua carte",
  "settings.de": "Tedesco",
  "settings.en": "Inglese",
};

const NL: Record<string, string> = {
  "nav.home": "Home",
  "nav.scan": "Scannen",
  "nav.collection": "Collectie",
  "nav.pokedex": "Pokédex",
  "nav.settings": "Instellingen",
  "loading": "Laden …",
  "login.first": "Log eerst in bij Instellingen om kaarten op te slaan.",
  "added": "Kaart toegevoegd aan collectie",
  "home.title": "Kaarten zoeken",
  "home.subtitle": "Typ een naam en voeg treffers toe aan je collectie",
  "search.placeholder": "Kaart zoeken… (bijv. Charizard jap)",
  "collection.empty": "Collectie",
  "collection.count": "Collectie · {n} kaarten",
  "portfolio.total": "Totale waarde",
  "portfolio.hide": "Totale waarde verbergen",
  "portfolio.show": "Totale waarde tonen",
  "portfolio.noHistory": "Nog te weinig historische data",
  "sort.value": "Waarde",
  "sort.gain": "Winst",
  "sort.name": "Naam",
  "sort.new": "Nieuw",
  "sort.roi": "ROI",
  "detail.prices": "Prijzen",
  "detail.priceHistory": "Prijsgeschiedenis",
  "detail.avg": "Gem. prijs",
  "detail.total": "Totaal ({n}×)",
  "detail.quantity": "Aantal",
  "detail.condition": "Staat",
  "detail.ungraded": "Ongraded",
  "detail.graded": "Graded",
  "detail.variants": "Varianten",
  "detail.gradeCompany": "Grading-bedrijf",
  "detail.gradeNumber": "Cijfer",
  "detail.edition": "Editie",
  "detail.firstEdition": "1e editie",
  "detail.unlimited": "Unlimited",
  "detail.wishlist": "Verlanglijst",
  "detail.collection": "Collectie",
  "add.version": "Versie",
  "add.language": "Taal",
  "add.quantity": "Aantal",
  "add.condition": "Kaartstaat",
  "add.grading": "Grading",
  "add.purchase": "Aankoopprijs",
  "add.market": "Huidige marktwaarde",
  "add.manual": "Handmatig invoeren",
  "add.manualPlaceholder": "Bedrag in €",
  "add.wishlistToggle": "Toevoegen aan verlanglijst",
  "add.wishlistHint": "Alleen herinnering – telt niet mee voor collectiewaarde.",
  "add.toCollection": "Toevoegen aan collectie",
  "detail.purchasePrice": "Gekocht",
  "filter.all": "Alle",
  "filter.collection": "Collectie",
  "filter.wishlist": "Verlanglijst",
  "detail.add": "Toevoegen aan collectie",
  "detail.delete": "Verwijderen",
  "settings.title": "Instellingen",
  "settings.subtitle": "Weergave en app-instellingen",
  "settings.account": "Account",
  "settings.loggedInAs": "Ingelogd als",
  "settings.logout": "Uitloggen",
  "settings.login": "Inloggen",
  "settings.register": "Registreren",
  "settings.username": "Gebruikersnaam",
  "settings.password": "Wachtwoord",
  "settings.language": "Taal",
  "settings.appLang": "App-taal",
  "settings.cardLang": "Kaarttaal",
  "settings.de": "Duits",
  "settings.en": "Engels",
};

const DICTS: Record<Lang, Record<string, string>> = { de: DE, en: EN, es: ES, fr: FR, it: IT, nl: NL };

function readLang(key: string, def: Lang): Lang {
  if (typeof window === 'undefined') return def;
  try {
    const v = localStorage.getItem(key);
    if (v === 'de' || v === 'en' || v === 'es' || v === 'fr' || v === 'it' || v === 'nl') return v;
  } catch {
    /* ignore */
  }
  return def;
}

function readCardLang(): CardLang {
  if (typeof window === 'undefined') return 'de';
  try {
    const v = localStorage.getItem('cardLang');
    if (v === 'de' || v === 'en' || v === 'ja' || v === 'zh') return v;
  } catch {
    /* ignore */
  }
  return 'de';
}

interface LangContextValue {
  appLang: Lang;
  cardLang: CardLang;
  setAppLang: (l: Lang) => void;
  setCardLang: (l: CardLang) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
  cardName: (name: string, nameEn?: string) => string;
}

const LangContext = createContext<LangContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [appLang, setAppLangState] = useState<Lang>('de');
  const [cardLang, setCardLangState] = useState<CardLang>('de');

  useEffect(() => {
    setAppLangState(readLang('appLang', 'de'));
    setCardLangState(readCardLang());
  }, []);

  const setAppLang = (l: Lang) => {
    setAppLangState(l);
    try {
      localStorage.setItem('appLang', l);
    } catch {
      /* ignore */
    }
  };
  const setCardLang = (l: CardLang) => {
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
