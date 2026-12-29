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
  'sort.alarm': 'Alarm',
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
  'sort.alarm': 'Alarm',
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
  "sort.alarm": "Alarm",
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
  "sort.alarm": "Alarm",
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
  "sort.alarm": "Alarm",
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
  "sort.alarm": "Alarm",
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


const UI_PHRASES: Record<string, Record<string,string>> = {
  "Gesamtwert deiner Sammlung": {
    "en": "Total value of your collection",
    "es": "Valor total de tu colección",
    "fr": "Valeur totale de votre collection",
    "it": "Valore totale della tua collezione",
    "nl": "Totale waarde van je collectie"
  },
  "Vorschau meiner Karten": {
    "en": "Preview of my cards",
    "es": "Vista previa de mis cartas",
    "fr": "Aperçu de mes cartes",
    "it": "Anteprima delle mie carte",
    "nl": "Voorbeeld van mijn kaarten"
  },
  "Wertentwicklung": {
    "en": "Value development",
    "es": "Evolución del valor",
    "fr": "Évolution de la valeur",
    "it": "Andamento del valore",
    "nl": "Waardeontwikkeling"
  },
  "Preisverlauf": {
    "en": "Price history",
    "es": "Historial de precios",
    "fr": "Historique des prix",
    "it": "Storico prezzi",
    "nl": "Prijsgeschiedenis"
  },
  "Preisverlauf ansehen": {
    "en": "View price history",
    "es": "Ver historial de precios",
    "fr": "Voir l’historique des prix",
    "it": "Vedi storico prezzi",
    "nl": "Prijsgeschiedenis bekijken"
  },
  "Zuletzt hinzugefügt": {
    "en": "Recently added",
    "es": "Añadido recientemente",
    "fr": "Ajouté récemment",
    "it": "Aggiunto di recente",
    "nl": "Onlangs toegevoegd"
  },
  "Wunschliste": {
    "en": "Wishlist",
    "es": "Lista de deseos",
    "fr": "Liste de souhaits",
    "it": "Lista dei desideri",
    "nl": "Verlanglijst"
  },
  "Alle anzeigen": {
    "en": "Show all",
    "es": "Ver todas",
    "fr": "Tout afficher",
    "it": "Mostra tutte",
    "nl": "Alles tonen"
  },
  "Alle anzeigen ›": {
    "en": "Show all ›",
    "es": "Ver todas ›",
    "fr": "Tout afficher ›",
    "it": "Mostra tutte ›",
    "nl": "Alles tonen ›"
  },
  "Wertverteilung": {
    "en": "Value distribution",
    "es": "Distribución de valor",
    "fr": "Répartition de la valeur",
    "it": "Distribuzione del valore",
    "nl": "Waardeverdeling"
  },
  "Tauschbörse": {
    "en": "Trade market",
    "es": "Mercado de intercambio",
    "fr": "Bourse d’échange",
    "it": "Mercato scambi",
    "nl": "Ruilbeurs"
  },
  "Deckbau": {
    "en": "Deck builder",
    "es": "Constructor de mazos",
    "fr": "Constructeur de decks",
    "it": "Costruttore mazzi",
    "nl": "Deckbouwer"
  },
  "Pre-Grading": {
    "en": "Pre-grading",
    "es": "Pre-graduación",
    "fr": "Pré-gradation",
    "it": "Pre-gradazione",
    "nl": "Pre-grading"
  },
  "Hinweise": {
    "en": "Tips",
    "es": "Consejos",
    "fr": "Conseils",
    "it": "Suggerimenti",
    "nl": "Tips"
  },
  "Kollektionsfortschritt": {
    "en": "Collection progress",
    "es": "Progreso de colección",
    "fr": "Progression de la collection",
    "it": "Progressi collezione",
    "nl": "Collectievoortgang"
  },
  "Sammlungsfortschritt": {
    "en": "Collection progress",
    "es": "Progreso de colección",
    "fr": "Progression de la collection",
    "it": "Progressi collezione",
    "nl": "Collectievoortgang"
  },
  "in deinen Sets": {
    "en": "in your sets",
    "es": "en tus sets",
    "fr": "dans tes séries",
    "it": "nei tuoi set",
    "nl": "in je sets"
  },
  "Leer – tippe auf das": {
    "en": "Empty – tap the",
    "es": "Vacío – toca",
    "fr": "Vide – touche",
    "it": "Vuoto – tocca",
    "nl": "Leeg – tik op"
  },
  "bei einer Karte, um sie hinzuzufügen.": {
    "en": "on a card to add it.",
    "es": "una carta para añadirla.",
    "fr": "une carte pour l’ajouter.",
    "it": "una carta per aggiungerla.",
    "nl": "een kaart om toe te voegen."
  },
  "Keine neuen Hinweise – Zielpreise bei Wunschkarten setzen oder Preisbewegungen abwarten.": {
    "en": "No new tips – set target prices on wishlist cards or wait for price movements.",
    "es": "Sin consejos nuevos: fija precios objetivo en deseos o espera movimientos de precio.",
    "fr": "Aucun nouveau conseil – définis des prix cibles sur tes envies ou attends des mouvements.",
    "it": "Nessun nuovo suggerimento – imposta prezzi obiettivo o attendi movimenti.",
    "nl": "Geen nieuwe tips – stel doelprijzen in of wacht op prijsbewegingen."
  },
  "Noch keine Karten in der Sammlung.": {
    "en": "No cards in the collection yet.",
    "es": "Aún no hay cartas en la colección.",
    "fr": "Aucune carte dans la collection pour l’instant.",
    "it": "Ancora nessuna carta nella collezione.",
    "nl": "Nog geen kaarten in de collectie."
  },
  "Keine gegradeten Karten in der Sammlung.": {
    "en": "No graded cards in the collection.",
    "es": "No hay cartas graduadas en la colección.",
    "fr": "Aucune carte gradée dans la collection.",
    "it": "Nessuna carta gradata nella collezione.",
    "nl": "Geen graded kaarten in de collectie."
  },
  "Keine Dubletten vorhanden.": {
    "en": "No duplicates found.",
    "es": "No hay duplicados.",
    "fr": "Aucun doublon.",
    "it": "Nessun doppione.",
    "nl": "Geen duplicaten."
  },
  "keine Historie": {
    "en": "no history",
    "es": "sin historial",
    "fr": "aucun historique",
    "it": "nessuno storico",
    "nl": "geen historie"
  },
  "Noch keine Karten.": {
    "en": "No cards yet.",
    "es": "Aún no hay cartas.",
    "fr": "Aucune carte pour l’instant.",
    "it": "Ancora nessuna carta.",
    "nl": "Nog geen kaarten."
  },
  "Auswählen": {
    "en": "Select",
    "es": "Seleccionar",
    "fr": "Sélectionner",
    "it": "Seleziona",
    "nl": "Selecteren"
  },
  "Tippen zum Aus-/Abwählen": {
    "en": "Tap to select/deselect",
    "es": "Toca para seleccionar/deseleccionar",
    "fr": "Touche pour sélectionner/désélectionner",
    "it": "Tocca per selezionare/deselezionare",
    "nl": "Tik om te selecteren/deselecteren"
  },
  "Verlauf vergleichen (2–3)": {
    "en": "Compare history (2–3)",
    "es": "Comparar historial (2–3)",
    "fr": "Comparer l’historique (2–3)",
    "it": "Confronta storico (2–3)",
    "nl": "Geschiedenis vergelijken (2–3)"
  },
  "Löschen": {
    "en": "Delete",
    "es": "Eliminar",
    "fr": "Supprimer",
    "it": "Elimina",
    "nl": "Verwijderen"
  },
  "Nein": {
    "en": "No",
    "es": "No",
    "fr": "Non",
    "it": "No",
    "nl": "Nee"
  },
  "mit Kaufpreis": {
    "en": "with purchase price",
    "es": "con precio de compra",
    "fr": "avec prix d’achat",
    "it": "con prezzo d’acquisto",
    "nl": "met aankoopprijs"
  },
  "Stempel": {
    "en": "Stamp",
    "es": "Sello",
    "fr": "Tampon",
    "it": "Timbro",
    "nl": "Stempel"
  },
  "Grading entfernen": {
    "en": "Remove grading",
    "es": "Quitar graduación",
    "fr": "Retirer la gradation",
    "it": "Rimuovi gradazione",
    "nl": "Grading verwijderen"
  },
  "Preise": {
    "en": "Prices",
    "es": "Precios",
    "fr": "Prix",
    "it": "Prezzi",
    "nl": "Prijzen"
  },
  "Preisquelle & Belastbarkeit": {
    "en": "Price source & reliability",
    "es": "Fuente y fiabilidad del precio",
    "fr": "Source et fiabilité du prix",
    "it": "Fonte e affidabilità del prezzo",
    "nl": "Prijsbron & betrouwbaarheid"
  },
  "Preise nach Variante & Sprache": {
    "en": "Prices by variant & language",
    "es": "Precios por variante e idioma",
    "fr": "Prix par variante et langue",
    "it": "Prezzi per variante e lingua",
    "nl": "Prijzen per variant & taal"
  },
  "Marktpreis (allgemein)": {
    "en": "Market price (general)",
    "es": "Precio de mercado (general)",
    "fr": "Prix du marché (général)",
    "it": "Prezzo di mercato (generale)",
    "nl": "Marktprijs (algemeen)"
  },
  "Deutsch": {
    "en": "German",
    "es": "Alemán",
    "fr": "Allemand",
    "it": "Tedesco",
    "nl": "Duits"
  },
  "Englisch": {
    "en": "English",
    "es": "Inglés",
    "fr": "Anglais",
    "it": "Inglese",
    "nl": "Engels"
  },
  "eBay-Verkäufe ansehen": {
    "en": "View eBay sales",
    "es": "Ver ventas en eBay",
    "fr": "Voir les ventes eBay",
    "it": "Vedi vendite eBay",
    "nl": "eBay-verkopen bekijken"
  },
  "Cardmarket öffnen": {
    "en": "Open Cardmarket",
    "es": "Abrir Cardmarket",
    "fr": "Ouvrir Cardmarket",
    "it": "Apri Cardmarket",
    "nl": "Cardmarket openen"
  },
  "Druckvariante": {
    "en": "Print variant",
    "es": "Variante de impresión",
    "fr": "Variante d’impression",
    "it": "Variante di stampa",
    "nl": "Drukvariant"
  },
  "Grading": {
    "en": "Grading",
    "es": "Graduación",
    "fr": "Gradation",
    "it": "Gradazione",
    "nl": "Grading"
  },
  "Ungraded": {
    "en": "Ungraded",
    "es": "Sin graduar",
    "fr": "Non gradée",
    "it": "Non gradata",
    "nl": "Ongraded"
  },
  "Versiegelt": {
    "en": "Sealed",
    "es": "Sellada",
    "fr": "Scellée",
    "it": "Sigillata",
    "nl": "Verzegeld"
  },
  "Verkauf erfassen": {
    "en": "Record sale",
    "es": "Registrar venta",
    "fr": "Enregistrer une vente",
    "it": "Registra vendita",
    "nl": "Verkoop vastleggen"
  },
  "Verkaufspreis (€)": {
    "en": "Sale price (€)",
    "es": "Precio de venta (€)",
    "fr": "Prix de vente (€)",
    "it": "Prezzo di vendita (€)",
    "nl": "Verkoopprijs (€)"
  },
  "Wunschlisten-Zielpreis (€)": {
    "en": "Wishlist target price (€)",
    "es": "Precio objetivo (€)",
    "fr": "Prix cible souhaité (€)",
    "it": "Prezzo obiettivo (€)",
    "nl": "Doelprijs verlanglijst (€)"
  },
  "Ziel erreicht ✓": {
    "en": "Target reached ✓",
    "es": "Objetivo alcanzado ✓",
    "fr": "Objectif atteint ✓",
    "it": "Obiettivo raggiunto ✓",
    "nl": "Doel bereikt ✓"
  },
  "Gesucht aufgeben": {
    "en": "Post a wanted ad",
    "es": "Publicar una búsqueda",
    "fr": "Publier une recherche",
    "it": "Pubblica una ricerca",
    "nl": "Gezocht plaatsen"
  },
  "Verkauf & Tausch": {
    "en": "Sale & trade",
    "es": "Venta e intercambio",
    "fr": "Vente et échange",
    "it": "Vendita e scambio",
    "nl": "Verkoop & ruil"
  },
  "letzte 30 Tage": {
    "en": "last 30 days",
    "es": "últimos 30 días",
    "fr": "30 derniers jours",
    "it": "ultimi 30 giorni",
    "nl": "laatste 30 dagen"
  },
  "Als Favorit merken": {
    "en": "Add to wishlist",
    "es": "Añadir a deseos",
    "fr": "Ajouter aux envies",
    "it": "Aggiungi ai desideri",
    "nl": "Aan verlanglijst toevoegen"
  },
  "Von Wunschliste entfernen": {
    "en": "Remove from wishlist",
    "es": "Quitar de deseos",
    "fr": "Retirer des envies",
    "it": "Rimuovi dai desideri",
    "nl": "Van verlanglijst verwijderen"
  },
  "Tauschen · Chatten": {
    "en": "Trade · Chat",
    "es": "Intercambiar · Chatear",
    "fr": "Échanger · Discuter",
    "it": "Scambia · Chatta",
    "nl": "Ruil · Chat"
  },
  "Marktplatz": {
    "en": "Marketplace",
    "es": "Mercado",
    "fr": "Marché",
    "it": "Mercato",
    "nl": "Marktplaats"
  },
  "Meine Angebote": {
    "en": "My offers",
    "es": "Mis ofertas",
    "fr": "Mes offres",
    "it": "Le mie offerte",
    "nl": "Mijn aanbiedingen"
  },
  "Nachrichten": {
    "en": "Messages",
    "es": "Mensajes",
    "fr": "Messages",
    "it": "Messaggi",
    "nl": "Berichten"
  },
  "Lade Angebote…": {
    "en": "Loading offers…",
    "es": "Cargando ofertas…",
    "fr": "Chargement des offres…",
    "it": "Caricamento offerte…",
    "nl": "Aanbiedingen laden…"
  },
  "Noch keine Tauschangebote": {
    "en": "No trade offers yet",
    "es": "Aún no hay ofertas de intercambio",
    "fr": "Aucune offre d’échange pour l’instant",
    "it": "Ancora nessuna offerta di scambio",
    "nl": "Nog geen ruilaanbiedingen"
  },
  "Stelle eine Karte aus deiner Sammlung ein und andere Trainer können dir eine Nachricht schicken.": {
    "en": "List a card from your collection and other trainers can message you.",
    "es": "Publica una carta de tu colección y otros entrenadores podrán escribirte.",
    "fr": "Mets une carte de ta collection et d’autres dresseurs pourront t’écrire.",
    "it": "Metti una carta della tua collezione e altri allenatori potranno scriverti.",
    "nl": "Zet een kaart uit je collectie en andere trainers kunnen je berichten."
  },
  "Karte anbieten": {
    "en": "Offer card",
    "es": "Ofrecer carta",
    "fr": "Proposer une carte",
    "it": "Offri carta",
    "nl": "Kaart aanbieden"
  },
  "Wunschkarte suchen (Gesucht)": {
    "en": "Search wanted card (Wanted)",
    "es": "Buscar carta deseada (Buscada)",
    "fr": "Chercher carte souhaitée (Recherchée)",
    "it": "Cerca carta desiderata (Cercata)",
    "nl": "Gezochte kaart zoeken (Gezocht)"
  },
  "Gesucht einstellen": {
    "en": "Post wanted ad",
    "es": "Publicar búsqueda",
    "fr": "Publier une recherche",
    "it": "Pubblica ricerca",
    "nl": "Gezocht plaatsen"
  },
  "Gesucht bearbeiten": {
    "en": "Edit wanted ad",
    "es": "Editar búsqueda",
    "fr": "Modifier la recherche",
    "it": "Modifica ricerca",
    "nl": "Gezocht bewerken"
  },
  "GESUCHT": {
    "en": "WANTED",
    "es": "BUSCADA",
    "fr": "RECHERCHÉE",
    "it": "CERCATA",
    "nl": "GEZOCHT"
  },
  "Sucht dafür:": {
    "en": "Looking for:",
    "es": "Busca a cambio:",
    "fr": "Recherche en échange :",
    "it": "Cerca in cambio:",
    "nl": "Zoekt ervoor:"
  },
  "Bietet dafür:": {
    "en": "Offers in return:",
    "es": "Ofrece a cambio:",
    "fr": "Propose en échange :",
    "it": "Offre in cambio:",
    "nl": "Biedt ervoor:"
  },
  "Karte anbieten / Chat starten": {
    "en": "Offer card / start chat",
    "es": "Ofrecer carta / iniciar chat",
    "fr": "Proposer une carte / discuter",
    "it": "Offri carta / avvia chat",
    "nl": "Kaart aanbieden / chat starten"
  },
  "Tauschangebot ansehen": {
    "en": "View trade offer",
    "es": "Ver oferta de intercambio",
    "fr": "Voir l’offre d’échange",
    "it": "Vedi offerta di scambio",
    "nl": "Ruilaanbieding bekijken"
  },
  "Nachricht schreiben…": {
    "en": "Write message…",
    "es": "Escribir mensaje…",
    "fr": "Écrire un message…",
    "it": "Scrivi messaggio…",
    "nl": "Bericht schrijven…"
  },
  "Senden": {
    "en": "Send",
    "es": "Enviar",
    "fr": "Envoyer",
    "it": "Invia",
    "nl": "Sturen"
  },
  "Bewertung senden": {
    "en": "Submit rating",
    "es": "Enviar valoración",
    "fr": "Envoyer la note",
    "it": "Invia valutazione",
    "nl": "Beoordeling sturen"
  },
  "Kommentar (optional)": {
    "en": "Comment (optional)",
    "es": "Comentario (opcional)",
    "fr": "Commentaire (facultatif)",
    "it": "Commento (facoltativo)",
    "nl": "Opmerking (optioneel)"
  },
  "Tausch erfolgreich abgeschlossen? Dann markiert ihn hier – danach könnt ihr euch gegenseitig bewerten.": {
    "en": "Trade completed successfully? Mark it here – then you can rate each other.",
    "es": "¿Intercambio completado? Márcalo aquí y luego podréis valoraros.",
    "fr": "Échange terminé ? Marque-le ici, puis vous pourrez vous noter.",
    "it": "Scambio completato? Segnalo qui e poi potrete valutarvi.",
    "nl": "Ruil afgerond? Markeer hem hier en beoordeel elkaar daarna."
  },
  "✓ Trade abschließen": {
    "en": "✓ Complete trade",
    "es": "✓ Finalizar intercambio",
    "fr": "✓ Terminer l’échange",
    "it": "✓ Completa scambio",
    "nl": "✓ Ruil afronden"
  },
  "✓ Trade abgeschlossen": {
    "en": "✓ Trade completed",
    "es": "✓ Intercambio completado",
    "fr": "✓ Échange terminé",
    "it": "✓ Scambio completato",
    "nl": "✓ Ruil afgerond"
  },
  "✓ Abgeschlossen": {
    "en": "✓ Completed",
    "es": "✓ Completado",
    "fr": "✓ Terminé",
    "it": "✓ Completato",
    "nl": "✓ Afgerond"
  },
  "Lade Sammlung…": {
    "en": "Loading collection…",
    "es": "Cargando colección…",
    "fr": "Chargement de la collection…",
    "it": "Caricamento collezione…",
    "nl": "Collectie laden…"
  },
  "Keine Karten gefunden.": {
    "en": "No cards found.",
    "es": "No se encontraron cartas.",
    "fr": "Aucune carte trouvée.",
    "it": "Nessuna carta trovata.",
    "nl": "Geen kaarten gevonden."
  },
  "Aus deiner Sammlung:": {
    "en": "From your collection:",
    "es": "De tu colección:",
    "fr": "De ta collection :",
    "it": "Dalla tua collezione:",
    "nl": "Uit je collectie:"
  },
  "Aus deiner Wunschliste:": {
    "en": "From your wishlist:",
    "es": "De tu lista de deseos:",
    "fr": "De ta liste de souhaits :",
    "it": "Dalla tua lista dei desideri:",
    "nl": "Uit je verlanglijst:"
  },
  "Noch keine Nachrichten – starte bei einem Angebot einen Chat.": {
    "en": "No messages yet – start a chat from an offer.",
    "es": "Aún no hay mensajes: inicia un chat desde una oferta.",
    "fr": "Aucun message – démarre un chat depuis une offre.",
    "it": "Ancora nessun messaggio – avvia una chat da un’offerta.",
    "nl": "Nog geen berichten – start een chat bij een aanbieding."
  },
  "Du hast noch keine Karte zum Tausch angeboten.": {
    "en": "You have not offered any card for trade yet.",
    "es": "Aún no has ofrecido ninguna carta para intercambio.",
    "fr": "Tu n’as encore proposé aucune carte à l’échange.",
    "it": "Non hai ancora offerto carte per lo scambio.",
    "nl": "Je hebt nog geen kaart aangeboden voor ruil."
  },
  "Entfernen": {
    "en": "Remove",
    "es": "Eliminar",
    "fr": "Supprimer",
    "it": "Rimuovi",
    "nl": "Verwijderen"
  },
  "Schließen": {
    "en": "Close",
    "es": "Cerrar",
    "fr": "Fermer",
    "it": "Chiudi",
    "nl": "Sluiten"
  },
  "Zurück": {
    "en": "Back",
    "es": "Volver",
    "fr": "Retour",
    "it": "Indietro",
    "nl": "Terug"
  },
  "Aktualisieren": {
    "en": "Refresh",
    "es": "Actualizar",
    "fr": "Actualiser",
    "it": "Aggiorna",
    "nl": "Vernieuwen"
  },
  "Angebot bearbeiten": {
    "en": "Edit offer",
    "es": "Editar oferta",
    "fr": "Modifier l’offre",
    "it": "Modifica offerta",
    "nl": "Aanbieding bewerken"
  },
  "Angebot löschen": {
    "en": "Delete offer",
    "es": "Eliminar oferta",
    "fr": "Supprimer l’offre",
    "it": "Elimina offerta",
    "nl": "Aanbieding verwijderen"
  },
  "Notiz (z. B. Zustand, Wunschkarten für den Tausch …)": {
    "en": "Note (e.g. condition, wanted cards for trade …)",
    "es": "Nota (p. ej. estado, cartas buscadas para el cambio …)",
    "fr": "Note (p. ex. état, cartes recherchées pour l’échange …)",
    "it": "Nota (es. condizione, carte cercate per lo scambio …)",
    "nl": "Notitie (bijv. staat, gezochte kaarten voor ruil …)"
  },
  "Andere Karte suchen (Name)…": {
    "en": "Search another card (name)…",
    "es": "Buscar otra carta (nombre)…",
    "fr": "Chercher une autre carte (nom)…",
    "it": "Cerca un’altra carta (nome)…",
    "nl": "Andere kaart zoeken (naam)…"
  },
  "ändern": {
    "en": "change",
    "es": "cambiar",
    "fr": "modifier",
    "it": "cambiare",
    "nl": "wijzigen"
  },
  "Kamera starten": {
    "en": "Start camera",
    "es": "Iniciar cámara",
    "fr": "Démarrer la caméra",
    "it": "Avvia fotocamera",
    "nl": "Camera starten"
  },
  "Album": {
    "en": "Album",
    "es": "Álbum",
    "fr": "Album",
    "it": "Album",
    "nl": "Album"
  },
  "Mehrere": {
    "en": "Multiple",
    "es": "Varias",
    "fr": "Plusieurs",
    "it": "Più carte",
    "nl": "Meerdere"
  },
  "Zuletzt gescannt": {
    "en": "Recently scanned",
    "es": "Escaneado recientemente",
    "fr": "Scanné récemment",
    "it": "Scansionato di recente",
    "nl": "Onlangs gescand"
  },
  "Noch keine Scans – die zuletzt erkannten Karten erscheinen hier (max. 20, nur auf diesem Gerät).": {
    "en": "No scans yet – recently detected cards appear here (max. 20, this device only).",
    "es": "Aún no hay escaneos: las cartas detectadas recientemente aparecen aquí (máx. 20, solo este dispositivo).",
    "fr": "Aucun scan – les cartes récemment détectées apparaissent ici (max. 20, cet appareil uniquement).",
    "it": "Ancora nessuna scansione – le carte rilevate di recente compaiono qui (max 20, solo questo dispositivo).",
    "nl": "Nog geen scans – recent herkende kaarten verschijnen hier (max 20, alleen dit apparaat)."
  },
  "Wird analysiert …": {
    "en": "Analyzing …",
    "es": "Analizando …",
    "fr": "Analyse en cours …",
    "it": "Analisi in corso …",
    "nl": "Analyseren …"
  },
  "Zur Sammlung": {
    "en": "To collection",
    "es": "A la colección",
    "fr": "Vers la collection",
    "it": "Alla collezione",
    "nl": "Naar collectie"
  },
  "auf deiner Wunschliste": {
    "en": "on your wishlist",
    "es": "en tu lista de deseos",
    "fr": "dans ta liste de souhaits",
    "it": "nella tua lista dei desideri",
    "nl": "op je verlanglijst"
  },
  "Foto auswählen": {
    "en": "Choose photo",
    "es": "Elegir foto",
    "fr": "Choisir une photo",
    "it": "Scegli foto",
    "nl": "Foto kiezen"
  },
  "Hilfe": {
    "en": "Help",
    "es": "Ayuda",
    "fr": "Aide",
    "it": "Aiuto",
    "nl": "Hulp"
  },
  "Karte scannen": {
    "en": "Scan card",
    "es": "Escanear carta",
    "fr": "Scanner une carte",
    "it": "Scansiona carta",
    "nl": "Kaart scannen"
  },
  "Taschenlampe": {
    "en": "Flashlight",
    "es": "Linterna",
    "fr": "Torche",
    "it": "Torcia",
    "nl": "Zaklamp"
  },
  "Scan-Verlauf": {
    "en": "Scan history",
    "es": "Historial de escaneos",
    "fr": "Historique des scans",
    "it": "Storico scansioni",
    "nl": "Scangeschiedenis"
  },
  "Variante": {
    "en": "Variant",
    "es": "Variante",
    "fr": "Variante",
    "it": "Variante",
    "nl": "Variant"
  },
  "In der Tauschbörse kannst du sie anbieten oder Tauschangebote ansehen.": {
    "en": "You can offer it in the trade market or view trade offers.",
    "es": "Puedes ofrecerla en el mercado de intercambio o ver ofertas.",
    "fr": "Tu peux la proposer sur la bourse d’échange ou voir les offres.",
    "it": "Puoi offrirla nel mercato scambi o vedere le offerte.",
    "nl": "Je kunt hem aanbieden op de ruilbeurs of ruilaanbiedingen bekijken."
  },
  "Noch in der Originalverpackung (z. B. Promo-Folientüte) – wird als eigene Variante geführt.": {
    "en": "Still in original packaging (e.g. promo foil bag) – tracked as a separate variant.",
    "es": "Aún en el embalaje original (p. ej. bolsa promo): se gestiona como variante aparte.",
    "fr": "Encore dans l’emballage d’origine (p. ex. sachet promo) – géré comme variante séparée.",
    "it": "Ancora nella confezione originale (es. bustina promo) – gestita come variante separata.",
    "nl": "Nog in originele verpakking (bijv. promo-zakje) – aparte variant."
  },
  "Zur Wunschliste": {
    "en": "Add to wishlist",
    "es": "Añadir a deseos",
    "fr": "Ajouter aux envies",
    "it": "Aggiungi ai desideri",
    "nl": "Aan verlanglijst toevoegen"
  },
  "Karte bearbeiten": {
    "en": "Edit card",
    "es": "Editar carta",
    "fr": "Modifier la carte",
    "it": "Modifica carta",
    "nl": "Kaart bewerken"
  },
  "Speichern": {
    "en": "Save",
    "es": "Guardar",
    "fr": "Enregistrer",
    "it": "Salva",
    "nl": "Opslaan"
  },
  "Karte in den Rahmen halten": {
    "en": "Hold the card in the frame",
    "es": "Mantén la carta en el marco",
    "fr": "Place la carte dans le cadre",
    "it": "Tieni la carta nel riquadro",
    "nl": "Houd de kaart in het kader"
  },
  "Binder-Seite (9 Karten) ins Bild halten": {
    "en": "Hold the binder page (9 cards) in view",
    "es": "Mantén la página del binder (9 cartas) en el encuadre",
    "fr": "Place la page du classeur (9 cartes) dans le cadre",
    "it": "Inquadra la pagina del raccoglitore (9 carte)",
    "nl": "Houd de binderpagina (9 kaarten) in beeld"
  },
  "Erkenne Karte …": {
    "en": "Recognizing card …",
    "es": "Reconociendo carta …",
    "fr": "Reconnaissance de la carte …",
    "it": "Riconoscimento carta …",
    "nl": "Kaart herkennen …"
  },
  "Erkannt:": {
    "en": "Recognized:",
    "es": "Reconocida:",
    "fr": "Reconnue :",
    "it": "Riconosciuta:",
    "nl": "Herkend:"
  },
  "Kamera nicht verfügbar": {
    "en": "Camera not available",
    "es": "Cámara no disponible",
    "fr": "Caméra indisponible",
    "it": "Fotocamera non disponibile",
    "nl": "Camera niet beschikbaar"
  },
  "Foto wird aufgenommen …": {
    "en": "Taking photo …",
    "es": "Tomando foto …",
    "fr": "Prise de photo …",
    "it": "Scatto foto …",
    "nl": "Foto maken …"
  },
  "Taschenlampe wird von diesem Gerät nicht unterstützt": {
    "en": "Flashlight is not supported on this device",
    "es": "La linterna no es compatible con este dispositivo",
    "fr": "La torche n’est pas prise en charge sur cet appareil",
    "it": "La torcia non è supportata su questo dispositivo",
    "nl": "Zaklamp wordt niet ondersteund op dit apparaat"
  },
  "Offline – Scan gespeichert, wird automatisch nachgeholt": {
    "en": "Offline – scan saved, will retry automatically",
    "es": "Sin conexión: escaneo guardado, se reintentará automáticamente",
    "fr": "Hors ligne – scan enregistré, nouvelle tentative automatique",
    "it": "Offline – scansione salvata, verrà riprovata automaticamente",
    "nl": "Offline – scan opgeslagen, wordt automatisch opnieuw geprobeerd"
  },
  "Offline – Binder-Scan gespeichert, wird automatisch nachgeholt": {
    "en": "Offline – binder scan saved, will retry automatically",
    "es": "Sin conexión: escaneo de binder guardado, se reintentará automáticamente",
    "fr": "Hors ligne – scan de classeur enregistré, nouvelle tentative automatique",
    "it": "Offline – scansione raccoglitore salvata, verrà riprovata automaticamente",
    "nl": "Offline – binderscan opgeslagen, wordt automatisch opnieuw geprobeerd"
  },
  "Offline-Scan nachgeholt:": {
    "en": "Offline scan completed:",
    "es": "Escaneo sin conexión completado:",
    "fr": "Scan hors ligne rattrapé :",
    "it": "Scansione offline recuperata:",
    "nl": "Offline scan ingehaald:"
  },
  "Hinzufügen fehlgeschlagen": {
    "en": "Could not add",
    "es": "Error al añadir",
    "fr": "Échec de l’ajout",
    "it": "Aggiunta non riuscita",
    "nl": "Toevoegen mislukt"
  },
  "Scan fehlgeschlagen": {
    "en": "Scan failed",
    "es": "Escaneo fallido",
    "fr": "Échec du scan",
    "it": "Scansione non riuscita",
    "nl": "Scan mislukt"
  },
  "Angebot gültig": {
    "en": "Offer valid",
    "es": "Oferta válida",
    "fr": "Offre valable",
    "it": "Offerta valida",
    "nl": "Aanbieding geldig"
  },
  "7 Tage": {
    "en": "7 days",
    "es": "7 días",
    "fr": "7 jours",
    "it": "7 giorni",
    "nl": "7 dagen"
  },
  "14 Tage": {
    "en": "14 days",
    "es": "14 días",
    "fr": "14 jours",
    "it": "14 giorni",
    "nl": "14 dagen"
  },
  "30 Tage": {
    "en": "30 days",
    "es": "30 días",
    "fr": "30 jours",
    "it": "30 giorni",
    "nl": "30 dagen"
  },
  "Unbegrenzt": {
    "en": "Unlimited",
    "es": "Ilimitado",
    "fr": "Illimité",
    "it": "Illimitato",
    "nl": "Onbeperkt"
  },
  "GESUCH": {
    "en": "WANTED",
    "es": "BUSCADA",
    "fr": "RECHERCHÉE",
    "it": "CERCATA",
    "nl": "GEZOCHT"
  },
  "Melden": {
    "en": "Report",
    "es": "Reportar",
    "fr": "Signaler",
    "it": "Segnala",
    "nl": "Melden"
  },
  "Betrug": {
    "en": "Fraud",
    "es": "Fraude",
    "fr": "Fraude",
    "it": "Frode",
    "nl": "Fraude"
  },
  "Spam": {
    "en": "Spam",
    "es": "Spam",
    "fr": "Spam",
    "it": "Spam",
    "nl": "Spam"
  },
  "Beleidigung": {
    "en": "Abuse",
    "es": "Insulto",
    "fr": "Insulte",
    "it": "Insulto",
    "nl": "Belediging"
  },
  "Sonstiges": {
    "en": "Other",
    "es": "Otro",
    "fr": "Autre",
    "it": "Altro",
    "nl": "Overig"
  },
  "Absenden": {
    "en": "Send",
    "es": "Enviar",
    "fr": "Envoyer",
    "it": "Invia",
    "nl": "Versturen"
  },
  "Versand:": {
    "en": "Shipping:",
    "es": "Envío:",
    "fr": "Envoi :",
    "it": "Spedizione:",
    "nl": "Verzending:"
  }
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
  tr: (deText: string) => string;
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

  const tr = (deText: string): string => {
    if (appLang === 'de') return deText;
    const row = UI_PHRASES[deText];
    if (!row) return deText;
    return (row as Record<string, string>)[appLang] || deText;
  };

  const cardName = (name: string, nameEn?: string) =>
    cardLang === 'en' ? nameEn || name : name;

  return (
    <LangContext.Provider
      value={{ appLang, cardLang, setAppLang, setCardLang, t, tr, cardName }}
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
