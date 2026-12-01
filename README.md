# PokéScan Web

Mobile-optimierte Web-App zur Verwaltung einer Pokémon-Karten-Sammlung mit Live-Preisen (Cardmarket/TCGplayer via PokeWallet).

## Features

- **Portfolio** – Gesamtwert, 30-Tage-Trend (`↗ +€X,XX (+X%)`) und Sparkline mit Farbverlauf
- **Sammlung** – Kartenliste mit Sortierung (Wert / Name / Neu), Mini-Sparkline pro Karte, Löschen
- **Namenssuche** – Live-Suche mit Treffervorschau (Debounce, ab 2 Zeichen)
- **Kamera-Scan** – Foto aufnehmen, OCR (Tesseract.js, Deutsch + Englisch) liest den Kartennamen und sucht direkt

## Tech-Stack

| Schicht | Technologie |
|---|---|
| Frontend | Next.js 14 (App Router), React 18, TypeScript |
| Styling | Tailwind CSS (dunkles Collectr-Design) |
| OCR | Tesseract.js (Client-seitig) |
| Icons | lucide-react |
| Backend | Flask (separates Projekt `pokecard-server`) |
| Datenbank | SQLite (auf dem Server) |

## Architektur

```
┌──────────────────┐      HTTPS      ┌────────────────────────────┐
│ Next.js Frontend │ ───────────────► │ Flask-API (pokecard-server)│
│ (dieses Repo)    │                 │ https://cards.merdia.de    │
└──────────────────┘                 │  ├─ /api/collection (CRUD)  │
                                     │  ├─ /api/search (PokeWallet)│
                                     │  ├─ /images/{id} (Proxy)    │
                                     │  └─ SQLite-DB               │
                                     └────────────────────────────┘
```

Das Frontend ist bewusst **stateless** – alle Daten liegen in der SQLite-DB des Backends. Die API-Basis-URL wird über `NEXT_PUBLIC_API_URL` konfiguriert.

## Setup

```bash
# 1. Abhängigkeiten installieren
npm install

# 2. API-URL konfigurieren
cp .env.example .env.local
# NEXT_PUBLIC_API_URL=https://cards.merdia.de

# 3. Entwicklungsserver starten
npm run dev
# → http://localhost:3000

# 4. Produktions-Build
npm run build
npm run start
```

## Projektstruktur

```
app/
  layout.tsx            # Root-Layout (Metadata, dunkles Theme)
  page.tsx              # Hauptseite mit Tab-Navigation (Home/Scannen/Sammlung)
  globals.css           # Tailwind + Farbvariablen
components/
  PortfolioHeader.tsx   # Gesamtwert, Trend, Sparkline, Zeitfilter
  CollectionList.tsx    # Kartenliste mit Sortierung + Mini-Sparkline
  SearchBar.tsx         # Live-Namenssuche
  CameraScanner.tsx     # Kamera + Tesseract.js OCR
  BottomNav.tsx         # Untere Tab-Navigation
  Sparkline.tsx         # SVG-Sparkline (wiederverwendbar)
lib/
  api.ts                # API-Client + Formatierungs-Helfer
types/
  index.ts              # TypeScript-Typen (Card, SearchResult, …)
```

## Datenmodell (Backend-API)

```typescript
interface Card {
  id: number;
  name: string;
  set_name: string;
  number: string;
  price_eur: number;     // aktueller Cardmarket-Preis
  price_usd: number;     // TCGplayer-Preis (Fallback)
  avg7: number;          // 7-Tage-Durchschnitt
  avg30: number;         // 30-Tage-Durchschnitt
  card_id: string;       // PokeWallet-ID (für Bilder)
  grade: string;         // optionales Grading (z.B. PSA 9)
  manual_price: number;  // optionaler manueller Preis (überschreibt)
}
```

## Deployment

Die App kann auf **Vercel** oder als statischer Export deployed werden. Das Backend läuft unabhängig auf dem Unraid-Server.

Für Vercel: Repository verbinden, `NEXT_PUBLIC_API_URL` als Umgebungsvariable setzen, fertig.
