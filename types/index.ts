export interface Card {
  id: number;
  name: string;
  name_en?: string;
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
  quantity: number;
  language?: string;
  condition?: string;
  wishlist?: number;
  price_de?: number;
  price_en?: number;
  price_normal?: number;
  price_holo?: number;
  price_reverse?: number;
  price_nm?: number;
  price_ex?: number;
  price_gd?: number;
  price_lp?: number;
  price_pl?: number;
  price_po?: number;
  price_prev?: number;
  price_source?: string;
  price_conf?: number;
  price_checked_at?: string;
  ebay_sold?: number;
  edition?: string;
  edition_possible?: boolean;
  variant?: string;
  variants?: string;
  stamp?: string;
  purchase_price?: number;
  added_at: string;
  hist_pct_24h?: number | null;
  hist_pct_7d?: number | null;
  hist_pct_30d?: number | null;
  target_price?: number;
  location?: string;
  grader?: string;
  cert_number?: string;
  alert_pct?: number;
  rarity?: string;
  sealed?: number;
  sealed_promo?: number;
  for_sale?: number;
  for_trade?: number;
  sale_price?: number;
  demand?: number;
}

export interface SearchResult {
  id: string;
  name: string;
  name_en?: string;
  set_name: string;
  number: string;
  price_eur: number;
  price_usd: number;
  avg7: number;
  avg30: number;
  image_url: string;
  price_de?: number;
  price_en?: number;
  price_normal?: number;
  price_holo?: number;
  price_reverse?: number;
  price_nm?: number;
  price_ex?: number;
  price_gd?: number;
  price_lp?: number;
  price_pl?: number;
  price_po?: number;
  rarity?: string;
  ebay_sold?: number;
  edition_possible?: boolean;
  lang?: string;
  variants?: string;
  sealed_promo?: number;
  confidence?: number;
  scan_hints?: {
    language?: string | null;
    grade?: string;
    grade_company?: string;
    first_edition?: boolean;
    edition?: string;
    stamp?: string;
    promo_stamp?: { present: boolean; confidence: number };
    variant?: string;
    variants?: Record<string, { present: boolean; confidence: number }>;
  };
}

export type SortMode = 'value' | 'gain' | 'name' | 'new' | 'roi' | 'alarm';

export type TimeRange = '7D' | '1M' | '3M' | '6M' | 'All';

export type Tab = 'home' | 'scan' | 'collection' | 'pokedex' | 'trade' | 'settings';

export interface CardSet {
  name: string;
  name_en?: string;
  abbreviation?: string;
  set_code: string | null;
  set_id: string;
  card_count: number;
  number_count?: number;
  sealed_count?: number;
  language?: string | null;
  release_date?: string | null;
  logo_url?: string;
  logo_white?: boolean;
  cover_card?: boolean;
  symbol?: string;
  serie?: string;
  serie_name?: string;
  series_logo?: string;
  lang?: string;
}
