'use client';

import { useCallback, useEffect, useMemo, useState, useTransition } from 'react';
import { useScrollLock } from '@/lib/useScrollLock';
import PokeLogo from '@/components/PokeLogo';
import { Card, SearchResult, SortMode, Tab, TimeRange } from '@/types';
import { useLanguage } from '@/lib/i18n';
import {
  getCollection,
  addToCollection,
  deleteFromCollection,
  updateQuantity,
  updateLanguage,
  updateCondition,
  updatePurchasePrice,
  updateEdition,
  updateGrade,
  updateTargetPrice,
  updateAlertPct,
  updateSealed,
  updateVariant,
  refreshCardPrice,
  getMe,
  getTradeDemand,
  effectiveValue,
  fmtEur,
  type AuthUser,
} from '@/lib/api';
import CollectionList from '@/components/CollectionList';
import HomeDashboard from '@/components/HomeDashboard';
import BackButton from '@/components/BackButton';
import SearchBar from '@/components/SearchBar';
import SetBrowser from '@/components/SetBrowser';
import CameraScanner from '@/components/CameraScanner';
import PokedexBrowser from '@/components/PokedexBrowser';
import SearchResults from '@/components/SearchResults';
import BottomNav from '@/components/BottomNav';
import Settings from '@/components/Settings';
import PreGrading from '@/components/PreGrading';
import TradeBrowser from '@/components/TradeBrowser';
import PriceHistoryView from '@/components/PriceHistoryView';
import InventoryReport from '@/components/InventoryReport';
import TcgSwitcher, { type TcgId } from '@/components/TcgSwitcher';
import AppErrorBoundary from '@/components/AppErrorBoundary';
import OnePieceApp from '@/components/OnePieceApp';
import MagicApp from '@/components/MagicApp';
import { scanOpCard, scanOpMulti, addOpEntry } from '@/lib/opApi';
import { scanMtgCard, scanMtgMulti, addMtgEntry } from '@/lib/mtgApi';

export default function Home() {
  const [tab, setTab] = useState<Tab>('home');
  const [cards, setCards] = useState<Card[]>([]);
  const [sortMode, setSortMode] = useState<SortMode>('value');
  const [timeRange] = useState<TimeRange>('1M');
  const [wishlistFilter, setWishlistFilter] = useState<'all' | 'collection' | 'wishlist'>('all');
  const [browsingSet, setBrowsingSet] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [notice, setNotice] = useState('');
  const [homeResetKey, setHomeResetKey] = useState(0);
  const [showAllCards, setShowAllCards] = useState(false);
  const [listLang, setListLang] = useState<string>('all');
  const [searchOpen, setSearchOpen] = useState(false);
  const [preGradeOpen, setPreGradeOpen] = useState(false);
  const [tradeOpen, setTradeOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [initialTradeThread, setInitialTradeThread] = useState<number | undefined>(undefined);
  const [initialTradeTab, setInitialTradeTab] = useState<'market' | 'mine' | 'chats'>('market');
  const [initialWantedCard, setInitialWantedCard] = useState<{ card_id?: string; name: string; set_name?: string; number?: string; image_url?: string; language?: string } | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [tcg, setTcg] = useState<TcgId>('pokemon');
  const [, startTcgTransition] = useTransition();
  const [tcgSwitching, setTcgSwitching] = useState(false);
  const { t } = useLanguage();
  useScrollLock(!!(searchOpen && searchTerm) || preGradeOpen || reportOpen || tab === 'scan');

  const reload = useCallback(async (retry = 0) => {
    try {
      setCards(await getCollection());
      setLoading(false);
    } catch (e) {
      console.error('Sammlung laden fehlgeschlagen:', e);
      if (retry < 2) {
        window.setTimeout(() => { void reload(retry + 1); }, 1200 * (retry + 1));
      } else {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') void reload();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, [reload]);

  useEffect(() => {
    reload();
    getMe().then(setUser);
    try {
      const saved = localStorage.getItem('pokecard_tcg');
      if (saved === 'one-piece' || saved === 'pokemon' || saved === 'magic') setTcg(saved);
    } catch {
      /* ignore */
    }
  }, [reload]);

  function switchTcg(next: TcgId) {
    if (next === tcg) return;
    // Offene Overlays/Zustände der alten Ansicht schließen, bevor umgeschaltet wird
    setSearchOpen(false);
    setPreGradeOpen(false);
    setTradeOpen(false);
    setHistoryOpen(false);
    setReportOpen(false);
    setShowAllCards(false);
    setBrowsingSet(false);
    setTcgSwitching(true);
    try {
      localStorage.setItem('pokecard_tcg', next);
    } catch {
      /* ignore */
    }
    startTcgTransition(() => {
      setTcg(next);
    });
    // Sicherheits-Reset: falls ein Kind beim Mounten hängt, Overlay nicht dauerhaft zeigen
    window.setTimeout(() => {
      setTcgSwitching(false);
      try { window.scrollTo({ top: 0 }); } catch { /* ignore */ }
    }, 350);
  }

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(''), 2500);
    return () => clearTimeout(t);
  }, [notice]);

  // Deep-Link aus Push-Benachrichtigungen: /?trade=thread_12 bzw. /?trade=1
  useEffect(() => {
    try {
      const p = new URLSearchParams(window.location.search);
      const tr = p.get('trade');
      if (tr) {
        const m = /^thread_(\d+)$/.exec(tr);
        if (m) setInitialTradeThread(Number(m[1]));
        setTradeOpen(true);
        p.delete('trade');
        const rest = p.toString();
        window.history.replaceState({}, '', window.location.pathname + (rest ? `?${rest}` : ''));
      }
    } catch {
      /* ignore */
    }
  }, []);

  // Besitz-Info je Karte: Anzahl über ALLE Varianten summiert (ohne Wunschliste) + vorhandene Grades
  const collectionInfo = useMemo(() => {
    const m = new Map<string, { qty: number; grades: string[] }>();
    for (const c of cards) {
      if (c.wishlist || !c.card_id) continue;
      const cur = m.get(c.card_id) || { qty: 0, grades: [] };
      cur.qty += c.quantity || 1;
      if (c.grade && !cur.grades.includes(c.grade)) cur.grades.push(c.grade);
      m.set(c.card_id, cur);
    }
    return m;
  }, [cards]);

  // Sprachen in der Sammlung (für den Sprachfilter in „Alle anzeigen")
  const listLangs = useMemo(() => {
    const m = new Map<string, number>();
    for (const c of cards) {
      if (c.wishlist) continue;
      const k = (c.language || 'DE').toUpperCase();
      m.set(k, (m.get(k) || 0) + (c.quantity || 1));
    }
    const out: [string, number][] = [];
    m.forEach((v, k) => out.push([k, v]));
    return out.sort((a, b) => b[1] - a[1]);
  }, [cards]);

  const wishlistIds = useMemo(
    () => new Set(cards.filter((c) => c.wishlist && c.card_id).map((c) => c.card_id as string)),
    [cards],
  );

  const activeListLang =
    listLang !== 'all' && listLangs.some(([k]) => k === listLang) ? listLang : 'all';

  const filteredCards = useMemo(() => {
    let base = cards;
    if (wishlistFilter === 'wishlist') base = cards.filter((c) => !!c.wishlist);
    else if (wishlistFilter === 'collection') base = cards.filter((c) => !c.wishlist);
    if (activeListLang !== 'all') {
      base = base.filter((c) => (c.language || 'DE').toUpperCase() === activeListLang);
    }
    return base;
  }, [cards, wishlistFilter, activeListLang]);

  const filteredTotal = useMemo(
    () => filteredCards.reduce((s, c) => s + effectiveValue(c) * (c.quantity || 1), 0),
    [filteredCards],
  );

  const openTrade = useCallback((tab: 'market' | 'mine' | 'chats' = 'market') => {
    setInitialTradeTab(tab);
    setInitialTradeThread(undefined);
    setTradeOpen(true);
  }, []);

  async function handleAdd(
    r: SearchResult,
    opts?: { language?: string; condition?: string; quantity?: number; grade?: string; wishlist?: boolean; edition?: string; variant?: string; purchasePrice?: number; sealed?: boolean }
  ) {
    if (!user) {
      setNotice(t('login.first'));
      setTab('settings');
      return;
    }
    try {
      await addToCollection(r, opts);
      setNotice(opts?.wishlist ? '✓ Auf die Wunschliste gesetzt' : '✓ Karte hinzugefügt');
      await reload();
      let n = 0;
      if (!opts?.wishlist) {
        try {
          const d = await getTradeDemand(r.id);
          n = d?.count || 0;
        } catch {
          /* ignore */
        }
      }
      setNotice(
        n > 0
          ? `${t('added')} – ${n} ${n === 1 ? 'Trainer sucht' : 'Trainer suchen'} diese Karte`
          : t('added'),
      );
    } catch (e) {
      console.error('Hinzufügen fehlgeschlagen:', e);
      setNotice('Hinzufügen fehlgeschlagen – bitte erneut versuchen');
    }
  }

  async function handleDelete(id: number) {
    try {
      await deleteFromCollection(id);
      await reload();
    } catch (e) {
      console.error('Löschen fehlgeschlagen:', e);
    }
  }

  async function handleQuantityChange(id: number, qty: number) {
    try {
      await updateQuantity(id, qty);
      await reload();
    } catch (e) {
      console.error('Anzahl ändern fehlgeschlagen:', e);
    }
  }

  async function handleToggleWishlist(raw: Card | SearchResult) {
    if (!user) {
      setNotice(t('login.first'));
      setTab('settings');
      return;
    }
    const cid = ('card_id' in raw && raw.card_id) || ('id' in raw && typeof raw.id === 'string' ? raw.id : '') || '';
    if (!cid) return;
    const existing = cards.find((c) => c.wishlist && c.card_id === cid);
    const lang = ('language' in raw && raw.language) || 'DE';
    try {
      if (existing) {
        await deleteFromCollection(existing.id);
        setNotice('Von der Wunschliste entfernt');
      } else {
        const r = raw as Partial<Card> & Partial<SearchResult>;
        await addToCollection(
          {
            id: cid,
            name: raw.name,
            set_name: r.set_name || '',
            number: r.number || '',
            price_eur: r.price_eur || 0,
            price_usd: r.price_usd || 0,
            avg7: r.avg7 || 0,
            avg30: r.avg30 || 0,
            image_url: r.image_url || '',
            name_en: r.name_en || '',
            price_de: r.price_de || 0,
            price_en: r.price_en || 0,
            ebay_sold: r.ebay_sold || 0,
            lang: r.lang || 'de',
            variants: r.variants || '',
            price_normal: r.price_normal || 0,
            price_holo: r.price_holo || 0,
            price_reverse: r.price_reverse || 0,
            edition_possible: r.edition_possible,
          },
          { wishlist: true, language: lang },
        );
        setNotice('Zur Wunschliste hinzugefügt');
      }
      await reload();
    } catch (e) {
      console.error('Wunschliste fehlgeschlagen:', e);
    }
  }

  async function handleRefreshPrice(id: number) {
    try {
      await refreshCardPrice(id);
      await reload();
    } catch (e) {
      console.error('Preis aktualisieren fehlgeschlagen:', e);
    }
  }

  async function handleGradeChange(id: number, grade: string) {
    try {
      await updateGrade(id, grade);
      await reload();
    } catch (e) {
      console.error('Grade ändern fehlgeschlagen:', e);
    }
  }

  async function handleSealedChange(id: number, sealed: boolean) {
    try {
      await updateSealed(id, sealed);
      await reload();
    } catch (e) {
      console.error('Versiegelt ändern fehlgeschlagen:', e);
    }
  }

  async function handleTargetPriceChange(id: number, price: number) {
    try {
      await updateTargetPrice(id, price);
      await reload();
    } catch (e) {
      console.error('Zielpreis ändern fehlgeschlagen:', e);
    }
  }

  async function handleAlertPctChange(id: number, pct: number) {
    try {
      await updateAlertPct(id, pct);
      await reload();
    } catch (e) {
      console.error('Prozent-Alarm ändern fehlgeschlagen:', e);
    }
  }

  async function handleVariantChange(id: number, variant: string) {
    try {
      await updateVariant(id, variant);
      await reload();
    } catch (e) {
      console.error('Variante ändern fehlgeschlagen:', e);
    }
  }

  async function handleEditionChange(id: number, ed: string) {
    try {
      await updateEdition(id, ed);
      await reload();
    } catch (e) {
      console.error('Edition ändern fehlgeschlagen:', e);
    }
  }

  async function handlePurchasePriceChange(id: number, price: number) {
    try {
      await updatePurchasePrice(id, price);
      await reload();
    } catch (e) {
      console.error('Kaufpreis ändern fehlgeschlagen:', e);
    }
  }

  async function handleLanguageChange(id: number, language: string) {
    try {
      await updateLanguage(id, language);
      await reload();
    } catch (e) {
      console.error('Sprache ändern fehlgeschlagen:', e);
    }
  }

  async function handleConditionChange(id: number, condition: string) {
    try {
      await updateCondition(id, condition);
      await reload();
    } catch (e) {
      console.error('Zustand ändern fehlgeschlagen:', e);
    }
  }

  async function handleScanMany(
    items: { card: SearchResult; opts?: { language?: string; condition?: string; quantity?: number; grade?: string; wishlist?: boolean; edition?: string; variant?: string; stamp?: string; purchasePrice?: number; sealed?: boolean } }[],
  ) {
    if (!user) {
      setNotice(t('login.first'));
      setTab('settings');
      return;
    }
    let ok = 0;
    for (const it of items) {
      try {
        await addToCollection(it.card, it.opts);
        ok += 1;
      } catch (e) {
        console.error('Batch-Hinzufügen fehlgeschlagen:', e);
      }
    }
    await reload();
    setNotice(`${ok} ${ok === 1 ? 'Karte' : 'Karten'} zur Sammlung hinzugefügt`);
  }

  async function handleScanResult(
    r: SearchResult,
    opts?: { language?: string; condition?: string; quantity?: number; grade?: string; wishlist?: boolean; edition?: string; variant?: string; stamp?: string; purchasePrice?: number; sealed?: boolean }
  ) {
    if (!user) {
      setNotice(t('login.first'));
      setTab('settings');
      return;
    }
    try {
      await addToCollection(r, opts);
      await reload();
      setTab('home');
    } catch (e) {
      console.error('Scan-Fehler:', e);
      setTab('home');
    }
  }

  if (tcg === 'magic') {
    return (
      <div className="app-shell mg-theme relative min-h-screen pb-28 text-foreground">
        {tab !== 'scan' && (<div className="relative z-[70] flex justify-start px-4 pt-3">
          <TcgSwitcher value={tcg} onChange={switchTcg} />
        </div>)}
        {tab === 'settings' ? (
          <Settings
            user={user}
            onLogin={(u) => {
              setUser(u);
              setNotice('');
              reload();
            }}
            onLogout={() => {
              setUser(null);
              setCards([]);
            }}
            onOpenInventoryReport={() => setReportOpen(true)}
          />
        ) : tab === 'scan' ? (
          <CameraScanner
            scanOverride={scanMtgCard}
            scanMultiOverride={scanMtgMulti}
            queueTcg="mtg"
            onClose={() => setTab('home')}
            onResult={async (r, opts) => {
              try {
                await addMtgEntry(r.id, { quantity: opts?.quantity || 1, wishlist: !!opts?.wishlist });
                setNotice('Magic-Karte hinzugefügt');
                setTab('home');
              } catch (e) {
                setNotice(e instanceof Error ? e.message : 'Hinzufügen fehlgeschlagen');
              }
            }}
          />
        ) : (
          <AppErrorBoundary resetKey={tcg}><MagicApp mode={tab === 'home' ? 'home' : tab === 'pokedex' ? 'pokedex' : tab === 'trade' ? 'trade' : 'collection'} /></AppErrorBoundary>
        )}
        <BottomNav active={tab} onChange={(next) => setTab(next)} hidePokedex green />
      </div>
    );
  }

  if (tcg === 'one-piece') {
    return (
      <div className="app-shell op-theme relative min-h-screen pb-28 text-foreground">
        {tab !== 'scan' && (<div className="relative z-[70] flex justify-start px-4 pt-3">
          <TcgSwitcher value={tcg} onChange={switchTcg} />
        </div>)}
        {tab === 'settings' ? (
          <Settings
            user={user}
            onLogin={(u) => {
              setUser(u);
              setNotice('');
              reload();
            }}
            onLogout={() => {
              setUser(null);
              setCards([]);
            }}
            onOpenInventoryReport={() => setReportOpen(true)}
          />
        ) : tab === 'scan' ? (
          <CameraScanner
            scanOverride={scanOpCard}
            scanMultiOverride={scanOpMulti}
            queueTcg="op"
            onClose={() => setTab('home')}
            onResult={async (r, opts) => {
              try {
                await addOpEntry(r.id, { quantity: opts?.quantity || 1, wishlist: !!opts?.wishlist });
                setNotice('One-Piece-Karte hinzugefügt');
                setTab('home');
              } catch (e) {
                setNotice(e instanceof Error ? e.message : 'Hinzufügen fehlgeschlagen');
              }
            }}
          />
        ) : (
          <AppErrorBoundary resetKey={tcg}><OnePieceApp mode={tab === 'home' ? 'home' : tab === 'pokedex' ? 'pokedex' : tab === 'trade' ? 'trade' : 'collection'} /></AppErrorBoundary>
        )}
        <BottomNav active={tab} onChange={(next) => setTab(next)} hidePokedex orange />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background px-5 pb-10 pt-10 text-foreground">
        <div className="shimmer h-5 w-40 rounded-full" />
        <div className="shimmer mt-4 h-[228px] rounded-[28px]" />
        <div className="shimmer mt-6 h-4 w-32 rounded-full" />
        <div className="mt-3 grid grid-cols-3 gap-2.5">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="shimmer aspect-[3/4] rounded-[20px]" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell relative min-h-screen bg-background pb-28 text-foreground">
      <div
        aria-hidden
        className="app-bg-glow pointer-events-none fixed inset-x-0 top-0 h-72 bg-[radial-gradient(60%_100%_at_50%_0%,rgba(52,196,164,0.12),transparent)]"
      />
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 bottom-0 h-56 bg-[radial-gradient(70%_100%_at_50%_100%,rgba(52,196,164,0.06),transparent)]"
      />
      {tab !== 'scan' && (
        <div className="relative z-[70] flex items-center justify-start gap-2 px-4 pt-3">
          <TcgSwitcher value={tcg} onChange={switchTcg} />
          {tcgSwitching && <span className="text-[10px] font-semibold text-foreground/45">Wechsle …</span>}
        </div>
      )}
      {/* Suchergebnis-Übersicht (öffnet bei Enter / Lupen-Klick) */}
      {searchOpen && searchTerm && (
        <div className="fixed inset-0 z-[60] touch-pan-y overflow-y-auto overscroll-y-contain bg-background pb-28">
          <div className="app-shell">
          <SearchResults
            query={searchTerm}
            onBack={() => setSearchOpen(false)}
            onAdd={handleAdd}
            wishlistIds={wishlistIds}
            onToggleWishlist={handleToggleWishlist}
          />
          </div>
        </div>
      )}
      {notice && (
        <div className="sheet-in fixed bottom-28 left-1/2 z-[80] w-[calc(100%-3rem)] max-w-md -translate-x-1/2 rounded-full bg-primary px-4 py-2.5 text-center text-sm font-semibold text-background shadow-xl">
          {notice}
        </div>
      )}
      {tab === 'home' && (
        <>
          {showAllCards ? (
            <>
              <div className="px-4 pt-4">
                <BackButton onClick={() => setShowAllCards(false)} label="Home" />
              </div>
              {/* Karte direkt aus der Sammlung hinzufügen */}
              <SearchBar
                value={searchQuery}
                onChange={setSearchQuery}
                onAdd={handleAdd}
                onSearchSubmit={(q) => {
                  setSearchTerm(q);
                  setSearchOpen(true);
                }}
              />
              <div className="flex gap-1.5 px-5 pt-3">
                {(['all', 'collection', 'wishlist'] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setWishlistFilter(f)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      wishlistFilter === f ? 'bg-primary text-background' : 'bg-surface-light text-dim'
                    }`}
                  >
                    {f === 'all' ? t('filter.all') : f === 'collection' ? t('filter.collection') : t('filter.wishlist')}
                  </button>
                ))}
              </div>
              <div className="-mx-1 mt-2 flex gap-1.5 overflow-x-auto px-5 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                <button
                  onClick={() => setListLang('all')}
                  className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                    activeListLang === 'all'
                      ? 'bg-primary text-background'
                      : 'bg-surface-light text-foreground/80'
                  }`}
                >
                  Alle Sprachen
                </button>
                {listLangs.map(([k, n]) => (
                  <button
                    key={k}
                    onClick={() => setListLang(k)}
                    className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                      activeListLang === k
                        ? 'bg-primary text-background'
                        : 'bg-surface-light text-foreground/80'
                    }`}
                  >
                    {k === 'DE' ? '🇩🇪 DE' : k === 'EN' ? '🇬🇧 EN' : k === 'JA' || k === 'JP' ? '🇯🇵 JP' : k === 'KO' || k === 'KR' ? '🇰🇷 KR' : k.startsWith('ZH') ? '🇨🇳 CN' : k} · {n}
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between gap-2 px-5 pt-2.5">
                <span className="text-xs font-bold uppercase tracking-wider text-dim">
                  {filteredCards.length ? t('collection.count', { n: filteredCards.length }) : t('collection.empty')}
                </span>
                {filteredCards.length > 0 && (
                  <span className="rounded-full bg-surface-light px-2.5 py-1 text-[11px] font-bold tabular-nums text-foreground">
                    Gesamtwert {fmtEur(filteredTotal)}
                  </span>
                )}
              </div>
              <CollectionList
                cards={filteredCards}
                sortMode={sortMode}
                onSort={setSortMode}
                withDelete
                onDelete={handleDelete}
                onQuantityChange={handleQuantityChange}
                onLanguageChange={handleLanguageChange}
                onConditionChange={handleConditionChange}
                onPurchasePriceChange={handlePurchasePriceChange}
                onRefreshPrice={handleRefreshPrice}
                wishlistIds={wishlistIds}
                onToggleWishlist={handleToggleWishlist}
                onEditionChange={handleEditionChange}
                onGradeChange={handleGradeChange}
                onVariantChange={handleVariantChange}
                onReload={reload}
                onTargetPriceChange={handleTargetPriceChange}
                onSealedChange={handleSealedChange}
                timeRange={timeRange}
                onOpenTrade={() => openTrade('mine')}
              onSeekTrade={(c) => { setInitialWantedCard(c); openTrade('mine'); }}
              />
            </>
          ) : (
            <AppErrorBoundary resetKey={`${tcg}-${tab}`}><HomeDashboard
              cards={cards}
              onShowAll={() => setShowAllCards(true)}
              onQuantityChange={handleQuantityChange}
              onLanguageChange={handleLanguageChange}
              onConditionChange={handleConditionChange}
              onPurchasePriceChange={handlePurchasePriceChange}
              onRefreshPrice={handleRefreshPrice}
              onToggleWishlist={handleToggleWishlist}
              onEditionChange={handleEditionChange}
              onGradeChange={handleGradeChange}
              onVariantChange={handleVariantChange}
              onReload={reload}
              onTargetPriceChange={handleTargetPriceChange}
              onAlertPctChange={handleAlertPctChange}
              onSealedChange={handleSealedChange}
              onShowWishlist={() => {
                setWishlistFilter('wishlist');
                setShowAllCards(true);
              }}
              onDelete={handleDelete}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onAdd={handleAdd}
              onSearchSubmit={(q) => {
                setSearchTerm(q);
                setSearchOpen(true);
              }}
              onOpenPreGrade={() => setPreGradeOpen(true)}
              onOpenTrade={() => openTrade('mine')}
              onSeekTrade={(c) => { setInitialWantedCard(c); openTrade('mine'); }}
              onOpenHistory={() => setHistoryOpen(true)}
              resetKey={homeResetKey}
            /></AppErrorBoundary>
          )}
        </>
      )}

      {preGradeOpen && (
        <div className="fixed inset-0 z-50 touch-pan-y overflow-y-auto overscroll-y-contain bg-[#050a14]/97 pb-10 backdrop-blur-xl">
          <PreGrading onBack={() => setPreGradeOpen(false)} />
        </div>
      )}

      {historyOpen && (
        <PriceHistoryView cards={cards} onBack={() => setHistoryOpen(false)} />
      )}

      {reportOpen && <InventoryReport cards={cards} onBack={() => setReportOpen(false)} />}

      {tradeOpen && (
        <TradeBrowser
          onBack={() => {
            setTradeOpen(false);
            setInitialTradeThread(undefined);
            setInitialTradeTab('market');
            setInitialWantedCard(null);
            reload();
          }}
          initialThreadId={initialTradeThread}
          initialTab={initialTradeTab}
          initialWantedCard={initialWantedCard}
        />
      )}

      {tab === 'scan' && <CameraScanner onResult={handleScanResult} onAddMany={handleScanMany} onClose={() => setTab('home')} />}

      {tab === 'pokedex' && <PokedexBrowser cards={cards} onScan={() => setTab('scan')} />}

      {tab === 'collection' && (
        <>
          {!browsingSet && (
            <>
              <div className="flex items-center justify-between px-5 pt-6">
                <div className="flex items-center gap-2.5">
                  <PokeLogo size={38} />
                  <div>
                    <div className="bg-gradient-to-r from-primary via-emerald-300 to-sky-400 bg-clip-text text-[21px] font-black leading-none tracking-tight text-transparent">
                      Sammlung
                    </div>
                    <div className="mt-0.5 text-[8px] font-bold uppercase tracking-[0.32em] text-dim">Sets &amp; Karten</div>
                  </div>
                </div>
              </div>
              <p className="mt-2 px-5 text-[11px] text-dim">{t('home.subtitle')}</p>
              <SearchBar
                value={searchQuery}
                onChange={setSearchQuery}
                onAdd={handleAdd}
                onSearchSubmit={(q) => {
                  setSearchTerm(q);
                  setSearchOpen(true);
                }}
              />
            </>
          )}
          <SetBrowser
            onAdd={handleAdd}
            onReload={reload}
            onSelectionChange={setBrowsingSet}
            collectionInfo={collectionInfo}
            wishlistIds={wishlistIds}
            onToggleWishlist={handleToggleWishlist}
            resetKey={homeResetKey}
          />
        </>
      )}

      {tab === 'settings' && (
        <Settings
          user={user}
          onLogin={(u) => {
            setUser(u);
            setNotice('');
            reload();
          }}
          onLogout={() => {
            setUser(null);
            setCards([]);
          }}
          onOpenInventoryReport={() => setReportOpen(true)}
        />
      )}

      <BottomNav
        active={tab}
        onChange={(next) => {
          if (next === 'home') {
            // auch wenn Home schon aktiv ist: zurück zum Startbildschirm (Dashboard) + nach oben scrollen
            setShowAllCards(false);
            setHomeResetKey((k) => k + 1);
            setSearchQuery('');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
          if (next === 'collection') {
            // auch wenn Sammlung schon aktiv ist: zurück zur Suche/Set-Liste + nach oben scrollen
            setHomeResetKey((k) => k + 1);
            setSearchQuery('');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
          setTab(next);
        }}
      />
    </div>
  );
}
