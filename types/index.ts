export interface Card {
  id: number;
  name: string;
  set_name: string;
  number: string;
  price_eur: number;
  price_usd: number;
  avg7: number;
  avg30: number;
  image_url: string;
  card_id: string;
  grade: string;
  manual_price: number;
  added_at: string;
}

export interface SearchResult {
  id: string;
  name: string;
  set_name: string;
  number: string;
  price_eur: number;
  price_usd: number;
  avg7: number;
  avg30: number;
  image_url: string;
}

export type SortMode = 'value' | 'name' | 'new';

export type Tab = 'home' | 'scan' | 'collection';
