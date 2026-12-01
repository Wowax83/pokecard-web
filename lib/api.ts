import { Card, CardSet, SearchResult } from '@/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://cards.merdia.de';

export const fmtEur = (n: number) => '€' + n.toFixed(2);

export const effectivePrice = (c: Card) =>
  c.manual_price > 0 ? c.manual_price : c.price_eur;

export const imageUrl = (cardId: string) => `${API_URL}/images/tcg/${cardId}`;

export const setImageUrl = (setId: string) => `${API_URL}/api/sets/${setId}/image`;

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const r = await fetch(`${API_URL}${path}`, { ...init, cache: 'no-store' });
  if (!r.ok) throw new Error(`API ${path} failed: ${r.status}`);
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

export async function addToCollection(card: SearchResult): Promise<void> {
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
    }),
  });
}

export async function deleteFromCollection(id: number): Promise<void> {
  await fetchJson(`/api/collection/${id}`, { method: 'DELETE' });
}
