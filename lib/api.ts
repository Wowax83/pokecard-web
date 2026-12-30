import { Card, CardSet, SearchResult } from '@/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://cards.merdia.de';

export type CurrencyCode =
  | 'EUR'
  | 'USD'
  | 'GBP'
  | 'CHF'
  | 'JPY'
  | 'CAD'
  | 'AUD'
  | 'PLN'
  | 'SEK'
  | 'NOK'
  | 'DKK'
  | 'CNY';

export const CURRENCY_OPTIONS: { code: CurrencyCode; label: string }[] = [
  { code: 'EUR', label: 'Euro (EUR)' },
  { code: 'USD', label: 'US-Dollar (USD)' },
  { code: 'GBP', label: 'Britischer Pfund (GBP)' },
  { code: 'CHF', label: 'Schweizer Franken (CHF)' },
  { code: 'JPY', label: 'Japanischer Yen (JPY)' },
  { code: 'CAD', label: 'Kanadischer Dollar (CAD)' },
  { code: 'AUD', label: 'Australischer Dollar (AUD)' },
  { code: 'PLN', label: 'Polnischer Złoty (PLN)' },
  { code: 'SEK', label: 'Schwedische Krone (SEK)' },
  { code: 'NOK', label: 'Norwegische Krone (NOK)' },
  { code: 'DKK', label: 'Dänische Krone (DKK)' },
  { code: 'CNY', label: 'Chinesischer Yuan (CNY)' },
];

const FX_FALLBACK: Record<CurrencyCode, number> = {
  EUR: 1,
  USD: 1.0695,
  GBP: 0.83718,
  CHF: 0.9249,
  JPY: 173.21,
  CAD: 1.5362,
  AUD: 1.6412,
  PLN: 4.4243,
  SEK: 11.238,
  NOK: 10.664,
  DKK: 7.4748,
  CNY: 7.1433,
};

let _currency: CurrencyCode | null = null;
let _fxRates: Record<string, number> | null = null;

function isCurrency(v: string | null): v is CurrencyCode {
  return !!v && CURRENCY_OPTIONS.some((c) => c.code === v);
}

export function getSelectedCurrency(): CurrencyCode {
  if (_currency) return _currency;
  if (typeof window !== 'undefined') {
    try {
      const v = localStorage.getItem('currency');
      if (isCurrency(v)) {
        _currency = v;
        return v;
      }
    } catch {
      /* ignore */
    }
  }
  _currency = 'EUR';
  return _currency;
}

export function setSelectedCurrency(code: CurrencyCode): void {
  _currency = code;
  try {
    localStorage.setItem('currency', code);
  } catch {
    /* ignore */
  }
}

export function getFxRates(): Record<string, number> {
  if (_fxRates) return _fxRates;
  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem('fx_rates');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          _fxRates = parsed;
          return _fxRates as Record<string, number>;
        }
      }
    } catch {
      /* ignore */
    }
  }
  _fxRates = { ...FX_FALLBACK };
  return _fxRates;
}

export async function refreshFxRates(): Promise<Record<string, number>> {
  try {
    const r = await fetch(`${API_URL}/api/fx/rates`, { cache: 'no-store' });
    if (!r.ok) throw new Error('fx');
    const d = await r.json();
    if (d && d.rates && typeof d.rates === 'object') {
      _fxRates = { ...FX_FALLBACK, ...d.rates };
      try {
        localStorage.setItem('fx_rates', JSON.stringify(_fxRates));
      } catch {
        /* ignore */
      }
      return _fxRates as Record<string, number>;
    }
  } catch {
    /* Fallback unten */
  }
  return getFxRates();
}

export const fmtEur = (n: number) => {
  const cur = getSelectedCurrency();
  const rate = cur === 'EUR' ? 1 : getFxRates()[cur] || FX_FALLBACK[cur] || 1;
  const val = (Number.isFinite(n) ? n : 0) * rate;
  const digits = cur === 'JPY' ? 0 : 2;
  try {
    return val.toLocaleString('de-DE', {
      style: 'currency',
      currency: cur,
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });
  } catch {
    return val.toLocaleString('de-DE', { minimumFractionDigits: digits, maximumFractionDigits: digits }) + ' ' + cur;
  }
};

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

// Wert je nach Kartensprache: echte sprachspezifische Marktpreise (CardTrader),
// multipliziert mit dem Zustands-Faktor.
export const effectiveValue = (c: Card): number => {
  // Tatsächlicher Verkaufswert: eBay-Sold zuerst
  const ebayFirst = c.ebay_sold || 0;
  if (ebayFirst > 0) return ebayFirst;
  const baseNow = effectivePrice(c);
  // Manueller Graded-Preis nur plausibel (nicht > 4× Rohpreis, mind. 150 € Spielraum)
  if (c.manual_price > 0 && c.manual_price <= Math.max(baseNow * 4, 150)) return c.manual_price;
  // Marktpreis (sprachspezifisch, sonst TCGdex) mit Zustands-Faktor
  const base = baseNow;
  const priceDe = c.price_de || 0;
  const priceEn = c.price_en || 0;
  // Variantenspezifischer Preis (Normal/Holo/Reverse) hat Vorrang vor Sprachpreisen
  const variantPrice =
    c.variant === 'normal'
      ? c.price_normal || 0
      : c.variant === 'holo'
        ? c.price_holo || 0
        : c.variant === 'reverse'
          ? c.price_reverse || 0
          : 0;
  let market = variantPrice > 0 ? variantPrice : base;
  if (variantPrice <= 0) {
    if (c.language === 'EN') market = priceEn > 0 ? priceEn : base;
    else market = priceDe > 0 ? priceDe : base;
  }
  const nmMarket = market;
  const cond = c.condition || 'NM';
  // LP/PL/PO: echte, sprachbereinigte Zustandspreise nutzen, wenn vorhanden.
  // NM/M bleiben kuratierter Marktpreis (keine Zustands-Überschreibung).
  let condUsed = false;
  if (variantPrice <= 0 && (cond === 'LP' || cond === 'PL' || cond === 'PO')) {
    const cp = cond === 'LP' ? c.price_lp || 0 : cond === 'PL' ? c.price_pl || 0 : c.price_po || 0;
    // Nur echte Zustandspreise akzeptieren, die unter dem Marktpreis liegen (sonst Faktor)
    if (cp > 0 && cp < market * 0.98) {
      market = cp;
      condUsed = true;
    }
  }
  if (!condUsed) {
    const factor = CONDITION_FACTORS[cond] ?? 1.0;
    market = market * factor;
  }
  const ebay = c.ebay_sold || 0;
  // Gegradet: Referenz ist der Graded-Preis (manuell/eBay-Graded-Comp), NICHT der Rohkartenpreis.
  // Der Plausibilitätsvergleich gegen den Rohpreis würde hier fast immer verwerfen (PSA 10 ≫ roh).
  if (c.grade) {
    // Graded-Comp vorhanden? Sonst (z. B. GSG/AOG/PCA ohne Referenz) gilt der NM-Rohpreis.
    return ebay > 0 ? ebay : nmMarket;
  }
  // eBay 'Last sold' hat Vorrang, ABER nicht wenn er verdächtig weit UNTER dem Marktpreis
  // liegt (dann hat die Suche günstigere Varianten gemischt — z.B. "Lugia" 30th vs Crystal).
  // eBay nur übernehmen, wenn plausibel: weder >3× unter noch >3× über dem Marktpreis
  // (schützt vor falsch zugeordneten eBay-Treffern, z. B. 168 € statt 0,29 €)
  const implausible = market > 0 && (ebay * 3 < market || ebay > market * 3);
  if (ebay > 0 && !implausible) return ebay;
  return market;
};

export const imageUrl = (cardId: string) => `${API_URL}/images/tcg/${cardId}`;

export const setImageUrl = (setId: string) => `${API_URL}/api/sets/${setId}/image`;

// --- Auth ---
export type AuthUser = { id: number; username: string };

const TOKEN_KEY = 'pokecard_token';

export type PregradeResult = {
  ok: boolean;
  error?: string;
  hint?: string;
  centering?:
    | { left: number; right: number; top: number; bottom: number; worst_side: number }
    | null;
  centering_score?: number | null;
  corners?: Record<string, number>;
  edges?: Record<string, number>;
  surface?: number;
  surface_photo?: { surface?: number; detail?: Record<string, unknown> } | null;
  corner_photos?: { scores?: Record<string, number>; min?: number } | null;
  raking_pair?: { surface?: number; scores?: Record<string, unknown> } | null;
  video?: {
    frames_sampled?: number;
    frames_used?: number;
    frames_front?: number;
    frames_back?: number;
    best_sharpness?: number;
    surface?: number;
    relief?: number;
    warnings?: string[];
  } | null;
  corner_score?: number;
  edge_score?: number;
  combined?: {
    centering_score?: number | null;
    corner_score?: number;
    edge_score?: number;
    surface?: number;
  };
  quality?: { sharpness?: number; glare_pct?: number; notes?: string[] };
  back?: {
    recognized?: boolean;
    centering?: {
      left: number;
      right: number;
      top: number;
      bottom: number;
      worst_side: number;
    } | null;
    centering_score?: number | null;
    corner_score?: number;
    edge_score?: number;
    surface?: number;
  } | null;
  front_from_video?: boolean;
  back_from_video?: boolean;
  estimated_grade?: number;
  estimated_label?: string;
  grade_range?: string;
  warnings?: string[];
  disclaimer?: string;
};

export type PregradeOptions = {
  surface?: File | null;
  surfaceLeft?: File | null;
  surfaceRight?: File | null;
  corners?: (File | null)[];
  video?: File | null;
};

export async function pregradeCards(
  front: File | null,
  back?: File | null,
  opts?: PregradeOptions,
): Promise<PregradeResult> {
  const fd = new FormData();
  if (front) fd.append('front', front);
  if (back) fd.append('back', back);
  if (opts?.surface) fd.append('surface', opts.surface);
  if (opts?.surfaceLeft) fd.append('surface_left', opts.surfaceLeft);
  if (opts?.surfaceRight) fd.append('surface_right', opts.surfaceRight);
  (opts?.corners || []).forEach((c, i) => {
    if (c) fd.append(`corner_${i}`, c);
  });
  if (opts?.video) fd.append('video', opts.video);
  const r = await fetch(`${API_URL}/api/pregrade`, { method: 'POST', body: fd });
  if (!r.ok) {
    let msg = `Fehler ${r.status}`;
    try {
      const j = await r.json();
      if (j?.error) msg = j.error;
    } catch {
      /* ignore */
    }
    throw new Error(msg);
  }
  return r.json();
}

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

async function fetchJson<T>(path: string, init?: RequestInit & { timeoutMs?: number }): Promise<T> {
  const ctrl = new AbortController();
  const timeoutMs = init?.timeoutMs ?? 20000;
  const tm = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: { ...authHeaders(), ...(init?.headers || {}) },
      cache: 'no-store',
      signal: ctrl.signal,
    });
    if (!r.ok) {
      const err = await r.json().catch(() => ({}));
      throw new Error((err as { error?: string }).error || `API ${path} failed: ${r.status}`);
    }
    return r.json();
  } catch (e) {
    if ((e as Error)?.name === 'AbortError') {
      throw new Error('Zeitüberschreitung – Verbindung zu langsam');
    }
    throw e;
  } finally {
    clearTimeout(tm);
  }
}

export const getCollection = () => fetchJson<Card[]>('/api/collection');

export const searchCards = (q: string, limit = 60, offset = 0) =>
  fetchJson<SearchResult[]>(
    `/api/search?q=${encodeURIComponent(q)}&limit=${limit}&offset=${offset}`,
  );

export interface MultiScanItem {
  box: [number, number, number, number];
  confidence: number;
  owned: number;
  wishlisted: boolean;
  card: SearchResult;
}

export async function scanMulti(
  file: Blob,
  fast = false,
): Promise<{ cards: MultiScanItem[]; detected: number }> {
  const fd = new FormData();
  fd.append('file', file, 'multi.jpg');
  const r = await fetch(`${API_URL}/api/scan-multi${fast ? '?fast=1' : ''}`, {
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

export async function scanCard(file: Blob, fast = false): Promise<SearchResult> {
  const fd = new FormData();
  fd.append('file', file, 'scan.jpg');
  const r = await fetch(`${API_URL}/api/scan${fast ? '?fast=1' : ''}`, {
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
  opts?: { language?: string; condition?: string; quantity?: number; grade?: string; wishlist?: boolean; edition?: string; variant?: string; stamp?: string; purchasePrice?: number; sealed?: boolean }
): Promise<void> {
  await fetchJson('/api/collection', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: card.name,
      set_name: card.set_name,
      number: card.number,
      price_eur:
        (opts?.variant === 'normal'
          ? card.price_normal || 0
          : opts?.variant === 'holo'
            ? card.price_holo || 0
            : opts?.variant === 'reverse'
              ? card.price_reverse || 0
              : 0) || card.price_eur,
      price_usd: card.price_usd,
      avg7: card.avg7,
      avg30: card.avg30,
      image_url: card.image_url,
      card_id: card.id,
      language: opts?.language || 'DE',
      condition: opts?.condition || 'NM',
      quantity: opts?.quantity || 1,
      grade: opts?.grade || '',
      edition: opts?.edition || '',
      variant: opts?.variant || '',
      stamp: opts?.stamp || '',
      sealed: opts?.sealed ? 1 : 0,
      purchase_price: opts?.purchasePrice || 0,
      wishlist: opts?.wishlist ? 1 : 0,
    }),
  });
}

export async function deleteFromCollection(id: number): Promise<void> {
  await fetchJson(`/api/collection/${id}`, { method: 'DELETE' });
}

export async function updateCollectionItem(
  id: number,
  patch: Partial<{
    language: string;
    condition: string;
    quantity: number;
    grade: string;
    edition: string;
    variant: string;
    stamp: string;
    purchase_price: number;
    sealed: number;
    for_sale: number;
    for_trade: number;
    sale_price: number;
  }>,
): Promise<void> {
  await fetchJson(`/api/collection/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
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

export async function updateVariant(id: number, variant: string): Promise<void> {
  const token = getToken();
  const r = await fetch(`${API_URL}/api/collection/${id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ variant }),
  });
  if (!r.ok) throw new Error(`Fehler ${r.status}`);
}

export async function updateEdition(id: number, edition: string): Promise<void> {
  await fetchJson(`/api/collection/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ edition }),
  });
}

export async function updateManualPrice(id: number, price: number): Promise<void> {
  await fetchJson(`/api/collection/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ manual_price: price }),
  });
}

export async function refreshCardPrice(id: number): Promise<void> {
  await fetchJson(`/api/collection/${id}/refresh-price`, { method: 'POST' });
}

/** Gewinn/Verlust einer Sammlungszeile (Kaufpreis × Menge vs. aktueller Wert) */
export function cardGain(c: Card): { cost: number; value: number; gain: number; pct: number } | null {
  const cost = (c.purchase_price || 0) * (c.quantity || 1);
  if (cost <= 0) return null;
  const value = effectiveValue(c) * (c.quantity || 1);
  const gain = value - cost;
  return { cost, value, gain, pct: cost > 0 ? (gain / cost) * 100 : 0 };
}

export async function updatePurchasePrice(id: number, price: number): Promise<void> {
  await fetchJson(`/api/collection/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ purchase_price: price }),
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
  price_nm?: number;
  price_lp?: number;
  price_pl?: number;
  price_po?: number;
}

export interface PortfolioHistoryPoint {
  date: string;
  total_eur: number;
  total_de: number;
  total_en: number;
}

export async function getCardHistory(cardId: string, days = 30, grade?: string): Promise<HistoryPoint[]> {
  const extra = grade ? `&grade=${encodeURIComponent(grade)}` : '';
  return fetchJson<HistoryPoint[]>(`/api/history/daily/${cardId}?days=${days}${extra}`);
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
  missing_value?: number;
  missing_value_lp?: number;
}

export interface Sale {
  id: number;
  collection_id?: number;
  card_id?: string;
  name: string;
  set_name: string;
  number: string;
  language: string;
  condition: string;
  grade: string;
  variant: string;
  quantity: number;
  sale_price: number;
  purchase_price: number;
  fees: number;
  sold_at: string;
  note: string;
  created_at?: string;
}

export interface SalesStats {
  count: number;
  units: number;
  revenue: number;
  cost: number;
  profit: number;
  monthly?: { month: string; revenue: number; cost: number; fees: number; profit: number; count: number }[];
  platforms?: { platform: string; revenue: number; profit: number; count: number }[];
}

export async function getSales(): Promise<{ sales: Sale[]; stats: SalesStats }> {
  return fetchJson<{ sales: Sale[]; stats: SalesStats }>('/api/sales');
}

export async function addSale(payload: {
  collection_id: number;
  quantity: number;
  sale_price: number;
  fees?: number;
  sold_at?: string;
  note?: string;
}): Promise<{ ok: boolean; id: number }> {
  return fetchJson('/api/sales', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export async function deleteSale(id: number, restore = false): Promise<void> {
  await fetchJson(`/api/sales/${id}${restore ? '?restore=1' : ''}`, { method: 'DELETE' });
}

export interface CardInfo {
  ok: boolean;
  id?: string;
  name?: string;
  name_en?: string;
  number?: string;
  rarity?: string;
  lang?: string;
  set_id?: string;
  set_name?: string;
  set_name_en?: string;
  abbreviation?: string;
  release_date?: string | null;
  card_count?: number;
  serie_name?: string;
}

export async function getCardInfo(cardId: string): Promise<CardInfo> {
  return fetchJson<CardInfo>(`/api/card-info?card_id=${encodeURIComponent(cardId)}`);
}

export async function updateSealed(id: number, sealed: boolean): Promise<void> {
  await fetchJson(`/api/collection/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sealed: sealed ? 1 : 0 }),
  });
}

export async function updateTargetPrice(id: number, price: number): Promise<void> {
  await fetchJson(`/api/collection/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ target_price: price }),
  });
}

export async function updateAlertPct(id: number, pct: number): Promise<void> {
  await fetchJson(`/api/collection/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ alert_pct: pct }),
  });
}

export async function wishlistMissingForSet(
  setId: string,
): Promise<{ ok: boolean; added: number; value: number }> {
  return fetchJson(`/api/sets/${encodeURIComponent(setId)}/wishlist-missing`, { method: 'POST' });
}

export interface GradedMeta {
  ok: boolean;
  psa10_eur?: number | null;
  psa9_eur?: number | null;
  grade_eur?: number | null;
  pop?: Record<string, number>;
  pop_psa10?: number | null;
  pop_grade?: number | null;
  last_sale_eur?: number | null;
  last_sale_date?: string | null;
  companies_eur?: Record<string, number>;
}

export async function getGradedMeta(cardId: string, grade?: string): Promise<GradedMeta> {
  const g = grade ? `&grade=${encodeURIComponent(grade)}` : '';
  return fetchJson<GradedMeta>(`/api/graded-meta?card_id=${encodeURIComponent(cardId)}${g}`);
}

export async function createShareLink(): Promise<{ ok: boolean; token: string }> {
  return fetchJson('/api/share', { method: 'POST' });
}

export interface SharedCollection {
  username: string;
  slug?: string;
  bio?: string;
  avatar_url?: string;
  badges?: { id: string; label: string; icon: string }[];
  highlights?: { name: string; name_en?: string; set_name: string; number: string; image_url: string; grade: string; value_eur: number; quantity: number }[];
  show_value?: boolean;
  count: number;
  units: number;
  total: number;
  stats?: { graded: number; sets: number; languages: Record<string, number> };
  reputation?: { rating_avg: number; rating_count: number; trades_done: number };
  trade_offers?: { id: number; name: string; set_name: string; number: string; image_url: string; language: string; condition: string; quantity: number; note: string; kind: string; wants: { card_id?: string; name: string }[]; expires_at: string }[];
  op_stats?: { count: number; units: number; total: number; rating_avg?: number; rating_count?: number; trades_done?: number; badges?: { id: string; label: string; icon: string }[]; cards: { name: string; card_set_id: string; set_id: string; image_url: string; quantity: number; value_eur: number }[] } | null;
  mtg_stats?: { count: number; units: number; total: number; rating_avg?: number; rating_count?: number; trades_done?: number; badges?: { id: string; label: string; icon: string }[]; cards: { name: string; card_set_id: string; set_id: string; image_url: string; quantity: number; value_eur: number }[] } | null;
  updated: string;
  cards: {
    name: string;
    name_en: string;
    set_name: string;
    number: string;
    language: string;
    grade: string;
    condition: string;
    quantity: number;
    value_eur: number;
    image_url: string;
    card_id: string;
  }[];
}

export async function getSharedCollection(token: string): Promise<SharedCollection> {
  return fetchJson<SharedCollection>(`/api/shared/${encodeURIComponent(token)}`);
}

export async function getSharedCollectionBySlug(slug: string): Promise<SharedCollection> {
  return fetchJson<SharedCollection>(`/api/shared/slug/${encodeURIComponent(slug)}`);
}

export async function getShareProfile(): Promise<{ ok: boolean; token: string; slug?: string; bio: string; show_value: boolean; avatar_url?: string }> {
  return fetchJson('/api/share/profile');
}

export async function uploadShareAvatar(file: File): Promise<{ ok: boolean; token?: string; slug?: string; avatar_url?: string; error?: string }> {
  const fd = new FormData();
  fd.append('file', file);
  const headers: Record<string, string> = {};
  const token = typeof window !== 'undefined' ? localStorage.getItem('pokecard_token') : null;
  if (token) headers.Authorization = `Bearer ${token}`;
  const r = await fetch(`${API_URL}/api/share/avatar`, { method: 'POST', body: fd, headers });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || 'Profilbild konnte nicht hochgeladen werden');
  return data;
}

export async function deleteShareAvatar(): Promise<{ ok: boolean }> {
  return fetchJson('/api/share/avatar', { method: 'DELETE' });
}

export async function updateShareProfile(payload: {
  bio?: string;
  show_value?: boolean;
  slug?: string;
}): Promise<{ ok: boolean; token: string; slug?: string; bio: string; show_value: boolean; avatar_url?: string; error?: string }> {
  return fetchJson('/api/share/profile', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export async function bulkCollection(
  ids: number[],
  action: 'update' | 'delete',
  patch?: Record<string, unknown>,
): Promise<void> {
  await fetchJson('/api/collection/bulk', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ids, action, ...(patch || {}) }),
  });
}

export async function getPushKey(): Promise<{ enabled: boolean; key: string }> {
  // Cache-Buster: Browser darf keinen alten (kaputten) VAPID-Key cachen
  return fetchJson(`/api/push/key?t=${Date.now()}`);
}

export async function getPushStatus(): Promise<{ devices: number; enabled: boolean }> {
  return fetchJson('/api/push/status');
}

export async function subscribePush(subscription: {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}): Promise<{ ok: boolean }> {
  return fetchJson('/api/push/subscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ subscription }),
  });
}

export async function unsubscribePush(endpoint?: string): Promise<{ ok: boolean }> {
  return fetchJson('/api/push/unsubscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ endpoint }),
  });
}

export async function sendTestPush(): Promise<{ ok: boolean; sent?: number; error?: string }> {
  return fetchJson('/api/push/test', { method: 'POST' });
}

export async function exportCollectionCsv(): Promise<Blob> {
  const r = await fetch(`${API_URL}/api/export/collection.csv`, {
    headers: authHeaders(),
    cache: 'no-store',
  });
  if (!r.ok) throw new Error('CSV Export fehlgeschlagen');
  return r.blob();
}

export async function importCollectionCsv(
  file: File,
): Promise<{ ok: boolean; imported: number; updated: number; skipped: number; errors: string[] }> {
  const fd = new FormData();
  fd.append('file', file, file.name || 'sammlung.csv');
  const r = await fetch(`${API_URL}/api/collection/import`, {
    method: 'POST',
    body: fd,
    headers: authHeaders(),
    cache: 'no-store',
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || `Import fehlgeschlagen (${r.status})`);
  return d;
}

export async function getSetCompletion(): Promise<SetCompletion[]> {
  return fetchJson<SetCompletion[]>('/api/sets/completion');
}


// ------------------------- Tauschbörse / Community -------------------------
export interface TradeOffer {
  id: number;
  card_id: string;
  name: string;
  set_name: string;
  number: string;
  image_url: string;
  language: string;
  condition: string;
  quantity: number;
  note: string;
  created_at: string;
  username: string;
  rating_avg?: number;
  rating_count?: number;
  mine: boolean;
  demand: number;
  interests: number;
  price: number;
  collection_id: number;
  wants: { card_id?: string; name: string }[];
  kind?: string;
  expires_at?: string;
}

export interface TradeThread {
  id: number;
  offer_id: number;
  name: string;
  set_name: string;
  number: string;
  image_url: string;
  username: string;
  last_message: string;
  last_at: string;
  unread: number;
  is_owner: boolean;
  done?: boolean;
  shipping_status?: string;
}

export interface TradeMessage {
  id: number;
  mine: boolean;
  sender: string;
  body: string;
  created_at: string;
}

export interface TradeThreadDetail {
  thread: {
    id: number;
    offer_id: number;
    name: string;
    set_name: string;
    number: string;
    image_url: string;
    username: string;
    language: string;
    condition: string;
    note: string;
    wants?: { card_id?: string; name: string }[];
    is_owner: boolean;
    done?: boolean;
    done_by_me?: boolean;
    shipping_status?: string;
    shipping_note?: string;
    blocked_by_me?: boolean;
    blocked_me?: boolean;
    other_rating_avg?: number;
    other_rating_count?: number;
    my_rating?: number;
    my_comment?: string;
  };
  messages: TradeMessage[];
}

export interface TradeSummary {
  open_offers: number;
  my_offers: number;
  unread: number;
  demand: number;
}

export async function getTradeDemand(cardId: string): Promise<{ count: number }> {
  return fetchJson(`/api/trade/demand?card_id=${encodeURIComponent(cardId)}`);
}

export async function getTradeSummary(): Promise<TradeSummary> {
  return fetchJson('/api/trade/summary');
}

export async function getTradeOffers(cardId?: string): Promise<{ offers: TradeOffer[] }> {
  return fetchJson(cardId ? `/api/trade/offers?card_id=${encodeURIComponent(cardId)}` : '/api/trade/offers');
}

export async function createTradeOffer(payload: {
  card_id?: string;
  name: string;
  set_name?: string;
  number?: string;
  image_url?: string;
  language?: string;
  condition?: string;
  quantity?: number;
  note?: string;
  wants?: { card_id?: string; name: string }[];
  kind?: 'offer' | 'wanted';
  expires_days?: number;
}): Promise<{ ok: boolean; id?: number; error?: string }> {
  return fetchJson('/api/trade/offers', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export async function updateTradeOffer(
  id: number,
  patch: { note?: string; wants?: { card_id?: string; name: string }[]; expires_days?: number },
): Promise<{ ok: boolean }> {
  return fetchJson(`/api/trade/offers/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
}

export async function deleteTradeOffer(id: number): Promise<{ ok: boolean }> {
  return fetchJson(`/api/trade/offers/${id}`, { method: 'DELETE' });
}

export async function tradeInterest(offerId: number): Promise<{ ok: boolean; thread_id?: number }> {
  return fetchJson(`/api/trade/offers/${offerId}/interest`, { method: 'POST' });
}

export async function getTradeThreads(): Promise<{ threads: TradeThread[] }> {
  return fetchJson('/api/trade/threads');
}

export async function getTradeThread(id: number): Promise<TradeThreadDetail> {
  return fetchJson(`/api/trade/threads/${id}`);
}

export type PushPrefs = { price_alerts: number; movers: number; trade_wish: number; price_alerts_op?: number; price_alerts_mtg?: number };

export async function getPushPrefs(): Promise<PushPrefs & { ok: boolean }> {
  return fetchJson('/api/push/prefs');
}

export async function updatePushPrefs(patch: Partial<PushPrefs>): Promise<PushPrefs & { ok: boolean }> {
  return fetchJson('/api/push/prefs', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
}

export async function markTradeDone(id: number): Promise<{ ok: boolean }> {
  return fetchJson(`/api/trade/threads/${id}/done`, { method: 'POST' });
}

export async function blockTradeUser(id: number): Promise<{ ok: boolean }> {
  return fetchJson(`/api/trade/threads/${id}/block`, { method: 'POST' });
}

export async function unblockTradeUser(id: number): Promise<{ ok: boolean }> {
  return fetchJson(`/api/trade/threads/${id}/unblock`, { method: 'POST' });
}

export async function reportTradeUser(
  id: number,
  reason: string,
  note: string,
): Promise<{ ok: boolean; error?: string }> {
  return fetchJson(`/api/trade/threads/${id}/report`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason, note }),
  });
}

export async function updateTradeShipping(
  id: number,
  status: 'pending' | 'shipped' | 'received' | 'completed',
  note = '',
): Promise<{ ok: boolean; status?: string; error?: string }> {
  return fetchJson(`/api/trade/threads/${id}/shipping`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status, note }),
  });
}

export async function rateTrade(
  id: number,
  stars: number,
  comment: string,
): Promise<{ ok: boolean; error?: string }> {
  return fetchJson(`/api/trade/threads/${id}/rate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ stars, comment }),
  });
}

export async function sendTradeMessage(threadId: number, body: string): Promise<{ ok: boolean }> {
  return fetchJson(`/api/trade/threads/${threadId}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ body }),
  });
}

export interface DeckSummary {
  id: number;
  name: string;
  cards: number;
  unique_cards: number;
  created_at: string;
  updated_at: string;
}

export interface DeckCard {
  id: number;
  deck_id: number;
  collection_id: number;
  card_id: string;
  name: string;
  set_name: string;
  number: string;
  image_url: string;
  language: string;
  condition: string;
  grade: string;
  variant: string;
  quantity: number;
  owned_qty: number;
  missing: number;
  market_price?: number;
  missing_cost?: number;
}

export interface DeckDetail {
  deck: { id: number; name: string; created_at: string; updated_at: string };
  cards: DeckCard[];
  total: number;
  missing_total: number;
  missing_cost?: number;
  warnings: string[];
  legality?: {
    pokemon: number;
    basic_pokemon: number;
    trainer: number;
    energy: number;
    unknown: number;
    standard_ok: boolean | null;
    not_standard: string[];
    not_standard_count: number;
  } | null;
}

export async function getDecks(): Promise<{ decks: DeckSummary[] }> {
  return fetchJson('/api/decks');
}

export interface SharedDeck {
  name: string;
  username: string;
  created_at: string;
  total_cards: number;
  total_value: number;
  cards: { name: string; set_name: string; number: string; image_url: string; language: string; condition: string; grade: string; variant: string; quantity: number; price_eur: number; value_eur: number }[];
}

export async function shareDeck(id: number): Promise<{ ok: boolean; token?: string; error?: string }> {
  return fetchJson(`/api/decks/${id}/share`, { method: 'POST' });
}

export async function unshareDeck(id: number): Promise<{ ok: boolean }> {
  return fetchJson(`/api/decks/${id}/share`, { method: 'DELETE' });
}

export async function getSharedDeck(token: string): Promise<SharedDeck> {
  return fetchJson<SharedDeck>(`/api/decks/shared/${encodeURIComponent(token)}`);
}

export async function importDeck(payload: {
  name: string;
  cards: { name: string; set_name?: string; number?: string; card_id?: string; image_url?: string; language?: string; condition?: string; grade?: string; variant?: string; quantity?: number; collection_id?: number }[];
}): Promise<{ ok: boolean; id?: number; cards?: number; error?: string }> {
  return fetchJson('/api/decks/import', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export async function createDeck(name: string): Promise<{ ok: boolean; id?: number; error?: string }> {
  return fetchJson('/api/decks', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  });
}

export async function getDeck(id: number): Promise<DeckDetail> {
  return fetchJson(`/api/decks/${id}`);
}

export async function renameDeck(id: number, name: string): Promise<{ ok: boolean }> {
  return fetchJson(`/api/decks/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  });
}

export async function deleteDeck(id: number): Promise<{ ok: boolean }> {
  return fetchJson(`/api/decks/${id}`, { method: 'DELETE' });
}

export async function addDeckCard(
  deckId: number,
  collectionId: number,
  quantity = 1,
): Promise<{ ok: boolean; error?: string }> {
  return fetchJson(`/api/decks/${deckId}/cards`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ collection_id: collectionId, quantity }),
  });
}

export async function updateDeckCard(
  deckId: number,
  rowId: number,
  quantity: number,
): Promise<{ ok: boolean }> {
  return fetchJson(`/api/decks/${deckId}/cards/${rowId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ quantity }),
  });
}

export async function removeDeckCard(deckId: number, rowId: number): Promise<{ ok: boolean }> {
  return fetchJson(`/api/decks/${deckId}/cards/${rowId}`, { method: 'DELETE' });
}

export async function wishlistMissingFromDeck(
  deckId: number,
): Promise<{ ok: boolean; added: number; updated: number; missing: number; error?: string }> {
  return fetchJson(`/api/decks/${deckId}/wishlist-missing`, { method: 'POST' });
}

export async function wantedMissingFromDeck(
  deckId: number,
): Promise<{ ok: boolean; added: number; skipped: number; missing: number; limit_reached: boolean; error?: string }> {
  return fetchJson(`/api/decks/${deckId}/wanted-missing`, { method: 'POST' });
}

export interface MetaDeckCard {
  count: number;
  name: string;
  category: string;
  set_code: string;
  number: string;
  owned: number;
  missing: number;
  collection_id: number;
  card_id: string;
  image_url: string;
  set_name: string;
  language: string;
  price_eur?: number;
  price_usd?: number;
  avg7?: number;
  avg30?: number;
  price_de?: number;
  price_en?: number;
  price_normal?: number;
  price_holo?: number;
  price_reverse?: number;
  rarity?: string;
}

export interface MetaDeck {
  id: string;
  name: string;
  share: number | null;
  win_rate: number | null;
  source: string;
  total: number;
  owned_cards: number;
  missing_cards: number;
  coverage: number;
  cards: MetaDeckCard[];
}

export async function getMetaDecks(): Promise<{ decks: MetaDeck[] }> {
  return fetchJson('/api/decks/meta');
}

export async function importMetaDeck(id: string): Promise<{ ok: boolean; id?: number; error?: string }> {
  return fetchJson(`/api/decks/meta/${encodeURIComponent(id)}/import`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
}

export interface SystemStatus {
  ok: boolean;
  cards: number;
  sets: number;
  missing_prices: number;
  missing_images: number;
  price_checked_at: string;
  price_sources: Record<string, number>;
  graded_rows: number;
  backups?: { name: string; size_mb: number; mtime: string }[];
  restore_test?: { ok?: boolean; time?: string; backup?: string; integrity?: string; cards?: number; sets?: number; error?: string };
  meta_updated?: string;
  cron_status?: { updated_at?: string; jobs?: { id?: string; name?: string; schedule?: string; enabled?: boolean; state?: string; last_run_at?: string | null; last_status?: string | null; last_error?: string; next_run_at?: string | null }[] };
  errors_24h?: number;
  recent_errors?: { message: string; source: string; context: string; created_at: string }[];
}

export async function getSystemStatus(): Promise<SystemStatus> {
  return fetchJson('/api/status');
}

export interface CrossPortfolio {
  totals: { value: number; units: number; cards: number; by_tcg: { tcg: string; value: number; units: number; cards: number }[] };
  history: { date: string; value: number }[];
}

export function getCrossPortfolio(days = 30, tcg = 'all'): Promise<CrossPortfolio> {
  return fetchJson<CrossPortfolio>(`/api/portfolio/all?days=${days}&tcg=${encodeURIComponent(tcg)}`);
}

export async function getPushHistory(): Promise<{ events: { id: number; title: string; body: string; url: string; sent: number; created_at: string }[] }> {
  return fetchJson('/api/push/history');
}

export interface PortfolioMovers {
  gainers: { tcg: string; card_id: string; name: string; pct: number; from: number; to: number; date: string }[];
  losers: { tcg: string; card_id: string; name: string; pct: number; from: number; to: number; date: string }[];
}

export function getPortfolioMovers(days = 30, tcg = 'all'): Promise<PortfolioMovers> {
  return fetchJson<PortfolioMovers>(`/api/portfolio/movers?days=${days}&tcg=${encodeURIComponent(tcg)}`);
}

export interface PriceCompareSource { id: string; label: string; eur: number; usd: number | null; note: string }
export interface PriceCompareResult { ok: boolean; sources: PriceCompareSource[]; cheapest?: PriceCompareSource | null }

export function getPriceCompare(tcg: 'pokemon' | 'op' | 'mtg', cardId: string): Promise<PriceCompareResult> {
  return fetchJson<PriceCompareResult>(`/api/price-compare?tcg=${tcg}&card_id=${encodeURIComponent(cardId)}`);
}
