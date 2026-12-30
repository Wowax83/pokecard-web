'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronRight, Anchor, Layers, Heart, Plus, Trash2, X, Minus, Package, FileText, Eye, EyeOff, TrendingUp, TrendingDown } from 'lucide-react';
import CollectionList from '@/components/CollectionList';
import InventoryReport from '@/components/InventoryReport';
import type { Card, SearchResult, SortMode, TimeRange } from '@/types';
import SearchBar from '@/components/SearchBar';
import SetBrowser, { type SetBrowserSource } from '@/components/SetBrowser';
import type { CardSet } from '@/types';
import { useLanguage } from '@/lib/i18n';
import PortfolioChart from '@/components/PortfolioChart';
import PreGrading from '@/components/PreGrading';
import { getPortfolioMovers, type PortfolioMovers } from '@/lib/api';
import ValueDistributionView from '@/components/ValueDistributionView';
import { getOpPortfolioHistory, listOpDecks, createOpDeck, deleteOpDeck, getOpDeck, addOpDeckCard, updateOpDeckCard, deleteOpDeckCard, listOpTradeOffers, createOpTradeOffer, deleteOpTradeOffer, toggleOpTradeInterest, startOpTradeThread, listOpTradeThreads, getOpTradeMessages, sendOpTradeMessage, updateOpTradeThread, rateOpTradeThread, blockOpTradeUser, reportOpTradeUser, type OpDeckSummary, type OpDeckDetail, type OpTradeOffer, type OpTradeThread, type OpTradeMessage , shareDeck , collectionToCsv, importCollectionCsv , getOpHistory , importDeckJson , getOpSetsCompletion, wishlistOpMissingForSet , addSale as addOpSale , importDeckText , getGradedMeta } from '@/lib/opApi';
import {
  addOpEntry,
  deleteOpEntry,
  fmtOpEur,
  getOpCollection,
  listOpCards,
  listOpSets,
  updateOpEntry,
  type OpCard,
  type OpEntry,
  type OpSet,
} from '@/lib/opApi';

type Tab = 'dashboard' | 'collection' | 'catalog' | 'sets' | 'decks' | 'trade' | 'wishlist';

import PriceCompare from '@/components/PriceCompare';

function historySeries(hist: { date: string; price_eur: number; price_nm?: number; price_lp?: number; price_pl?: number; price_po?: number }[], cond: 'market' | 'NM' | 'LP' | 'PL' | 'PO'): number[] {
  const factor: Record<string, number> = { NM: 1, LP: 0.5, PL: 0.3, PO: 0.15 };
  return hist.map((h) => {
    if (cond === 'market') return h.price_eur || 0;
    const k = `price_${cond.toLowerCase()}` as 'price_nm' | 'price_lp' | 'price_pl' | 'price_po';
    const v = Number(h[k] || 0);
    if (v > 0) return v;
    return (h.price_eur || 0) * (factor[cond] || 1);
  });
}

export default function OnePieceApp({ mode = 'home' }: { mode?: 'home' | 'collection' | 'pokedex' | 'trade' }) {
  const { t } = useLanguage();
  const [tab, setTab] = useState<Tab>(mode === 'home' ? 'dashboard' : mode === 'pokedex' ? 'catalog' : mode === 'trade' ? 'trade' : 'sets');
  useEffect(() => {
    setTab(mode === 'home' ? 'dashboard' : mode === 'pokedex' ? 'catalog' : mode === 'trade' ? 'trade' : 'sets');
  }, [mode]);
  const [collection, setCollection] = useState<OpEntry[]>([]);
  const [cards, setCards] = useState<OpCard[]>([]);
  const [sets, setSets] = useState<OpSet[]>([]);
  const [total, setTotal] = useState(0);
  const [query, setQuery] = useState('');
  const [setFilter, setSetFilter] = useState('');
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [detail, setDetail] = useState<OpCard | null>(null);
  const [detailHist, setDetailHist] = useState<{ date: string; price_eur: number; price_nm?: number; price_lp?: number; price_pl?: number; price_po?: number }[]>([]);
  const [chartCond, setChartCond] = useState<'market' | 'NM' | 'LP' | 'PL' | 'PO'>('market');
  const [hideNoPrice, setHideNoPrice] = useState(false);
  const [deckImportOpen, setDeckImportOpen] = useState(false);
  const [deckImportText, setDeckImportText] = useState('');
  const [deckImportName, setDeckImportName] = useState('');
  const [detailTarget, setDetailTarget] = useState('');
  const [notice, setNotice] = useState('');
  const [authError, setAuthError] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [distOpen, setDistOpen] = useState(false);
  const [hideTotal, setHideTotal] = useState(false);
  const [hist, setHist] = useState<{ dates: string[]; points: number[] }>({ dates: [], points: [] });
  const [decks, setDecks] = useState<OpDeckSummary[]>([]);
  const [deck, setDeck] = useState<OpDeckDetail | null>(null);
  const [newDeckName, setNewDeckName] = useState('');
  const [movers, setMovers] = useState<PortfolioMovers | null>(null);
  const [preGradeOpen, setPreGradeOpen] = useState(false);
  const [offers, setOffers] = useState<OpTradeOffer[]>([]);
  const [tradeFilter, setTradeFilter] = useState<'all' | 'mine' | 'chats'>('all');
  const [threads, setThreads] = useState<OpTradeThread[]>([]);
  const [chat, setChat] = useState<OpTradeThread | null>(null);
  const [chatMsgs, setChatMsgs] = useState<OpTradeMessage[]>([]);
  const [chatText, setChatText] = useState('');
  const [tradeKind, setTradeKind] = useState<'offer' | 'wanted'>('offer');
  const [tradeCardId, setTradeCardId] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('value');
  const timeRange: TimeRange = '1M';

  const owned = useMemo(() => collection.filter((e) => !e.wishlist), [collection]);
  const wishlist = useMemo(() => collection.filter((e) => e.wishlist), [collection]);
  const toCard = useCallback((e: OpEntry): Card => ({
    id: e.entry_id, name: e.name, name_en: e.name, set_name: e.set_name, number: e.card_set_id,
    price_eur: (e.grade && (e.graded_price || 0) > 0) ? (e.graded_price || 0) : (e.price_eur || 0), price_usd: e.price_usd || 0, avg7: 0, avg30: 0, image_url: e.image_url,
    card_id: e.id, grade: e.grade || '', manual_price: 0, quantity: e.quantity || 1, language: e.language || 'EN',
    condition: e.condition || 'NM', wishlist: e.wishlist ? 1 : 0, purchase_price: e.purchase_price || 0, target_price: e.target_price || 0, alert_pct: e.alert_pct || 0,
    added_at: '', rarity: e.rarity,
  }), []);

  const searchOp = useCallback(async (q: string, limit: number, offset: number): Promise<SearchResult[]> => {
    const r = await listOpCards({ q, limit, offset });
    return r.cards.map((c) => ({
      id: c.id, name: c.name, name_en: c.name, set_name: c.set_name, number: c.card_set_id,
      price_eur: c.price_eur || 0, price_usd: c.price_usd || 0, avg7: 0, avg30: 0,
      image_url: c.image_url, rarity: c.rarity,
    }));
  }, []);

  const collectionInfo = useMemo(() => {
    const m = new Map<string, { qty: number; grades: string[] }>();
    for (const e of owned) {
      const cur = m.get(e.id) || { qty: 0, grades: [] };
      cur.qty += e.quantity || 1;
      m.set(e.id, cur);
    }
    return m;
  }, [owned]);

  const reloadCollection = useCallback(async () => {
    try {
      setCollection(await getOpCollection());
      setAuthError(false);
    } catch (e) {
      if (e instanceof Error && /401|Anmeldung|Token/i.test(e.message)) setAuthError(true);
    }
  }, []);

  const setSource: SetBrowserSource = useMemo(() => ({
    getSets: async (): Promise<CardSet[]> => {
      const ss = await listOpSets();
      return ss.map((x) => ({
        name: x.set_name, name_en: x.set_name, abbreviation: x.set_id, set_code: x.set_id,
        set_id: x.set_id, card_count: x.count, language: 'en', lang: 'en', serie_name: 'One Piece',
        logo_url: x.logo_url || '', cover_card: true,
      }));
    },
    getSetCards: async (setId: string): Promise<SearchResult[]> => {
      const r = await listOpCards({ set: setId, limit: 200 });
      return r.cards.map((c) => ({
        id: c.id, name: c.name, name_en: c.name, set_name: c.set_name, number: c.card_set_id,
        price_eur: c.price_eur || 0, price_usd: c.price_usd || 0, avg7: 0, avg30: 0,
        image_url: c.image_url, rarity: c.rarity,
      }));
    },
    getSetCompletion: () => getOpSetsCompletion(),
    wishlistMissingForSet: (sid: string) => wishlistOpMissingForSet(sid),
  }), [owned, wishlist, reloadCollection]);

  const ownedCards = useMemo(() => owned.map(toCard), [owned, toCard]);
  const allCards = useMemo(() => collection.map(toCard), [collection, toCard]);
  const opWishlistIds = useMemo(() => new Set(wishlist.map((e) => e.id)), [wishlist]);

  const totalValue = useMemo(() => owned.reduce((s, e) => s + (e.price_eur || 0) * (e.quantity || 1), 0), [owned]);
  const units = useMemo(() => owned.reduce((s, e) => s + (e.quantity || 1), 0), [owned]);
  const catalogTotal = useMemo(() => sets.reduce((n, x) => n + (x.count || 0), 0), [sets]);
  const ownedUnique = useMemo(() => new Set(owned.map((e) => e.id)).size, [owned]);
  const completionPct = catalogTotal > 0 ? Math.min(100, (ownedUnique / catalogTotal) * 100) : 0;
  const topOwned = useMemo(() => [...owned].sort((a, b) => (b.price_eur || 0) * (b.quantity || 1) - (a.price_eur || 0) * (a.quantity || 1)), [owned]);
  const topFan = topOwned.slice(0, 3);
  const hasHist = hist.points.length >= 2;
  const delta24 = hasHist ? hist.points[hist.points.length - 1] - hist.points[Math.max(0, hist.points.length - 2)] : 0;
  const deltaPct = hasHist && hist.points[hist.points.length - 2] > 0 ? (delta24 / hist.points[hist.points.length - 2]) * 100 : 0;

  useEffect(() => {
    reloadCollection();
    listOpSets().then(setSets).catch(() => {});
  }, [reloadCollection]);
  useEffect(() => {
    const onVis = () => { if (document.visibilityState === 'visible') void reloadCollection(); };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('focus', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('focus', onVis);
    };
  }, [reloadCollection]);


  useEffect(() => {
    getOpPortfolioHistory(30).then(setHist).catch(() => setHist({ dates: [], points: [] }));
  }, [collection.length, totalValue]);

  useEffect(() => {
    let cancelled = false;
    setCatalogLoading(true);
    const tm = setTimeout(() => {
      listOpCards({ q: query, set: setFilter, limit: 120 })
        .then((r) => {
          if (cancelled) return;
          setCards(r.cards);
          setTotal(r.total);
          setAuthError(false);
        })
        .catch(() => {})
        .finally(() => {
          if (!cancelled) setCatalogLoading(false);
        });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(tm);
    };
  }, [query, setFilter]);

  useEffect(() => {
    if (!detail) { setDetailHist([]); setChartCond('market'); return; }
    let alive = true;
    getOpHistory(detail.id, 30).then((h) => { if (alive) setDetailHist(h || []); }).catch(() => { if (alive) setDetailHist([]); });
    return () => { alive = false; };
  }, [detail]);

  useEffect(() => {
    if (!detail) { setDetailTarget(''); return; }
    const e = collection.find((x) => x.id === detail.id);
    setDetailTarget(e && (e.target_price || 0) > 0 ? String(e.target_price) : '');
  }, [detail, collection]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(''), 2500);
    return () => clearTimeout(t);
  }, [notice]);

  const loadDecks = useCallback(async () => {
    try { setDecks(await listOpDecks()); } catch { setDecks([]); }
  }, []);

  const loadDeck = useCallback(async (id: number) => {
    try { setDeck(await getOpDeck(id)); } catch { setDeck(null); }
  }, []);

  useEffect(() => {
    if (tab === 'decks') loadDecks();
  }, [tab, loadDecks]);

  const loadOffers = useCallback(async () => {
    try { setOffers(await listOpTradeOffers()); } catch { setOffers([]); }
    try { setThreads(await listOpTradeThreads()); } catch { setThreads([]); }
  }, []);

  const openChat = useCallback(async (t: OpTradeThread) => {
    setChat(t); setChatMsgs([]);
    try { setChatMsgs(await getOpTradeMessages(t.id)); } catch { setChatMsgs([]); }
  }, []);

  useEffect(() => {
    if (tab === 'trade') loadOffers();
  }, [tab, loadOffers]);
  useEffect(() => {
    getPortfolioMovers(30, 'op').then(setMovers).catch(() => setMovers(null));
  }, []);


  async function add(card: OpCard, wishlist = false) {
    try {
      await addOpEntry(card.id, { wishlist, quantity: 1 });
      await reloadCollection();
      setNotice(wishlist ? 'Auf die Wunschliste gesetzt' : 'Zur Sammlung hinzugefügt');
    } catch (e) {
      setNotice(e instanceof Error ? e.message : 'Aktion fehlgeschlagen');
    }
  }

  async function changeQty(entry: OpEntry, delta: number) {
    const next = Math.max(1, (entry.quantity || 1) + delta);
    setCollection((prev) => prev.map((e) => (e.entry_id === entry.entry_id ? { ...e, quantity: next } : e)));
    try {
      await updateOpEntry(entry.entry_id, { quantity: next });
    } catch {
      reloadCollection();
    }
  }

  async function remove(entry: OpEntry) {
    setCollection((prev) => prev.filter((e) => e.entry_id !== entry.entry_id));
    try {
      await deleteOpEntry(entry.entry_id);
    } catch {
      reloadCollection();
    }
  }

  async function moveToCollection(entry: OpEntry) {
    try {
      await addOpEntry(entry.id, { wishlist: false, quantity: 1 });
      await deleteOpEntry(entry.entry_id);
      await reloadCollection();
      setNotice('In die Sammlung übernommen');
    } catch {
      reloadCollection();
    }
  }

  const wishlistSorted = [...wishlist].sort((a, b) => {
    const gap = (e: typeof a) => {
      const t = e.target_price || 0; const p = e.price_eur || 0;
      if (t <= 0 || p <= 0) return -1;
      if (p <= t) return 1e9;
      return (p - t) / t;
    };
    return gap(b) - gap(a);
  });
  const wishlistWithTarget = wishlist.filter((e) => (e.target_price || 0) > 0).length;
  const wishlistReached = wishlist.filter((e) => (e.target_price || 0) > 0 && (e.price_eur || 0) > 0 && (e.price_eur || 0) <= (e.target_price || 0)).length;
  const wishlistCost = wishlist.reduce((n, e) => n + (e.price_eur || 0) * (e.quantity || 1), 0);
  const wishlistSaving = wishlist.reduce((n, e) => {
    const t = e.target_price || 0; const p = e.price_eur || 0;
    return n + (t > 0 && p > t ? p - t : 0);
  }, 0);
  const list = tab === 'wishlist' ? wishlistSorted : owned;
  const setCount = new Set(owned.map((e) => e.set_id)).size;

  return (
    <div className="relative min-h-screen bg-background pb-28 text-foreground">
      <div className="pointer-events-none fixed inset-x-0 top-0 h-64 bg-[radial-gradient(60%_100%_at_50%_0%,rgba(249,115,22,0.10),transparent)]" />
      <div className={tab === 'sets' || tab === 'dashboard' ? 'relative pb-28' : 'relative mx-auto max-w-3xl px-4 pb-28 pt-4'}>
        {tab === 'sets' ? (
          <>
            <div className="flex items-center justify-between px-5 pt-6">
              <div className="flex items-center gap-2.5">
                <span className="flex h-[38px] w-[38px] items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-600 text-black shadow-lg shadow-orange-900/30">
                  <Anchor size={20} />
                </span>
                <div>
                  <div className="bg-gradient-to-r from-amber-300 via-orange-400 to-orange-500 bg-clip-text text-[21px] font-black leading-none tracking-tight text-transparent">
                    Sammlung
                  </div>
                  <div className="mt-0.5 text-[8px] font-bold uppercase tracking-[0.32em] text-dim">Sets &amp; Karten</div>
                </div>
              </div>
            </div>
            <p className="mt-2 px-5 text-[11px] text-dim">{t('home.subtitle')}</p>
          </>
        ) : tab === 'dashboard' ? null : (
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-600 text-black shadow-lg shadow-orange-900/40">
              <Anchor size={21} />
            </span>
            <div>
              <div className="text-[9px] font-extrabold uppercase tracking-[0.25em] text-orange-300/80">One Piece Card Game</div>
              <h1 className="text-[21px] font-black leading-none tracking-tight">
                {tab === 'catalog' ? 'Katalog' : tab === 'decks' ? 'Decks' : tab === 'trade' ? 'Tauschbörse' : tab === 'wishlist' ? 'Wunschliste' : 'Meine Sammlung'}
              </h1>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[9px] font-bold uppercase tracking-wider text-foreground/45">Gesamtwert</div>
            <div className="text-[20px] font-black tabular-nums text-amber-300">{fmtOpEur(totalValue)}</div>
            <div className="text-[9px] text-foreground/45">{units} Karten · {owned.length} Einträge · {setCount} Sets</div>
            <button onClick={() => setReportOpen(true)} className="mt-1 inline-flex items-center gap-1 rounded-full border border-edge px-2 py-1 text-[9px] font-bold text-foreground/70">
              <FileText size={11} /> Report
            </button>
          </div>
        </div>

        )}

        {authError && (
          <div className="mt-4 rounded-2xl border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-[11px] text-amber-200">
            Bitte zuerst einloggen (unter Pokémon → Einstellungen), damit deine One-Piece-Sammlung gespeichert wird.
          </div>
        )}

        {mode !== 'trade' && (['collection', 'decks', 'trade', 'wishlist'] as Tab[]).includes(tab) && (
          <div className="mt-4 flex items-center gap-2">
            <button onClick={() => setTab(mode === 'home' ? 'dashboard' : mode === 'pokedex' ? 'catalog' : 'sets')} className="rounded-full border border-edge px-2.5 py-1 text-[10px] font-bold text-foreground/70">
              ← Zurück
            </button>
            <button onClick={() => setTab('collection')} className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${tab === 'collection' ? 'bg-amber-500 text-black' : 'bg-surface text-foreground/60'}`}>Liste</button>
            <button onClick={() => setTab('decks')} className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${tab === 'decks' ? 'bg-amber-500 text-black' : 'bg-surface text-foreground/60'}`}>Decks</button>
            <button onClick={() => setTab('trade')} className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${tab === 'trade' ? 'bg-amber-500 text-black' : 'bg-surface text-foreground/60'}`}>Tausch</button>
            <button onClick={() => setTab('wishlist')} className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${tab === 'wishlist' ? 'bg-amber-500 text-black' : 'bg-surface text-foreground/60'}`}>Wunsch</button>
          </div>
        )}

        {tab === 'catalog' && (
          <div className="mt-1 space-y-2">
            <SearchBar
              historyScope="op"
              placeholder="Karte suchen… (z. B. Luffy)"
              value={query}
              onChange={setQuery}
              searchOverride={searchOp}
              onAdd={(r, opts) => {
                addOpEntry(r.id, { quantity: opts?.quantity || 1, wishlist: !!opts?.wishlist })
                  .then(() => reloadCollection())
                  .then(() => setNotice(opts?.wishlist ? 'Auf die Wunschliste gesetzt' : 'Zur Sammlung hinzugefügt'))
                  .catch((e) => setNotice(e instanceof Error ? e.message : 'Aktion fehlgeschlagen'));
              }}
            />
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              <button
                onClick={() => setSetFilter('')}
                className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${!setFilter ? 'bg-orange-500 text-black' : 'bg-surface text-foreground/60'}`}
              >
                Alle Sets
              </button>
              {sets.map((s) => (
                <button
                  key={s.set_id}
                  onClick={() => setSetFilter(s.set_id)}
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${setFilter === s.set_id ? 'bg-orange-500 text-black' : 'bg-surface text-foreground/60'}`}
                >
                  {s.set_id} · {s.count}
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between gap-2 text-[10px] text-foreground/40">
              <span>{total} Karten gefunden</span>
              <div className="flex items-center gap-1.5">
                <button onClick={() => setHideNoPrice((v) => !v)} className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${hideNoPrice ? 'bg-primary text-background' : 'bg-surface text-foreground/60'}`}>
                  Ohne Preis ausblenden
                </button>
                {catalogLoading && <span>Lade …</span>}
              </div>
            </div>
          </div>
        )}

        {tab === 'sets' && (
          <div className="mt-1">
            <SearchBar
              historyScope="op"
              placeholder="Karte suchen… (z. B. Luffy)"
              value={query}
              onChange={setQuery}
              searchOverride={searchOp}
              onAdd={(r, opts) => {
                addOpEntry(r.id, { quantity: opts?.quantity || 1, wishlist: !!opts?.wishlist })
                  .then(() => reloadCollection())
                  .then(() => setNotice(opts?.wishlist ? 'Auf die Wunschliste gesetzt' : 'Zur Sammlung hinzugefügt'))
                  .catch((e) => setNotice(e instanceof Error ? e.message : 'Aktion fehlgeschlagen'));
              }}
            />
            <SetBrowser
              source={setSource}
              initialLangFilter="all"
              showLangFilters={false}
              detailMode="sheet"
              flatSets
              collectionInfo={collectionInfo}
              wishlistIds={opWishlistIds}
              onAdd={(r, opts) => {
                addOpEntry(r.id, { quantity: opts?.quantity || 1, wishlist: !!opts?.wishlist })
                  .then(() => reloadCollection())
                  .then(() => setNotice(opts?.wishlist ? 'Auf die Wunschliste gesetzt' : 'Zur Sammlung hinzugefügt'))
                  .catch((e) => setNotice(e instanceof Error ? e.message : 'Aktion fehlgeschlagen'));
              }}
              onToggleWishlist={(r) => {
                const e = owned.find((x) => x.id === r.id);
                if (e) add(e, true);
              }}
              onReload={reloadCollection}
            />
          </div>
        )}

        {tab === 'dashboard' && (
          <>
            <SearchBar
              historyScope="op"
              placeholder="Karte suchen… (z. B. Luffy)"
              value={query}
              onChange={setQuery}
              searchOverride={searchOp}
              onAdd={(r, opts) => {
                addOpEntry(r.id, { quantity: opts?.quantity || 1, wishlist: !!opts?.wishlist })
                  .then(() => reloadCollection())
                  .then(() => setNotice(opts?.wishlist ? 'Auf die Wunschliste gesetzt' : 'Zur Sammlung hinzugefügt'))
                  .catch((e) => setNotice(e instanceof Error ? e.message : 'Aktion fehlgeschlagen'));
              }}
            />
            <div className="mt-1 flex items-center justify-between gap-3 px-5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-[38px] w-[38px] items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-600 text-black shadow-lg shadow-orange-900/30">
                  <Anchor size={20} />
                </span>
                <div>
                  <div className="bg-gradient-to-r from-amber-300 via-orange-400 to-orange-500 bg-clip-text text-[21px] font-black leading-none tracking-tight text-transparent">
                    One Piece
                  </div>
                  <div className="mt-0.5 text-[8px] font-bold uppercase tracking-[0.32em] text-dim">Collector</div>
                </div>
              </div>
              <span className="text-[10px] text-dim">Stand: {new Date().toLocaleDateString('de-DE')}</span>
            </div>
          <div className="mt-1 space-y-3 px-4">
            {/* Gesamtwert-Karte wie Pokémon */}
            <div className="neon-frame relative mt-4">
              <div className="neon-inner relative overflow-hidden p-4">
                <div aria-hidden className="pointer-events-none absolute -right-20 -top-24 h-56 w-56 rounded-full bg-primary/25 blur-3xl" />
                <div aria-hidden className="pointer-events-none absolute -left-16 bottom-0 h-40 w-40 rounded-full bg-orange-500/15 blur-3xl" />
                <div className="relative flex items-center gap-3">
                  <div className="relative h-[84px] w-[64px] shrink-0">
                    {topFan.map((c, i) => (
                      <div key={c.entry_id} className={`absolute inset-0 overflow-hidden rounded-lg border border-white/25 bg-surface shadow-[0_10px_20px_-10px_rgba(0,0,0,0.95)] ${i === 0 ? '-rotate-[12deg] -translate-x-1.5 translate-y-1' : i === 1 ? 'rotate-[10deg] translate-x-1.5' : 'z-10'}`}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={c.image_url} alt="" loading="lazy" className="h-full w-full object-cover" />
                      </div>
                    ))}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start gap-1.5">
                      <span className="text-[9.5px] font-bold uppercase leading-tight tracking-[0.1em] text-dim">Gesamtwert deiner Sammlung</span>
                      <button
                        onClick={() => setHideTotal((v) => !v)}
                        aria-label={hideTotal ? 'Gesamtwert einblenden' : 'Gesamtwert ausblenden'}
                        className="ml-auto flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/5 text-dim transition-colors hover:text-foreground"
                      >
                        {hideTotal ? <EyeOff size={13} /> : <Eye size={13} />}
                      </button>
                    </div>
                    <div className="mt-1 text-[30px] font-extrabold leading-none tracking-tight tabular-nums">
                      {hideTotal ? '•••••• €' : fmtOpEur(totalValue)}
                    </div>
                    {hasHist && !hideTotal && (
                      <div className={`mt-1.5 inline-flex items-center gap-1 text-[11px] font-extrabold tabular-nums ${delta24 >= 0 ? 'text-gain' : 'text-loss'}`}>
                        {delta24 >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                        {delta24 >= 0 ? '+' : '−'}{Math.abs(deltaPct).toFixed(1).replace('.', ',')} %
                        <span className="font-semibold text-dim">(24 Std.)</span>
                      </div>
                    )}
                  </div>
                  {/* Fortschritts-Ring */}
                  <div className="relative flex h-[72px] w-[72px] shrink-0 flex-col items-center justify-center">
                    <svg viewBox="0 0 80 80" className="absolute inset-0 -rotate-90">
                      <circle cx="40" cy="40" r="34" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="7" />
                      <circle cx="40" cy="40" r="34" fill="none" stroke="url(#opRingGrad)" strokeWidth="7" strokeLinecap="round" pathLength={100} strokeDasharray={`${Math.max(2, completionPct)} ${100 - Math.max(2, completionPct)}`} />
                      <defs>
                        <linearGradient id="opRingGrad" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor="#fb923c" />
                          <stop offset="100%" stopColor="#f97316" />
                        </linearGradient>
                      </defs>
                    </svg>
                    <span className="relative mb-0.5 flex h-[15px] w-[15px] items-center justify-center rounded-full border-[1.5px] border-white/75">
                      <span className="absolute inset-x-0 top-1/2 h-[1.5px] -translate-y-1/2 bg-white/75" />
                      <span className="relative h-[5px] w-[5px] rounded-full border border-white/75 bg-background" />
                    </span>
                    <span className="num relative text-[12px] font-extrabold leading-none">{catalogTotal > 0 ? `${completionPct < 1 ? '<1' : Math.round(completionPct)} %` : '—'}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Zuletzt hinzugefügt – horizontal scrollbar wie Pokémon */}
            {owned.length > 0 && (
              <section className="glass p-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-[13px] font-bold tracking-tight">Zuletzt hinzugefügt</h2>
                  <button onClick={() => setTab('collection')} className="rounded-full bg-surface-light px-2.5 py-1 text-[11px] font-semibold text-dim transition hover:text-foreground">
                    Alle anzeigen
                  </button>
                </div>
                <div className="mt-3 flex snap-x snap-mandatory gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {[...owned].sort((x, y) => (y.entry_id || 0) - (x.entry_id || 0)).slice(0, 10).map((e) => (
                    <button key={e.entry_id} onClick={() => setTab('collection')} className="relative aspect-[63/88] w-[31%] shrink-0 snap-start overflow-hidden rounded-xl border border-edge bg-surface text-left shadow-[0_8px_18px_-12px_rgba(0,0,0,0.9)] transition hover:border-primary/50 active:scale-[0.98]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={e.image_url} alt={e.name} loading="lazy" className="h-full w-full object-cover" />
                      {e.grade && <span className="absolute right-1 top-1 rounded-md bg-black/80 px-1.5 py-0.5 text-[8px] font-extrabold text-white backdrop-blur-sm">{e.grade}</span>}
                      {(e.quantity || 1) > 1 && <span className="absolute left-1 top-1 rounded-md bg-background/85 px-1.5 py-0.5 text-[9px] font-bold text-foreground backdrop-blur-sm">{e.quantity}×</span>}
                      <span className="absolute bottom-1.5 left-1.5 inline-flex max-w-[calc(100%-12px)] items-center gap-1 rounded-full bg-black/75 px-2 py-1 shadow-[0_2px_8px_rgba(0,0,0,0.6)] backdrop-blur-sm">
                        <span className="truncate text-[11px] font-extrabold leading-none text-white">{fmtOpEur(((e.grade && (e.graded_price || 0)) ? (e.graded_price || 0) : (e.price_eur || 0)) * (e.quantity || 1))}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Statistiken wie Pokémon */}
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="glass flex flex-col items-center p-3.5">
                <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-dim">Sammlungsfortschritt</div>
                <div className="relative mt-2 flex h-[92px] w-[92px] items-center justify-center">
                  <svg viewBox="0 0 80 80" className="absolute inset-0 -rotate-90">
                    <circle cx="40" cy="40" r="34" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="7" />
                    <circle cx="40" cy="40" r="34" fill="none" stroke="url(#opRingGrad2)" strokeWidth="7" strokeLinecap="round" pathLength={100} strokeDasharray={`${Math.max(2, completionPct)} ${100 - Math.max(2, completionPct)}`} />
                    <defs>
                      <linearGradient id="opRingGrad2" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#fb923c" />
                        <stop offset="100%" stopColor="#f97316" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <span className="num text-[19px] font-extrabold leading-none">{catalogTotal > 0 ? `${completionPct < 1 ? '<1' : Math.round(completionPct)} %` : '—'}</span>
                </div>
                <div className="mt-2 text-[11px] font-bold tabular-nums text-foreground">{ownedUnique} / {catalogTotal} Karten</div>
                <div className="text-[10px] text-dim">in deinen Sets</div>
              </div>
              <div className="glass flex flex-col p-3.5">
                <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-dim">Wertentwicklung</div>
                <div className={`num mt-2 text-[22px] font-extrabold leading-none ${delta24 >= 0 ? 'text-gain' : 'text-loss'}`}>
                  {hasHist ? `${delta24 >= 0 ? '+' : '−'}${Math.abs(deltaPct).toFixed(1).replace('.', ',')} %` : '—'}
                </div>
                <div className="text-[10px] font-semibold text-dim">{hasHist ? '(24 Std.)' : 'keine Historie'}</div>
                <div className="mt-auto pt-2 text-[10px] text-dim">{units} Karten · {owned.length} Einträge · {setCount} Sets</div>
              </div>
            </div>

            {/* Wertverteilung → eigene Seite */}
            <section className="glass overflow-hidden border border-white/25">
              <button onClick={() => setDistOpen(true)} className="flex w-full items-center justify-between gap-3 p-4 text-left transition active:scale-[0.99]">
                <div className="min-w-0">
                  <h2 className="text-[15px] font-bold tracking-tight">Wertverteilung</h2>
                  <p className="mt-0.5 truncate text-[11px] text-dim">Nach Sprache, Graded/Roh &amp; Top-Sets · {hideTotal ? '••• €' : fmtOpEur(totalValue)}</p>
                </div>
                <ChevronRight size={18} className="shrink-0 text-dim" />
              </button>
            </section>

            {/* Tauschbörse */}
            <section>
              <button onClick={() => setTab('trade')} className="glass relative flex w-full items-center gap-3.5 overflow-hidden border border-white/25 p-4 text-left transition active:scale-[0.99]">
                <div aria-hidden className="pointer-events-none absolute -right-10 -top-14 h-36 w-36 rounded-full bg-primary/20 blur-3xl" />
                <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-primary/40 bg-gradient-to-br from-primary/30 to-primary/10 text-primary shadow-[0_0_20px_-6px_var(--primary)]">
                  <Heart size={21} />
                </span>
                <span className="relative min-w-0 flex-1">
                  <span className="flex items-center gap-2 text-[15px] font-extrabold">Tauschbörse</span>
                  <span className="mt-0.5 block text-[11px] leading-snug text-dim">{offers.length > 0 ? `${offers.length} ${offers.length === 1 ? 'Angebot' : 'Angebote'} · Karten tauschen & chatten` : 'Karten tauschen, Angebote stellen & mit anderen chatten'}</span>
                </span>
                <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/5 text-primary"><ChevronRight size={16} /></span>
              </button>
            </section>

            {/* Pre-Grading (Beta) mit PSA-Logo */}
            <section>
              <button onClick={() => setPreGradeOpen(true)} className="flex w-full items-center gap-3 rounded-2xl border border-white/30 bg-gradient-to-r from-primary/15 via-surface/60 to-surface/30 p-4 text-left shadow-[0_18px_40px_-30px_rgba(0,0,0,0.95)] transition active:scale-[0.99]">
                <span className="relative flex h-14 w-10 shrink-0 flex-col items-center justify-center rounded-md border border-white/30 bg-gradient-to-b from-slate-200/90 via-slate-400/70 to-slate-200/90 p-1 shadow-[0_8px_18px_-8px_rgba(0,0,0,0.8)]">
                  <span className="flex h-7 w-full items-center justify-center rounded-[3px] bg-[#0a1220] text-[8px] font-extrabold tracking-wider text-primary">PSA</span>
                  <span className="mt-0.5 text-[6px] font-bold leading-none text-slate-800">PRE-GRADING</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 text-sm font-bold">Pre-Grading <span className="rounded-full bg-primary/20 px-1.5 py-0.5 text-[9px] font-bold uppercase text-primary">Beta</span></span>
                  <span className="mt-0.5 block text-[11px] text-dim">Kartenfoto hochladen · Zustand, Zentrierung &amp; Note schätzen lassen</span>
                </span>
                <ChevronRight size={18} className="shrink-0 text-dim" />
              </button>
            </section>

            {/* Deckbau */}
            <section>
              <button onClick={() => setTab('decks')} className="glass flex w-full items-center gap-3.5 border border-white/25 p-4 text-left transition active:scale-[0.99]">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-primary/40 bg-gradient-to-br from-primary/25 to-primary/10 text-primary"><Layers size={21} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-extrabold">Deckbau</span>
                  <span className="mt-0.5 block text-[11px] leading-snug text-dim">Decks aus deiner Sammlung bauen · Kopienlimit &amp; fehlende Kopien</span>
                </span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/5 text-primary"><ChevronRight size={16} /></span>
              </button>
            </section>

            {/* Preisverlauf / Wertverlauf */}
            <div className="glass p-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[15px] font-bold tracking-tight">Wertverlauf</h2>
                <button onClick={() => setDistOpen(true)} className="rounded-full bg-surface-light px-2.5 py-1 text-[11px] font-semibold text-primary">
                  Wertverteilung <ChevronRight size={11} className="inline" />
                </button>
              </div>
              {hist.points.length >= 2 ? (
                <div className="mt-2">
                  <PortfolioChart points={hist.points} dates={hist.dates} hidden={hideTotal} />
                </div>
              ) : (
                <div className="mt-2 text-[11px] text-dim">Der Wertverlauf startet mit der täglichen One-Piece-Preissicherung. Sobald mindestens zwei Tage erfasst sind, erscheint hier das Diagramm.</div>
              )}
            </div>
          </div>
            {wishlist.length > 0 && (
              <section className="glass p-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-[15px] font-bold tracking-tight">Wunschliste</h2>
                  <button onClick={() => setTab('wishlist')} className="text-[11px] font-bold text-primary">
                    {wishlist.length} Karten ›
                  </button>
                </div>
                <div className="mt-2.5 grid grid-cols-3 gap-2.5">
                  {wishlist.slice(0, 3).map((e) => (
                    <button key={e.entry_id} onClick={() => setTab('wishlist')} className="relative aspect-[63/88] overflow-hidden rounded-2xl border border-primary/25 bg-surface text-left">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={e.image_url} alt={e.name} loading="lazy" className="h-full w-full object-cover" />
                      <span className="absolute bottom-1.5 left-1.5 rounded-full bg-black/75 px-2 py-0.5 text-[10px] font-extrabold text-white">{fmtOpEur((e.price_eur || 0) * (e.quantity || 1))}</span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {movers && (movers.gainers.length > 0 || movers.losers.length > 0) && (
              <section className="glass p-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-[15px] font-bold tracking-tight">Top-Performances (30 Tage)</h2>
                  <span className="text-[10px] text-dim">deine Karten</span>
                </div>
                <div className="mt-2.5 grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                  {[...movers.gainers.slice(0, 2), ...movers.losers.slice(0, 1)].map((x) => (
                    <div key={x.card_id} className="rounded-xl border border-edge bg-surface/70 px-2.5 py-2">
                      <div className="truncate text-[11px] font-bold">{x.name}</div>
                      <div className={`mt-1 text-[11px] font-extrabold tabular-nums ${x.pct >= 0 ? 'text-gain' : 'text-loss'}`}>
                        {x.pct >= 0 ? '+' : '−'}{Math.abs(x.pct).toFixed(1).replace('.', ',')} %
                      </div>
                      <div className="text-[9px] text-dim">{fmtOpEur(x.to)}</div>
                    </div>
                  ))}
                </div>
              </section>
            )}

          </>
        )}

        {tab === 'decks' && (
          <div className="mt-4 space-y-3">
            {deck ? (
              <>
                <div className="space-y-3">
                  <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-primary/20 via-surface to-surface p-4 shadow-[0_20px_45px_-30px_rgba(0,0,0,0.95)]">
                    {deck.cards?.[0]?.image_url && (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={deck.cards[0].image_url} alt="" className="pointer-events-none absolute -right-6 -top-8 h-44 w-32 rotate-6 rounded-2xl object-cover opacity-20 blur-[1px]" />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-surface via-surface/85 to-surface/20" />
                      </>
                    )}
                    <div className="relative">
                      <div className="flex items-start justify-between gap-2">
                        <button onClick={() => { setDeck(null); loadDecks(); }} className="rounded-full border border-white/15 bg-background/50 px-2.5 py-1 text-[10px] font-bold text-foreground/80 backdrop-blur">← Decks</button>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => {
                              const payload = { name: deck.name, cards: deck.cards.map((c) => ({ card_id: c.id, quantity: c.quantity })) };
                              const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
                              const url = URL.createObjectURL(blob);
                              const a = document.createElement('a'); a.href = url; a.download = `${deck.name || 'deck'}.json`; a.click(); URL.revokeObjectURL(url);
                            }}
                            className="rounded-full border border-white/15 bg-background/50 px-2.5 py-1 text-[9px] font-bold text-foreground/75 backdrop-blur"
                          >
                            Export
                          </button>
                          <button
                            onClick={() => shareDeck(deck.id).then((r) => { const url = `${window.location.origin}/deck/${r.token}?tcg={tcg}`; navigator.clipboard?.writeText(url).then(() => setNotice('Deck-Link kopiert')).catch(() => setNotice('Deck-Link: ' + url)); }).catch(() => setNotice('Teilen fehlgeschlagen'))}
                            className="rounded-full bg-primary px-2.5 py-1 text-[9px] font-extrabold text-background shadow"
                          >
                            Teilen
                          </button>
                        </div>
                      </div>
                      <div className="mt-3 flex items-end justify-between gap-3">
                        <div className="min-w-0">
                          <div className="truncate text-[20px] font-black leading-tight tracking-tight">{deck.name}</div>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-foreground/60">
                            <span className="rounded-full bg-primary/15 px-2 py-0.5 font-bold text-primary">{deck.total_cards} Karten</span>
                            <span className="rounded-full bg-white/5 px-2 py-0.5 font-bold text-foreground/75">{fmtOpEur(deck.total_value)}</span>
                          </div>
                        </div>
                        <div className="relative flex h-14 w-14 shrink-0 items-center justify-center">
                          <svg viewBox="0 0 36 36" className="h-14 w-14 -rotate-90">
                            <circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="3" />
                            <circle cx="18" cy="18" r="15" fill="none" stroke="var(--primary)" strokeWidth="3" strokeLinecap="round"
                              strokeDasharray={`${Math.min(100, (deck.total_cards / 51) * 100) * 0.9425} 94.25`} />
                          </svg>
                          <span className="absolute text-[11px] font-extrabold tabular-nums">{Math.min(100, Math.round((deck.total_cards / 51) * 100))}%</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                {deck.leaders === 0 && <div className="rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-[10px] text-amber-200">Kein Leader im Deck – One-Piece-Decks brauchen 1 Leader + 50 Karten.</div>}
                {deck.leaders > 1 && <div className="rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-[10px] text-amber-200">Mehr als 1 Leader im Deck.</div>}
                {deck.total_cards !== 51 && <div className="rounded-xl border border-edge bg-surface px-3 py-2 text-[10px] text-foreground/55">Soll: 1 Leader + 50 Karten (aktuell {deck.total_cards}).</div>}
                <SearchBar
              historyScope="op"
              placeholder="Karte suchen… (z. B. Luffy)"
                  value={query}
                  onChange={setQuery}
                  searchOverride={searchOp}
                  onAdd={(r) => {
                    addOpDeckCard(deck.id, r.id, 1).then(() => loadDeck(deck.id)).then(() => setNotice('Karte ins Deck gelegt')).catch((e) => setNotice(e instanceof Error ? e.message : 'Fehler'));
                  }}
                />
                <div className="space-y-1.5">
                  {(() => {
                  const have = new Map<string, number>();
                  for (const e of owned) have.set(e.id, (have.get(e.id) || 0) + (e.quantity || 1));
                  const missing = deck.cards
                    .map((c) => ({ c, need: c.quantity || 1, have: have.get(c.id) || 0 }))
                    .map((x) => ({ ...x, miss: Math.max(0, x.need - x.have) }))
                    .filter((x) => x.miss > 0);
                  const cost = missing.reduce((n, x) => n + x.miss * (x.c.price_eur || 0), 0);
                  if (deck.cards.length === 0) return null;
                  return (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-edge bg-surface px-3 py-2 text-[10px]">
                      <div className="text-foreground/60">
                        {missing.length === 0 ? 'Alle Deckkarten in deiner Sammlung ✓' : `${missing.reduce((n, x) => n + x.miss, 0)} Kopien fehlen · ca. ${fmtOpEur(cost)}`}
                      </div>
                      {missing.length > 0 && (
                        <button
                          onClick={async () => {
                            for (const x of missing) {
                              try { await addOpEntry(x.c.id, { wishlist: true, quantity: x.miss }); } catch {}
                            }
                            await reloadCollection();
                            setNotice(`${missing.length} fehlende Karten auf die Wunschliste gelegt`);
                          }}
                          className="rounded-full bg-primary/15 px-2.5 py-1 text-[9px] font-bold text-primary"
                        >
                          Fehlende auf Wunschliste
                        </button>
                      )}
                    </div>
                  );
                })()}
                {deck.cards.map((c) => (
                    <div key={c.entry_id} className="flex items-center gap-2.5 rounded-2xl border border-white/10 bg-gradient-to-r from-surface/90 to-surface/60 p-2 shadow-[0_10px_24px_-20px_rgba(0,0,0,0.9)] transition hover:border-primary/30">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={c.image_url} alt={c.name} className="h-12 w-8 rounded object-cover" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[11px] font-bold">{c.name}</div>
                        <div className="truncate text-[9px] text-foreground/45">{c.card_type} · {c.card_set_id} · {fmtOpEur(c.price_eur)}</div>
                      </div>
                      <div className="flex shrink-0 items-center gap-0.5 rounded-lg bg-background p-0.5">
                        <button onClick={() => updateOpDeckCard(deck.id, c.entry_id, Math.max(1, c.quantity - 1)).then(() => loadDeck(deck.id))} className="p-1 text-foreground/60"><Minus size={11} /></button>
                        <span className="min-w-[14px] text-center text-[10px] font-extrabold">{c.quantity}</span>
                        <button onClick={() => updateOpDeckCard(deck.id, c.entry_id, Math.min(4, c.quantity + 1)).then(() => loadDeck(deck.id))} className="p-1 text-foreground/60"><Plus size={11} /></button>
                      </div>
                      <button onClick={() => deleteOpDeckCard(deck.id, c.entry_id).then(() => loadDeck(deck.id))} className="rounded-lg bg-background p-1.5 text-foreground/45"><Trash2 size={12} /></button>
                    </div>
                  ))}
                  {deck.cards.length === 0 && <div className="rounded-xl border border-dashed border-edge px-3 py-8 text-center text-[11px] text-foreground/45">Noch keine Karten – oben suchen und hinzufügen.</div>}
                </div>
              </>
            ) : (
              <>
                <div className="flex gap-2">
                  <input value={newDeckName} onChange={(e) => setNewDeckName(e.target.value)} placeholder="Neues Deck (z. B. Luffy Aggro)" className="min-w-0 flex-1 rounded-xl border border-edge bg-surface px-3 py-2 text-[11px] outline-none" />
                  <button
                    onClick={() => createOpDeck(newDeckName || 'Neues Deck').then((r) => { setNewDeckName(''); loadDecks(); loadDeck(r.id); }).catch((e) => setNotice(e instanceof Error ? e.message : 'Fehler'))}
                    className="shrink-0 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 px-3 py-2 text-[11px] font-black text-black"
                  >
                    Erstellen
                  </button>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-edge bg-surface px-2.5 py-1 text-[10px] font-bold text-foreground/70">
                  Deck-Import (JSON)
                  <input
                    type="file"
                    accept="application/json,.json"
                    className="hidden"
                    onChange={(ev) => {
                      const f = ev.target.files?.[0];
                      ev.target.value = '';
                      if (!f) return;
                      f.text().then((txt) => JSON.parse(txt)).then((payload) => importDeckJson(payload))
                        .then((r) => { setNotice(`Deck importiert (${r.added} Karten)`); loadDecks(); loadDeck(r.id); })
                        .catch(() => setNotice('Deck-Import fehlgeschlagen'));
                    }}
                  />
                </label>
                <button onClick={() => setDeckImportOpen((v) => !v)} className="rounded-full border border-edge bg-surface px-2.5 py-1 text-[10px] font-bold text-foreground/70">
                  Link/Text-Import
                </button>
                {deckImportOpen && (
                  <div className="mt-2 w-full space-y-1.5 rounded-2xl border border-edge bg-surface p-2.5">
                    <input value={deckImportName} onChange={(e) => setDeckImportName(e.target.value)} placeholder="Deckname (optional)" className="w-full rounded-lg border border-edge bg-background px-2.5 py-1.5 text-[11px] outline-none" />
                    <textarea value={deckImportText} onChange={(e) => setDeckImportText(e.target.value)} rows={4} placeholder="Deckliste: 2 Kouzuki Oden" className="w-full rounded-lg border border-edge bg-background px-2.5 py-1.5 text-[11px] outline-none" />
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => {
                          const val = deckImportText.trim();
                          const isUrl = /^https?:\/\//i.test(val);
                          importDeckText({ url: isUrl ? val : undefined, text: isUrl ? undefined : val, name: deckImportName || undefined })
                            .then((r) => {
                              if (!r.ok) { setNotice(r.error || 'Import fehlgeschlagen'); return; }
                              setNotice(`Deck importiert (${r.added} Karten${r.missing && r.missing.length ? `, ${r.missing.length} nicht gefunden` : ''})`);
                              setDeckImportOpen(false); setDeckImportText(''); setDeckImportName('');
                              loadDecks(); if (r.id) loadDeck(r.id);
                            })
                            .catch(() => setNotice('Deck-Import fehlgeschlagen'));
                        }}
                        className="rounded-full bg-primary px-2.5 py-1 text-[10px] font-extrabold text-background"
                      >
                        Importieren
                      </button>
                      <button onClick={() => setDeckImportOpen(false)} className="rounded-full border border-edge px-2.5 py-1 text-[10px] font-bold text-foreground/60">
                        Abbrechen
                      </button>
                    </div>
                  </div>
                )}
                {decks.map((d) => (
                  <div key={d.id} className="group relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-primary/10 via-surface to-surface p-3 shadow-[0_14px_30px_-22px_rgba(0,0,0,0.9)] transition hover:border-primary/40">
                    <div aria-hidden className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-primary/20 blur-3xl" />
                    <div className="relative flex items-center gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary/35 bg-primary/15 text-primary">
                        <Layers size={19} />
                      </span>
                      <button onClick={() => loadDeck(d.id)} className="min-w-0 flex-1 text-left">
                        <div className="truncate text-[13px] font-extrabold">{d.name}</div>
                        <div className="mt-0.5 flex items-center gap-2 text-[10px] text-foreground/55">
                          <span className="font-bold text-foreground/75">{d.total_cards} Karten</span>
                          <span className="text-foreground/30">·</span>
                          <span>Soll {51}</span>
                        </div>
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-background/70">
                          <div className="h-full rounded-full bg-gradient-to-r from-primary/70 to-primary transition-all" style={{ width: `${Math.min(100, (d.total_cards / 51) * 100)}%` }} />
                        </div>
                      </button>
                      <button onClick={() => loadDeck(d.id)} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary transition group-hover:bg-primary group-hover:text-background"><ChevronRight size={16} /></button>
                      <button onClick={() => deleteOpDeck(d.id).then(loadDecks)} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-background/60 text-foreground/40 transition hover:text-rose-400"><Trash2 size={13} /></button>
                    </div>
                  </div>
                ))}
                {decks.length === 0 && <div className="rounded-xl border border-dashed border-edge px-3 py-8 text-center text-[11px] text-foreground/45">Noch keine Decks angelegt.</div>}
              </>
            )}
          </div>
        )}

        {tab === 'trade' && (
          <div className="mt-4 space-y-3">
            <div className="rounded-2xl border border-edge bg-surface p-3">
              <div className="text-[11px] font-extrabold">Angebot / Gesucht erstellen</div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <button onClick={() => setTradeKind('offer')} className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${tradeKind === 'offer' ? 'bg-amber-500 text-black' : 'bg-background text-foreground/60'}`}>Bietet an</button>
                <button onClick={() => setTradeKind('wanted')} className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${tradeKind === 'wanted' ? 'bg-amber-500 text-black' : 'bg-background text-foreground/60'}`}>Gesucht</button>
              </div>
              <div className="mt-2 flex gap-2">
                <select value={tradeCardId} onChange={(e) => setTradeCardId(e.target.value)} className="min-w-0 flex-1 rounded-xl border border-edge bg-background px-2 py-2 text-[11px] outline-none">
                  <option value="">Karte wählen …</option>
                  {owned.map((e) => <option key={e.entry_id} value={e.id}>{e.name} · {e.card_set_id}</option>)}
                </select>
                <button
                  onClick={() => {
                    if (!tradeCardId) return;
                    createOpTradeOffer({ card_id: tradeCardId, kind: tradeKind })
                      .then(() => { setTradeCardId(''); loadOffers(); setNotice('Angebot veröffentlicht'); })
                      .catch((e) => setNotice(e instanceof Error ? e.message : 'Fehler'));
                  }}
                  className="shrink-0 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 px-3 py-2 text-[11px] font-black text-black"
                >
                  Posten
                </button>
              </div>
              <div className="mt-1 text-[9px] text-foreground/40">Tipp: Karten zuerst in der Sammlung anlegen oder aus dem Katalog hinzufügen.</div>
            </div>
            <div className="flex gap-1.5">
              <button onClick={() => setTradeFilter('all')} className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${tradeFilter === 'all' ? 'bg-amber-500 text-black' : 'bg-surface text-foreground/60'}`}>Alle ({offers.length})</button>
              <button onClick={() => setTradeFilter('mine')} className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${tradeFilter === 'mine' ? 'bg-amber-500 text-black' : 'bg-surface text-foreground/60'}`}>Meine ({offers.filter((o) => o.is_mine).length})</button>
              <button onClick={() => setTradeFilter('chats')} className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${tradeFilter === 'chats' ? 'bg-amber-500 text-black' : 'bg-surface text-foreground/60'}`}>Chats ({threads.length})</button>
              <button onClick={loadOffers} className="ml-auto rounded-full border border-edge px-2.5 py-1 text-[10px] font-bold text-foreground/60">Aktualisieren</button>
            </div>
            <div className="space-y-1.5">
              {tradeFilter !== 'chats' && offers.filter((o) => tradeFilter === 'all' || o.is_mine).map((o) => (
                <div key={o.id} className="flex items-center gap-2.5 rounded-2xl border border-edge bg-surface p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={o.image_url} alt={o.name} className="h-[54px] w-[39px] shrink-0 rounded object-cover" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className={`rounded-full px-1.5 py-0.5 text-[8px] font-extrabold ${o.kind === 'wanted' ? 'bg-amber-400/20 text-amber-300' : 'bg-primary/15 text-primary'}`}>{o.kind === 'wanted' ? 'Gesucht' : 'Bietet an'}</span>
                      <span className="truncate text-[11px] font-extrabold">{o.name}</span>
                    </div>
                    <div className="truncate text-[9px] text-foreground/45">{o.card_set_id} · {o.condition} · {o.quantity}× · von {o.username}</div>
                    {o.note && <div className="truncate text-[10px] text-foreground/65">{o.note}</div>}
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <div className="text-[10px] font-extrabold tabular-nums text-amber-300">{fmtOpEur(o.price_eur)}</div>
                    {o.is_mine ? (
                      <button onClick={() => deleteOpTradeOffer(o.id).then(loadOffers)} className="rounded-lg bg-background p-1.5 text-foreground/45"><Trash2 size={12} /></button>
                    ) : (
                      <>
                        <button
                          onClick={() => toggleOpTradeInterest(o.id).then(loadOffers)}
                          className={`rounded-lg px-2 py-1 text-[9px] font-bold ${o.interested_by_me ? 'bg-emerald-500/20 text-emerald-300' : 'bg-background text-foreground/60'}`}
                        >
                          {o.interested_by_me ? 'Interessiert ✓' : 'Interesse'} {o.interest_count > 0 ? `(${o.interest_count})` : ''}
                        </button>
                        <button
                          onClick={() => startOpTradeThread(o.id).then(async (r) => {
                            if (!r.ok) throw new Error(r.error || 'Chat fehlgeschlagen');
                            const ts = await listOpTradeThreads(); setThreads(ts);
                            const t = ts.find((x) => x.id === r.thread_id);
                            if (t) openChat(t);
                          }).catch((e) => setNotice(e instanceof Error ? e.message : 'Chat fehlgeschlagen'))}
                          className="rounded-lg bg-background px-2 py-1 text-[9px] font-bold text-primary"
                        >
                          Chat
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
              {tradeFilter !== 'chats' && offers.filter((o) => tradeFilter === 'all' || o.is_mine).length === 0 && (
                <div className="rounded-xl border border-dashed border-edge px-3 py-8 text-center text-[11px] text-foreground/45">Noch keine Angebote vorhanden.</div>
              )}
              {tradeFilter === 'chats' && threads.map((t) => (
                <button key={t.id} onClick={() => openChat(t)} className="flex w-full items-center gap-2.5 rounded-2xl border border-edge bg-surface p-2 text-left">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={t.image_url} alt={t.name} className="h-[48px] w-[34px] shrink-0 rounded object-cover" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[11px] font-extrabold">{t.name}</div>
                    <div className="truncate text-[9px] text-foreground/45">{t.is_owner ? `mit ${t.interest_user || 'Trainer'}` : `Angebot von ${t.offer_user || 'Trainer'}`} · {t.kind === 'wanted' ? 'Gesucht' : 'Bietet an'}</div>
                    <div className="truncate text-[10px] text-foreground/65">{t.last_message || 'Noch keine Nachricht'}</div>
                    <div className="mt-0.5 flex gap-1 text-[8px]">
                      {t.shipping_status === 'shipped' && <span className="rounded-full bg-sky-500/20 px-1.5 py-0.5 text-sky-300">Versandt</span>}
                      {t.done ? <span className="rounded-full bg-emerald-500/20 px-1.5 py-0.5 text-emerald-300">Abgeschlossen</span> : null}
                    </div>
                  </div>
                  <span className="shrink-0 text-[9px] text-foreground/40">{(t.last_at || '').slice(5, 16).replace('T', ' ')}</span>
                </button>
              ))}
              {tradeFilter === 'chats' && threads.length === 0 && (
                <div className="rounded-xl border border-dashed border-edge px-3 py-8 text-center text-[11px] text-foreground/45">Noch keine Chats.</div>
              )}
            </div>
          </div>
        )}

        {tab === 'collection' && (
          <div className="mt-4">
            <div className="mb-2 flex flex-wrap gap-1.5 px-1">
              <button
                onClick={() => {
                  const csv = collectionToCsv(collection);
                  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url; a.download = 'op-sammlung.csv'; a.click();
                  URL.revokeObjectURL(url);
                }}
                className="rounded-full border border-edge bg-surface px-2.5 py-1 text-[10px] font-bold text-foreground/70"
              >
                CSV Export
              </button>
              <label className="cursor-pointer rounded-full border border-edge bg-surface px-2.5 py-1 text-[10px] font-bold text-foreground/70">
                CSV Import
                <input
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={(ev) => {
                    const f = ev.target.files?.[0];
                    ev.target.value = '';
                    if (!f) return;
                    f.text().then((txt) => importCollectionCsv(txt))
                      .then((n) => { setNotice(`${n} Einträge importiert`); reloadCollection(); })
                      .catch(() => setNotice('CSV-Import fehlgeschlagen'));
                  }}
                />
              </label>
            </div>
            <CollectionList
              cards={ownedCards}
              sortMode={sortMode}
              onSort={setSortMode}
              withDelete
              onDelete={(id) => {
                const e = owned.find((x) => x.entry_id === id);
                if (e) remove(e);
              }}
              onQuantityChange={async (id, qty) => {
                setCollection((prev) => prev.map((e) => (e.entry_id === id ? { ...e, quantity: qty } : e)));
                try {
                  await updateOpEntry(id, { quantity: qty });
                } catch {
                  reloadCollection();
                }
              }}
              onLanguageChange={async (id, language) => {
                setCollection((prev) => prev.map((e) => (e.entry_id === id ? { ...e, language } : e)));
                try { await updateOpEntry(id, { language }); } catch { reloadCollection(); }
              }}
              onConditionChange={async (id, condition) => {
                setCollection((prev) => prev.map((e) => (e.entry_id === id ? { ...e, condition } : e)));
                try { await updateOpEntry(id, { condition }); } catch { reloadCollection(); }
              }}
              onPurchasePriceChange={async (id, purchase_price) => {
                setCollection((prev) => prev.map((e) => (e.entry_id === id ? { ...e, purchase_price } : e)));
                try { await updateOpEntry(id, { purchase_price }); } catch { reloadCollection(); }
              }}
              onTargetPriceChange={async (id, target_price) => {
                setCollection((prev) => prev.map((e) => (e.entry_id === id ? { ...e, target_price } : e)));
                try { await updateOpEntry(id, { target_price }); } catch { reloadCollection(); }
              }}
              onReload={reloadCollection}
              wishlistIds={opWishlistIds}
              onToggleWishlist={(c) => {
                const e = owned.find((x) => x.entry_id === c.id);
                if (e) add(e, true);
              }}
              timeRange={timeRange}
            />
          </div>
        )}

        {tab === 'wishlist' && (
          <div className="mt-4 space-y-1.5">
            {wishlist.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-foreground/55">
                <span>{wishlist.length} Karten</span>
                {wishlistWithTarget > 0 && <span>· {wishlistWithTarget} mit Zielpreis</span>}
                {wishlistReached > 0 && <span className="rounded-full bg-emerald-500/20 px-1.5 py-0.5 font-bold text-emerald-300">{wishlistReached} Ziel erreicht</span>}
                <span>· Gesamtkosten {fmtOpEur(wishlistCost)}</span>
                {wishlistSaving > 0 && <span className="text-emerald-300">· Sparpotenzial {fmtOpEur(wishlistSaving)}</span>}
                <span>· nach größtem Abstand sortiert</span>
              </div>
            )}
            {list.length === 0 && !authError && (
              <div className="rounded-2xl border border-dashed border-white/15 px-4 py-10 text-center text-[12px] text-foreground/45">
                Wunschliste ist leer.
              </div>
            )}
            {list.map((e) => (
              <div key={e.entry_id} className="flex items-center gap-2.5 rounded-2xl border border-edge bg-surface p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={e.image_url} alt={e.name} className="h-[58px] w-[42px] shrink-0 rounded-md object-cover" loading="lazy" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[12px] font-extrabold">{e.name}</div>
                  <div className="truncate text-[10px] text-foreground/45">{e.set_id} · {e.card_set_id} · {e.rarity || '—'} · {e.card_type}</div>
                  <div className="mt-0.5 text-[11px] font-bold tabular-nums text-amber-300">{fmtOpEur((e.price_eur || 0) * (e.quantity || 1))}</div>
                </div>
                {tab === 'wishlist' ? (
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <div className="flex items-center gap-1">
                      <span className="text-[9px] text-foreground/45">Ziel €</span>
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        defaultValue={e.target_price || ''}
                        placeholder="—"
                        onBlur={(ev) => {
                          const val = Math.max(0, Number(ev.target.value) || 0);
                          if (val === (e.target_price || 0)) return;
                          updateOpEntry(e.entry_id, { target_price: val }).then(reloadCollection).catch(() => {});
                        }}
                        className="w-16 rounded-lg border border-edge bg-background px-1.5 py-1 text-right text-[10px] outline-none"
                      />
                    </div>
                    {(e.target_price || 0) > 0 && (e.price_eur || 0) <= (e.target_price || 0) && (
                      <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[9px] font-bold text-emerald-300">Ziel erreicht</span>
                    )}
                    {(e.target_price || 0) > 0 && (e.price_eur || 0) > (e.target_price || 0) && (
                      <span className="text-[9px] font-bold text-foreground/50">noch {Math.round((((e.price_eur || 0) - (e.target_price || 0)) / (e.target_price || 0)) * 100)} % bis Ziel</span>
                    )}
                  </div>
                ) : null}
                {tab === 'wishlist' ? (
                  <div className="flex shrink-0 items-center gap-1">
                    <button onClick={() => moveToCollection(e)} className="rounded-lg bg-amber-500/20 px-2 py-1.5 text-[10px] font-bold text-amber-200">
                      Zur Sammlung
                    </button>
                    <button onClick={() => remove(e)} className="rounded-lg bg-white/5 p-1.5 text-foreground/50" aria-label="Entfernen">
                      <Trash2 size={14} />
                    </button>
                  </div>
                ) : (
                  <div className="flex shrink-0 items-center gap-1">
                    <div className="flex items-center gap-0.5 rounded-lg bg-surface p-0.5">
                      <button onClick={() => changeQty(e, -1)} className="p-1 text-foreground/60" aria-label="Weniger"><Minus size={12} /></button>
                      <span className="min-w-[16px] text-center text-[11px] font-extrabold tabular-nums">{e.quantity || 1}</span>
                      <button onClick={() => changeQty(e, 1)} className="p-1 text-foreground/60" aria-label="Mehr"><Plus size={12} /></button>
                    </div>
                    <button onClick={() => add(e, true)} className="rounded-lg bg-white/5 p-1.5 text-foreground/45" aria-label="Wunschliste">
                      <Heart size={14} />
                    </button>
                    <button
                      onClick={async () => {
                        const qs = window.prompt('Menge verkaufen', String(e.quantity || 1));
                        if (qs === null) return;
                        const ps = window.prompt('Verkaufspreis pro Karte in €', '');
                        if (ps === null) return;
                        const fs = window.prompt('Gebühren in €', '0');
                        if (fs === null) return;
                        const pf = window.prompt('Plattform (z. B. eBay, Cardmarket, privat)', '');
                        if (pf === null) return;
                        try {
                          await addOpSale({ collection_id: e.entry_id, quantity: Math.max(1, Number(qs) || 1), sale_price: Math.max(0, Number(ps.replace(',', '.')) || 0), fees: Math.max(0, Number(fs.replace(',', '.')) || 0), platform: pf });
                          await reloadCollection();
                          setNotice('Verkauf erfasst');
                        } catch { setNotice('Verkauf fehlgeschlagen'); }
                      }}
                      className="rounded-lg bg-white/5 p-1.5 text-[10px] font-bold text-foreground/50"
                      aria-label="Verkauf erfassen"
                    >
                      €
                    </button>
                    <button onClick={() => remove(e)} className="rounded-lg bg-white/5 p-1.5 text-foreground/45" aria-label="Löschen">
                      <Trash2 size={14} />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === 'catalog' && (
          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {(hideNoPrice ? cards.filter((c) => (c.price_eur || 0) > 0) : cards).map((c) => (
              <button key={c.id} onClick={() => setDetail(c)} className="overflow-hidden rounded-2xl border border-edge bg-surface text-left">
                <div className="aspect-[5/7] bg-black/30">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={c.image_url} alt={c.name} className="h-full w-full object-cover" loading="lazy" />
                </div>
                <div className="p-2">
                  <div className="truncate text-[11px] font-extrabold">{c.name}</div>
                  <div className="truncate text-[9px] text-foreground/45">{c.set_id} · {c.card_set_id} · {c.rarity}</div>
                  <div className="mt-1 flex items-center justify-between">
                    <span className="text-[11px] font-black tabular-nums text-amber-300">{c.price_eur > 0 ? fmtOpEur(c.price_eur) : 'kein Preis'}</span>
                    <span className="text-[9px] text-foreground/35">{c.card_type}</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}

        {notice && (
          <div className="fixed bottom-24 left-1/2 z-[90] -translate-x-1/2 rounded-full border border-orange-400/30 bg-[#160c08]/95 px-4 py-2 text-[11px] font-bold text-orange-100 shadow-xl">
            {notice}
          </div>
        )}
      </div>

      {chat && (
        <div className="fixed inset-0 z-[85] flex items-end justify-center bg-black/70 p-3 backdrop-blur-sm sm:items-center" onClick={() => setChat(null)}>
          <div className="flex max-h-[85vh] w-full max-w-md flex-col rounded-3xl border border-edge bg-background p-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="truncate text-[12px] font-extrabold">{chat.name}</div>
                <div className="text-[9px] text-foreground/45">{chat.kind === 'wanted' ? 'Gesucht' : 'Bietet an'} · {chat.is_owner ? `mit ${chat.interest_user || 'Trainer'}` : `von ${chat.offer_user || 'Trainer'}`}</div>
              </div>
              <button onClick={() => setChat(null)} className="rounded-full bg-surface p-2 text-foreground/70"><X size={15} /></button>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <button
                onClick={() => updateOpTradeThread(chat.id, { shipping_status: chat.shipping_status === 'shipped' ? '' : 'shipped' }).then(loadOffers).then(() => setChat((c) => c ? { ...c, shipping_status: c.shipping_status === 'shipped' ? '' : 'shipped' } : c)).catch(() => {})}
                className={`rounded-full px-2 py-1 text-[9px] font-bold ${chat.shipping_status === 'shipped' ? 'bg-sky-500/20 text-sky-300' : 'bg-surface text-foreground/60'}`}
              >
                {chat.shipping_status === 'shipped' ? 'Versandt ✓' : 'Als versandt markieren'}
              </button>
              <button
                onClick={() => updateOpTradeThread(chat.id, { done: !chat.done }).then(loadOffers).then(() => setChat((c) => c ? { ...c, done: c.done ? 0 : 1 } : c)).catch(() => {})}
                className={`rounded-full px-2 py-1 text-[9px] font-bold ${chat.done ? 'bg-emerald-500/20 text-emerald-300' : 'bg-surface text-foreground/60'}`}
              >
                {chat.done ? 'Abgeschlossen ✓' : 'Als abgeschlossen markieren'}
              </button>
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              <button
                onClick={() => {
                  const other = chat.is_owner ? chat.interest_user_id : chat.offer_user_id;
                  blockOpTradeUser(other).then(loadOffers).then(() => setNotice('Nutzer blockiert / freigegeben')).catch(() => setNotice('Aktion fehlgeschlagen'));
                }}
                className="rounded-full bg-surface px-2 py-1 text-[9px] font-bold text-rose-300"
              >
                Nutzer blockieren / freigeben
              </button>
              <button
                onClick={() => {
                  const other = chat.is_owner ? chat.interest_user_id : chat.offer_user_id;
                  const reason = window.prompt('Meldegrund (z. B. Betrug, Spam, Beleidigung):');
                  if (!reason) return;
                  reportOpTradeUser(other, reason).then(() => setNotice('Meldung gesendet')).catch(() => setNotice('Meldung fehlgeschlagen'));
                }}
                className="rounded-full bg-surface px-2 py-1 text-[9px] font-bold text-foreground/60"
              >
                Melden
              </button>
            </div>
            {chat.done ? (
              <div className="mt-2 rounded-xl border border-edge bg-surface p-2">
                <div className="text-[10px] font-bold">Trade bewerten</div>
                <div className="mt-1 flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      onClick={() => rateOpTradeThread(chat.id, n).then(loadOffers).then(() => setChat((c) => c ? { ...c, my_rating: n } : c)).catch(() => {})}
                      className={`text-[16px] leading-none ${(chat.my_rating || 0) >= n ? 'text-amber-400' : 'text-foreground/25'}`}
                      aria-label={`${n} Sterne`}
                    >
                      ★
                    </button>
                  ))}
                  {chat.my_rating ? <span className="ml-1 text-[9px] text-foreground/45">deine Bewertung gespeichert</span> : null}
                </div>
                {chat.their_rating ? <div className="mt-1 text-[9px] text-foreground/45">Gegenüber hat {chat.their_rating}★ gegeben.</div> : null}
              </div>
            ) : null}
            <div className="mt-3 min-h-[160px] flex-1 space-y-1.5 overflow-y-auto overscroll-y-contain">
              {chatMsgs.length === 0 && <div className="py-8 text-center text-[11px] text-foreground/45">Noch keine Nachrichten – schreib zuerst.</div>}
              {chatMsgs.map((m) => (
                <div key={m.id} className={`max-w-[85%] rounded-2xl px-3 py-1.5 text-[11px] ${m.mine ? 'ml-auto bg-primary/20 text-foreground' : 'bg-surface text-foreground/85'}`}>
                  <div className="whitespace-pre-wrap">{m.body}</div>
                  <div className="mt-0.5 text-[8px] text-foreground/40">{m.username || ''} · {(m.created_at || '').slice(11, 16)}</div>
                </div>
              ))}
            </div>
            <div className="mt-2 flex gap-1.5">
              <input
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && chatText.trim()) {
                    sendOpTradeMessage(chat.id, chatText.trim()).then(async () => { setChatText(''); setChatMsgs(await getOpTradeMessages(chat.id)); loadOffers(); }).catch(() => {});
                  }
                }}
                placeholder="Nachricht schreiben …"
                className="min-w-0 flex-1 rounded-xl border border-edge bg-surface px-3 py-2 text-[11px] outline-none"
              />
              <button
                onClick={() => {
                  if (!chatText.trim()) return;
                  sendOpTradeMessage(chat.id, chatText.trim()).then(async () => { setChatText(''); setChatMsgs(await getOpTradeMessages(chat.id)); loadOffers(); }).catch(() => {});
                }}
                className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 px-3 py-2 text-[11px] font-black text-black"
              >
                Senden
              </button>
            </div>
          </div>
        </div>
      )}

      {detail && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/70 p-3 backdrop-blur-sm sm:items-center" onClick={() => setDetail(null)}>
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto overscroll-y-contain rounded-3xl border border-orange-400/25 bg-[#140b07] p-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-orange-300/80">{detail.set_id} · {detail.card_set_id}</div>
                <div className="text-lg font-black">{detail.name}</div>
                <div className="text-[10px] text-foreground/45">{detail.set_name} · {detail.rarity} · {detail.color}</div>
              </div>
              <button onClick={() => setDetail(null)} className="rounded-full bg-white/10 p-2 text-foreground/70" aria-label="Schließen"><X size={16} /></button>
            </div>
            <div className="mt-3 flex gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={detail.image_url} alt={detail.name} className="w-[42%] rounded-xl border border-edge object-cover" />
              <div className="min-w-0 flex-1 space-y-1.5 text-[11px]">
                <div className="text-[22px] font-black text-amber-300">{detail.price_eur > 0 ? fmtOpEur(detail.price_eur) : 'kein Preis'}</div>
                <div className="mt-1 text-[9px] text-foreground/40">Marktpreis · Verlauf ab täglicher Sicherung</div>
                {detailHist.length >= 1 && (
                  <div className="mt-1 flex flex-wrap gap-1">
                    {(['market', 'NM', 'LP', 'PL', 'PO'] as const).map((c) => (
                      <button
                        key={c}
                        onClick={() => setChartCond(c)}
                        className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${chartCond === c ? 'bg-primary text-background' : 'bg-surface text-foreground/60'}`}
                      >
                        {c === 'market' ? 'Markt' : c}
                      </button>
                    ))}
                  </div>
                )}
                {detailHist.length >= 2 ? (
                  <div className="mt-1 -mx-1">
                    <PortfolioChart points={historySeries(detailHist, chartCond)} dates={detailHist.map((h) => h.date)} hidden={false} />
                  </div>
                ) : (
                  <div className="mt-1 text-[9px] text-foreground/40">Noch keine Preis-Historie (ab heute täglich).</div>
                )}
                {detail.card_type && <div><span className="text-foreground/40">Typ:</span> {detail.card_type}</div>}
                {detail.color && <div><span className="text-foreground/40">Farbe:</span> {detail.color}</div>}
                {detail.cost && <div><span className="text-foreground/40">Kosten:</span> {detail.cost}</div>}
                {detail.power && <div><span className="text-foreground/40">Stärke:</span> {detail.power}</div>}
                {detail.counter && <div><span className="text-foreground/40">Counter:</span> {detail.counter}</div>}
                {detail.life && <div><span className="text-foreground/40">Leben:</span> {detail.life}</div>}
                {detail.sub_types && <div><span className="text-foreground/40">Typen:</span> {detail.sub_types}</div>}
                {(detail.price_lp || detail.price_pl || detail.price_po) ? (
                  <div className="mt-1 flex flex-wrap gap-1 text-[9px]">
                    {detail.price_nm ? <span className="rounded-full bg-background px-1.5 py-0.5">NM {fmtOpEur(detail.price_nm)}</span> : null}
                    {detail.price_lp ? <span className="rounded-full bg-background px-1.5 py-0.5">LP {fmtOpEur(detail.price_lp)}</span> : null}
                    {detail.price_pl ? <span className="rounded-full bg-background px-1.5 py-0.5">PL {fmtOpEur(detail.price_pl)}</span> : null}
                    {detail.price_po ? <span className="rounded-full bg-background px-1.5 py-0.5">PO {fmtOpEur(detail.price_po)}</span> : null}
                  </div>
                ) : null}
                {(() => {
                  const opts: [string, number][] = ([['NM', detail.price_nm || 0], ['LP', detail.price_lp || 0], ['PL', detail.price_pl || 0], ['PO', detail.price_po || 0]] as [string, number][]).filter((x) => x[1] > 0);
                  if (opts.length < 1) return null;
                  const cheapest = opts.reduce((a, b) => (b[1] < a[1] ? b : a));
                  const cheapVal = Number(cheapest[1]);
                  const market = detail.price_eur || 0;
                  const save = market > 0 && cheapVal < market ? Math.round(((market - cheapVal) / market) * 100) : 0;
                  return (
                    <div className="mt-1 text-[9px] font-semibold text-foreground/45">
                      Preisvergleich Zustände (CardTrader): günstigster {cheapest[0]} {fmtOpEur(cheapVal)}{save > 0 ? ` · ${save} % unter Markt` : ''}
                    </div>
                  );
                })()}


                <PriceCompare tcg="op" cardId={detail.id} />
              </div>
            </div>
            {(() => {
              const ex = collection.find((x) => x.id === detail.id);
              if (!ex) return null;
              return (
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5 rounded-xl border border-edge bg-surface p-2">
                  <span className="shrink-0 text-[10px] font-bold text-foreground/60">Slab</span>
                  <input
                    defaultValue={ex.grader || ''}
                    placeholder="Grader (PSA/CGC/BGS)"
                    onBlur={(ev) => {
                      const v = ev.target.value.trim().toUpperCase();
                      if (v === (ex.grader || '')) return;
                      updateOpEntry(ex.entry_id, { grader: v }).then(reloadCollection).catch(() => {});
                    }}
                    className="w-28 rounded-lg border border-edge bg-background px-2 py-1.5 text-[10px] outline-none"
                  />
                  <input
                    defaultValue={ex.cert_number || ''}
                    placeholder="Zertifikat-Nr."
                    onBlur={(ev) => {
                      const v = ev.target.value.trim();
                      if (v === (ex.cert_number || '')) return;
                      updateOpEntry(ex.entry_id, { cert_number: v }).then(reloadCollection).catch(() => {});
                    }}
                    className="min-w-0 flex-1 rounded-lg border border-edge bg-background px-2 py-1.5 text-[10px] outline-none"
                  />
                  <button
                    onClick={() => {
                      const g = window.prompt('Graded-Note (z. B. PSA 10, CGC 9)', ex.grade || '');
                      if (g === null) return;
                      const grade = g.trim().toUpperCase();
                      if (!grade) {
                        updateOpEntry(ex.entry_id, { grade: '', graded_price: 0 }).then(reloadCollection).catch(() => {});
                        return;
                      }
                      getGradedMeta(detail.id, grade).then((r) => {
                        updateOpEntry(ex.entry_id, { grade, graded_price: r.price || 0 }).then(reloadCollection).catch(() => {});
                        setNotice(r.price > 0 ? `Graded-Preis (${grade}): ${fmtOpEur(r.price)} (eBay)` : 'Kein eBay-Verkauf gefunden – NM-Rohpreis als Fallback');
                      }).catch(() => {
                        updateOpEntry(ex.entry_id, { grade, graded_price: 0 }).then(reloadCollection).catch(() => {});
                        setNotice('Graded-Preis nicht abrufbar – NM-Fallback');
                      });
                    }}
                    className="rounded-lg border border-edge bg-background px-2 py-1.5 text-[10px] font-bold text-primary"
                  >
                    Graded-Preis
                  </button>
                </div>
              );
            })()}
            <div className="mt-1.5 flex items-center gap-1.5 rounded-xl border border-edge bg-surface p-2">
              <span className="shrink-0 text-[10px] font-bold text-foreground/60">Standort</span>
              {(() => {
                const ex = collection.find((x) => x.id === detail.id);
                if (!ex) return <span className="text-[10px] text-foreground/40">Erst in Sammlung, dann Binder/Box zuweisen</span>;
                return (
                  <input
                    defaultValue={ex.location || ''}
                    placeholder="z. B. Binder 1, Seite 3 / Box A"
                    onBlur={(ev) => {
                      const v = ev.target.value.trim();
                      if (v === (ex.location || '')) return;
                      updateOpEntry(ex.entry_id, { location: v }).then(reloadCollection).catch(() => {});
                    }}
                    className="min-w-0 flex-1 rounded-lg border border-edge bg-background px-2 py-1.5 text-[11px] outline-none"
                  />
                );
              })()}
            </div>
            <div className="mt-3 flex items-center gap-1.5 rounded-xl border border-edge bg-surface p-2">
              <span className="shrink-0 text-[10px] font-bold text-foreground/60">Preisalarm Ziel €</span>
              <input
                type="number"
                min={0}
                step="0.01"
                value={detailTarget}
                onChange={(e) => setDetailTarget(e.target.value)}
                placeholder="z. B. 20"
                className="min-w-0 flex-1 rounded-lg border border-edge bg-background px-2 py-1.5 text-right text-[11px] outline-none"
              />
              <button
                onClick={() => {
                  const target = Math.max(0, Number(detailTarget) || 0);
                  const existing = collection.find((x) => x.id === detail.id);
                  const p = existing
                    ? updateOpEntry(existing.entry_id, { target_price: target })
                    : addOpEntry(detail.id, { wishlist: true, target_price: target });
                  p.then(() => { reloadCollection(); setNotice(target > 0 ? (existing ? 'Preisalarm gespeichert' : 'Auf Wunschliste mit Preisalarm') : 'Preisalarm entfernt'); }).catch(() => setNotice('Preisalarm fehlgeschlagen'));
                }}
                className="shrink-0 rounded-lg bg-primary px-2.5 py-1.5 text-[10px] font-extrabold text-background"
              >
                Speichern
              </button>
            </div>
            {detail.card_text && <p className="mt-3 whitespace-pre-wrap rounded-xl bg-surface p-2.5 text-[10.5px] leading-relaxed text-foreground/70">{detail.card_text}</p>}
            <div className="mt-4 flex gap-2">
              <button
                onClick={() => { add(detail, false); setDetail(null); }}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 px-3 py-2.5 text-[12px] font-black text-black"
              >
                <Package size={15} /> In Sammlung
              </button>
              <button
                onClick={() => { add(detail, true); setDetail(null); }}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-3 py-2.5 text-[12px] font-bold text-foreground"
              >
                <Heart size={15} /> Wunschliste
              </button>
            </div>
          </div>
        </div>
      )}
      {preGradeOpen && (
        <div className="fixed inset-0 z-[80] touch-pan-y overflow-y-auto overscroll-y-contain bg-background/97 pb-10 backdrop-blur-xl">
          <PreGrading onBack={() => setPreGradeOpen(false)} />
        </div>
      )}
      {reportOpen && <InventoryReport cards={allCards} onBack={() => setReportOpen(false)} tcg="op" />}
      {distOpen && (() => {
        const langMap = new Map<string, number>();
        const setMap = new Map<string, number>();
        for (const e of owned) {
          const v = (e.price_eur || 0) * (e.quantity || 1);
          langMap.set(e.language || 'EN', (langMap.get(e.language || 'EN') || 0) + v);
          setMap.set(e.set_name || e.set_id, (setMap.get(e.set_name || e.set_id) || 0) + v);
        }
        return (
          <ValueDistributionView
            lang={Array.from(langMap.entries())}
            sets={Array.from(setMap.entries())}
            graded={0}
            raw={totalValue}
            totalV={totalValue}
            onBack={() => setDistOpen(false)}
          />
        );
      })()}
    </div>
  );
}
