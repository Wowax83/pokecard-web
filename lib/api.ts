import { Card, CardSet, SearchResult } from '@/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://cards.merdia.de';

export const fmtEur = (n: number) => '€' + n.toFixed(2);

export const effectivePrice = (c: Card) =>
  c.manual_price > 0 ? c.manual_price : c.price_eur;

// Kartenzustand → Preisfaktor (Cardmarket-Näherung). NM = Referenz (1.0).
// Beeinflusst Sammlungs-Wert + Detailpreis; M = Mint, PO = Poor.
export const CONDITION_FACTORS: Record<string, number> = {
  M: 1.0,
  NM: 1.0,
  EX: 0.85,
  GD: 0.7,
  LP: 0.5,
  PL: 0.3,
  PO: 0.15,
};

// Grade-Multiplikator (PSA/BGS/CGC). PokeWallet/TCGDex liefern keine Graded-Preise,
// daher grobe Schätzwerte auf den ungraded-Basistrend (PSA 10 ×3.0 … PSA 1 ×0.2).
export const gradeMultiplier = (grade?: string): number => {
  if (!grade) return 1.0;
  const m = grade.match(/(\d+)/);
  if (!m) return 1.0;
  const g = parseInt(m[1], 10);
  if (g >= 10) return 3.0;
  if (g === 9) return 1.8;
  if (g === 8) return 1.4;
  if (g === 7) return 1.1;
  if (g === 6) return 0.9;
  if (g === 5) return 0.7;
  if (g === 4) return 0.5;
  if (g === 3) return 0.4;
  if (g === 2) return 0.3;
  return 0.2;
};

// Wert je nach Kartensprache: echte sprachspezifische Marktpreise (CardTrader),
// multipliziert mit dem Zustands-Faktor.
export const effectiveValue = (c: Card): number => {
  // Gegradeter/manueller Preis ist die finale Referenz — kein Sprach-/Zustandsfaktor
  if (c.manual_price > 0) return c.manual_price;
  const base = effectivePrice(c);
  let v = base;
  if (c.language === 'EN') v = (c.price_en || 0) > 0 ? (c.price_en || 0) : base;
  else v = (c.price_de || 0) > 0 ? (c.price_de || 0) : base;
  // Gegradet: Grade-Multiplikator ersetzt den Zustands-Faktor (PSA 10 = ×3.0)
  if (c.grade) return v * gradeMultiplier(c.grade);
  const factor = CONDITION_FACTORS[c.condition || 'NM'] ?? 1.0;
  return v * factor;
};

export const imageUrl = (cardId: string) => `${API_URL}/images/tcg/${cardId}`;

export const setImageUrl = (setId: string) => `${API_URL}/api/sets/${setId}/image`;

// --- Auth ---
export type AuthUser = { id: number; username: string };

const TOKEN_KEY = 'pokecard_token';

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string | null) {
  if (typeof window === 'undefined') return;
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore */
  }
}

function authHeaders(): Record<string, string> {
  const t = getToken();
  return t ? { Authorization: `Bearer ${t}` } : {};
}

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const r = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { ...authHeaders(), ...(init?.headers || {}) },
    cache: 'no-store',
  });
  if (!r.ok) {
    const err = await r.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error || `API ${path} failed: ${r.status}`);
  }
  return r.json();
}

export const getCollection = () => fetchJson<Card[]>('/api/collection');

export const searchCards = (q: string) =>
  fetchJson<SearchResult[]>(`/api/search?q=${encodeURIComponent(q)}`);

export async function scanCard(file: Blob): Promise<SearchResult> {
  const fd = new FormData();
  fd.append('file', file, 'scan.jpg');
  const r = await fetch(`${API_URL}/api/scan`, {
    method: 'POST',
    body: fd,
    headers: authHeaders(),
    cache: 'no-store',
  });
  if (!r.ok) {
    const err = await r.json().catch(() => ({}));
    throw new Error(err.error || `Scan fehlgeschlagen (${r.status})`);
  }
  return r.json();
}

export const getSets = () => fetchJson<CardSet[]>('/api/sets');

export const getSetCards = (setId: string) =>
  fetchJson<SearchResult[]>(`/api/sets/${setId}/cards`);

export async function addToCollection(
  card: SearchResult,
  opts?: { language?: string; condition?: string; quantity?: number; grade?: string; wishlist?: boolean }
): Promise<void> {
  await fetchJson('/api/collection', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: card.name,
      set_name: card.set_name,
      number: card.number,
      price_eur: card.price_eur,
      price_usd: card.price_usd,
      avg7: card.avg7,
      avg30: card.avg30,
      image_url: card.image_url,
      card_id: card.id,
      language: opts?.language || 'DE',
      condition: opts?.condition || 'NM',
      quantity: opts?.quantity || 1,
      grade: opts?.grade || '',
      wishlist: opts?.wishlist ? 1 : 0,
    }),
  });
}

export async function deleteFromCollection(id: number): Promise<void> {
  await fetchJson(`/api/collection/${id}`, { method: 'DELETE' });
}

export async function updateQuantity(id: number, quantity: number): Promise<void> {
  await fetchJson(`/api/collection/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ quantity }),
  });
}

export async function updateLanguage(id: number, language: string): Promise<void> {
  await fetchJson(`/api/collection/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ language }),
  });
}

export async function updateCondition(id: number, condition: string): Promise<void> {
  await fetchJson(`/api/collection/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ condition }),
  });
}

export async function updateGrade(id: number, grade: string): Promise<void> {
  await fetchJson(`/api/collection/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ grade }),
  });
}

export async function updateWishlist(id: number, wishlist: number): Promise<void> {
  await fetchJson(`/api/collection/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ wishlist }),
  });
}

// --- Auth-API ---
export async function register(username: string, password: string): Promise<AuthUser> {
  const r = await fetch(`${API_URL}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || `Registrieren fehlgeschlagen (${r.status})`);
  setToken(data.token);
  return data.user;
}

export async function login(username: string, password: string): Promise<AuthUser> {
  const r = await fetch(`${API_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || `Login fehlgeschlagen (${r.status})`);
  setToken(data.token);
  return data.user;
}

export async function getMe(): Promise<AuthUser | null> {
  if (!getToken()) return null;
  try {
    const r = await fetch(`${API_URL}/api/auth/me`, {
      headers: authHeaders(),
      cache: 'no-store',
    });
    if (!r.ok) return null;
    const data = await r.json();
    return data.user;
  } catch {
    return null;
  }
}

export function logout() {
  setToken(null);
}

// --- Historie (Tagespreise für Sparkline) ---
export interface HistoryPoint {
  date: string;
  price_eur: number;
  price_de: number;
  price_en: number;
}

export interface PortfolioHistoryPoint {
  date: string;
  total_eur: number;
  total_de: number;
  total_en: number;
}

export async function getCardHistory(cardId: string, days = 30): Promise<HistoryPoint[]> {
  return fetchJson<HistoryPoint[]>(`/api/history/daily/${cardId}?days=${days}`);
}

export async function getPortfolioHistory(days = 30): Promise<PortfolioHistoryPoint[]> {
  return fetchJson<PortfolioHistoryPoint[]>(`/api/portfolio/history?days=${days}`);
}

export interface SetCompletion {
  set_id: string;
  name: string;
  name_en: string;
  set_code: string;
  total: number;
  owned: number;
}

export async function getSetCompletion(): Promise<SetCompletion[]> {
  return fetchJson<SetCompletion[]>('/api/sets/completion');
}
