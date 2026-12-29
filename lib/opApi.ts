const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://cards.merdia.de';

function authHeaders(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  const t = localStorage.getItem('pokecard_token');
  return t ? { Authorization: `Bearer ${t}` } : {};
}

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const r = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { ...authHeaders(), ...(init?.headers || {}) },
    cache: 'no-store',
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((data as { error?: string }).error || `Fehler ${r.status}`);
  return data as T;
}

export interface OpCard {
  id: string;
  card_set_id: string;
  set_id: string;
  set_name: string;
  name: string;
  card_text: string;
  color: string;
  card_type: string;
  rarity: string;
  cost: string;
  power: string;
  counter: string;
  life: string;
  sub_types: string;
  image_url: string;
  price_usd: number;
  price_eur: number;
  price_nm?: number;
  price_ex?: number;
  price_gd?: number;
  price_lp?: number;
  price_pl?: number;
  price_po?: number;
}

export interface OpEntry extends OpCard {
  entry_id: number;
  quantity: number;
  condition: string;
  language: string;
  wishlist: boolean;
  purchase_price: number;
  target_price?: number;
  alert_pct?: number;
  location?: string;
  grader?: string;
  cert_number?: string;
  grade?: string;
  graded_price?: number;
}

export interface OpSet {
  set_id: string;
  set_name: string;
  count: number;
  logo_url?: string;
}

export function listOpCards(params: { q?: string; set?: string; limit?: number; offset?: number }): Promise<{ total: number; cards: OpCard[] }> {
  const sp = new URLSearchParams();
  if (params.q) sp.set('q', params.q);
  if (params.set) sp.set('set', params.set);
  sp.set('limit', String(params.limit ?? 60));
  sp.set('offset', String(params.offset ?? 0));
  return req(`/api/op/cards?${sp.toString()}`);
}

export function listOpSets(): Promise<OpSet[]> {
  return req('/api/op/sets');
}

export function getOpCollection(): Promise<OpEntry[]> {
  return req('/api/op/collection');
}

export function addOpEntry(cardId: string, opts?: { quantity?: number; wishlist?: boolean; condition?: string; language?: string; purchase_price?: number; target_price?: number }): Promise<{ ok: boolean; id: number }> {
  return req('/api/op/collection', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ card_id: cardId, ...(opts || {}) }),
  });
}

export function updateOpEntry(id: number, payload: { quantity?: number; condition?: string; language?: string; wishlist?: boolean; purchase_price?: number; target_price?: number; alert_pct?: number; location?: string; grader?: string; cert_number?: string; grade?: string; graded_price?: number }): Promise<{ ok: boolean }> {
  return req(`/api/op/collection/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function deleteOpEntry(id: number): Promise<{ ok: boolean }> {
  return req(`/api/op/collection/${id}`, { method: 'DELETE' });
}

export function getOpPortfolioHistory(days = 30): Promise<{ dates: string[]; points: number[] }> {
  return req(`/api/op/portfolio/history?days=${days}`);
}

export interface OpDeckSummary { id: number; name: string; total_cards: number; created_at?: string }
export interface OpDeckDetail { id: number; name: string; total_cards: number; total_value: number; leaders: number; cards: (OpCard & { entry_id: number; quantity: number })[] }

export function listOpDecks(): Promise<OpDeckSummary[]> { return req('/api/op/decks'); }
export function createOpDeck(name: string): Promise<{ ok: boolean; id: number; name: string }> {
  return req('/api/op/decks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }) });
}
export function deleteOpDeck(id: number): Promise<{ ok: boolean }> { return req(`/api/op/decks/${id}`, { method: 'DELETE' }); }
export function getOpDeck(id: number): Promise<OpDeckDetail> { return req(`/api/op/decks/${id}`); }
export function addOpDeckCard(deckId: number, cardId: string, quantity = 1): Promise<{ ok: boolean }> {
  return req(`/api/op/decks/${deckId}/cards`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ card_id: cardId, quantity }) });
}
export function updateOpDeckCard(deckId: number, entryId: number, quantity: number): Promise<{ ok: boolean }> {
  return req(`/api/op/decks/${deckId}/cards/${entryId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ quantity }) });
}
export function deleteOpDeckCard(deckId: number, entryId: number): Promise<{ ok: boolean }> {
  return req(`/api/op/decks/${deckId}/cards/${entryId}`, { method: 'DELETE' });
}

export interface OpTradeOffer {
  id: number; user_id: number; username: string; kind: 'offer' | 'wanted'; quantity: number; condition: string;
  note: string; expires_at: string; created_at: string; card_id: string; name: string; card_set_id: string;
  set_id: string; set_name: string; image_url: string; price_eur: number; card_type: string; rarity: string;
  interest_count: number; interested_by_me: boolean; is_mine: boolean;
}
export function listOpTradeOffers(): Promise<OpTradeOffer[]> { return req('/api/op/trade/offers'); }
export function createOpTradeOffer(payload: { card_id: string; kind: 'offer' | 'wanted'; quantity?: number; condition?: string; note?: string; expires_days?: number }): Promise<{ ok: boolean; id: number; error?: string }> {
  return req('/api/op/trade/offers', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
}
export function deleteOpTradeOffer(id: number): Promise<{ ok: boolean }> { return req(`/api/op/trade/offers/${id}`, { method: 'DELETE' }); }
export function toggleOpTradeInterest(id: number): Promise<{ ok: boolean; active: boolean }> {
  return req(`/api/op/trade/offers/${id}/interest`, { method: 'POST' });
}

export interface OpTradeThread { id: number; offer_id: number; offer_user_id: number; interest_user_id: number; kind: string; offer_status: string; name: string; card_set_id: string; image_url: string; price_eur: number; offer_user: string; interest_user: string; last_message: string | null; last_at: string | null; is_owner: boolean; shipping_status?: string; done?: number; my_rating?: number; their_rating?: number }
export interface OpTradeMessage { id: number; sender_id: number; body: string; created_at: string; username?: string; mine: boolean }
export function startOpTradeThread(offerId: number): Promise<{ ok: boolean; thread_id: number; error?: string }> { return req(`/api/op/trade/offers/${offerId}/thread`, { method: 'POST' }); }
export function listOpTradeThreads(): Promise<OpTradeThread[]> { return req('/api/op/trade/threads'); }
export function blockOpTradeUser(uid: number): Promise<{ ok: boolean; blocked: boolean }> { return req(`/api/op/trade/block/${uid}`, { method: 'POST' }); }
export function reportOpTradeUser(uid: number, reason: string, note = ''): Promise<{ ok: boolean }> { return req(`/api/op/trade/report/${uid}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reason, note }) }); }
export function updateOpTradeThread(threadId: number, payload: { shipping_status?: string; done?: boolean }): Promise<{ ok: boolean }> { return req(`/api/op/trade/threads/${threadId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }); }
export function rateOpTradeThread(threadId: number, rating: number, comment = ''): Promise<{ ok: boolean }> { return req(`/api/op/trade/threads/${threadId}/rating`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rating, comment }) }); }
export function getOpTradeMessages(threadId: number): Promise<OpTradeMessage[]> { return req(`/api/op/trade/threads/${threadId}/messages`); }
export function sendOpTradeMessage(threadId: number, body: string): Promise<{ ok: boolean }> { return req(`/api/op/trade/threads/${threadId}/messages`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ body }) }); }

export async function scanOpCard(file: Blob): Promise<import('@/types').SearchResult> {
  const fd = new FormData();
  fd.append('file', file, 'scan.jpg');
  const r = await fetch(`${API_URL}/api/op/scan`, {
    method: 'POST',
    body: fd,
    headers: authHeaders(),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((data as { error?: string }).error || 'Karte nicht erkannt');
  return data as import('@/types').SearchResult;
}

export async function scanOpMulti(file: Blob): Promise<{ cards: { box: [number, number, number, number]; confidence: number; owned: number; wishlisted: boolean; card: import('@/types').SearchResult }[]; detected: number }> {
  const fd = new FormData();
  fd.append('file', file, 'multi.jpg');
  const r = await fetch(`${API_URL}/api/op/scan-multi`, { method: 'POST', body: fd, headers: authHeaders() });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((data as { error?: string }).error || 'Scan fehlgeschlagen');
  return data;
}

export function fmtOpEur(v: number): string {
  return new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(v || 0);
}

export function shareDeck(id: number): Promise<{ ok: boolean; token?: string; error?: string }> {
  return req(`/api/op/decks/${id}/share`, { method: 'POST' });
}
export function getSharedDeck(token: string): Promise<import('@/lib/api').SharedDeck> {
  return req(`/api/op/decks/shared/${encodeURIComponent(token)}`);
}

export function collectionToCsv(entries: OpEntry[]): string {
  const head = 'card_id,quantity,condition,language,wishlist,purchase_price,target_price';
  const rows = entries.map((e) => [e.id, e.quantity || 1, e.condition || 'NM', e.language || 'EN', e.wishlist ? 1 : 0, e.purchase_price || 0, e.target_price || 0].join(','));
  return [head, ...rows].join('\n');
}

export async function importCollectionCsv(text: string): Promise<number> {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  let n = 0;
  for (const line of lines) {
    if (/^card_id,/i.test(line)) continue;
    const p = line.split(',').map((x) => x.trim());
    if (p.length < 2 || !p[0]) continue;
    const cardId = p[0];
    const qty = Math.max(1, parseInt(p[1] || '1', 10) || 1);
    const wishlist = p[4] === '1' || /^true$/i.test(p[4] || '');
    try {
      await addOpEntry(cardId, { quantity: qty, condition: p[2] || 'NM', language: p[3] || 'EN', wishlist, purchase_price: Number(p[5] || 0) || 0 });
      n += 1;
    } catch {
      /* Karte unbekannt → überspringen */
    }
  }
  return n;
}

export function getOpHistory(id: string, days = 30): Promise<{ date: string; price_eur: number; price_nm?: number; price_lp?: number; price_pl?: number; price_po?: number }[]> {
  return req(`/api/op/history/${encodeURIComponent(id)}?days=${days}`);
}

export function importDeckJson(payload: { name: string; cards: { card_id: string; quantity?: number }[] }): Promise<{ ok: boolean; id: number; name: string; added: number; error?: string }> {
  return req(`/api/op/decks/import`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
}

export function getOpSetsCompletion(): Promise<{ set_id: string; name?: string; total: number; owned: number; missing_value: number; missing_value_lp?: number }[]> {
  return req(`/api/op/sets/completion`);
}
export function wishlistOpMissingForSet(setId: string): Promise<{ ok: boolean; added: number; value: number }> {
  return req(`/api/op/sets/${encodeURIComponent(setId)}/wishlist-missing`, { method: 'POST' });
}

export function getSales(): Promise<{ sales: import('@/lib/api').Sale[]; stats: import('@/lib/api').SalesStats }> {
  return req(`/api/op/sales`);
}
export function addSale(payload: { collection_id: number; quantity?: number; sale_price: number; fees?: number; sold_at?: string; note?: string; platform?: string; reduce_collection?: boolean }): Promise<{ ok: boolean; id: number }> {
  return req(`/api/op/sales`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
}
export function deleteSale(id: number, restore = false): Promise<{ ok: boolean }> {
  return req(`/api/op/sales/${id}${restore ? '?restore=1' : ''}`, { method: 'DELETE' });
}

export function importDeckText(payload: { url?: string; text?: string; name?: string }): Promise<{ ok: boolean; id?: number; name?: string; added?: number; missing?: string[]; error?: string }> {
  return req(`/api/op/decks/import-text`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
}

export function getGradedMeta(id: string, grade: string): Promise<{ ok: boolean; price: number; source: string; found?: number; error?: string }> {
  return req(`/api/op/graded-meta/${encodeURIComponent(id)}?grade=${encodeURIComponent(grade)}`);
}
