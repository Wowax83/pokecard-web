'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Card, SearchResult, SortMode, Tab, TimeRange } from '@/types';
import { useLanguage } from '@/lib/i18n';
import {
  getCollection,
  addToCollection,
  deleteFromCollection,
  updateQuantity,
  updateLanguage,
  updateCondition,
  getMe,
  type AuthUser,
} from '@/lib/api';
import CollectionList from '@/components/CollectionList';
import HomeDashboard from '@/components/HomeDashboard';
import BackButton from '@/components/BackButton';
import SearchBar from '@/components/SearchBar';
import SetBrowser from '@/components/SetBrowser';
import CameraScanner from '@/components/CameraScanner';
import PokedexBrowser from '@/components/PokedexBrowser';
import BottomNav from '@/components/BottomNav';
import Settings from '@/components/Settings';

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
  const { t } = useLanguage();

  const reload = useCallback(async () => {
    try {
      setCards(await getCollection());
    } catch (e) {
      console.error('Sammlung laden fehlgeschlagen:', e);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    reload();
    getMe().then(setUser);
  }, [reload]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(''), 2500);
    return () => clearTimeout(t);
  }, [notice]);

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

  const filteredCards = useMemo(() => {
    if (wishlistFilter === 'wishlist') return cards.filter((c) => !!c.wishlist);
    if (wishlistFilter === 'collection') return cards.filter((c) => !c.wishlist);
    return cards;
  }, [cards, wishlistFilter]);

  async function handleAdd(
    r: SearchResult,
    opts?: { language?: string; condition?: string; quantity?: number; grade?: string; wishlist?: boolean; edition?: string; variant?: string; purchasePrice?: number }
  ) {
    if (!user) {
      setNotice(t('login.first'));
      setTab('settings');
      return;
    }
    try {
      await addToCollection(r, opts);
      await reload();
      setNotice(t('added'));
    } catch (e) {
      console.error('Hinzufügen fehlgeschlagen:', e);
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

  async function handleScanResult(
    r: SearchResult,
    opts?: { language?: string; condition?: string; quantity?: number; grade?: string; wishlist?: boolean; edition?: string; variant?: string; purchasePrice?: number }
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

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-dim">
        {t('loading')}
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-background pb-28 text-foreground">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 top-0 h-72 bg-[radial-gradient(60%_100%_at_50%_0%,rgba(52,196,164,0.12),transparent)]"
      />
      {notice && (
        <div className="fixed inset-x-6 bottom-24 z-50 rounded-full bg-primary px-4 py-2.5 text-center text-sm font-semibold text-background shadow-xl">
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
              <div className="flex gap-1.5 px-5 pt-2">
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
              <div className="px-5 pt-2 text-xs font-bold uppercase tracking-wider text-dim">
                {filteredCards.length ? t('collection.count', { n: filteredCards.length }) : t('collection.empty')}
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
                timeRange={timeRange}
              />
            </>
          ) : (
            <HomeDashboard
              cards={cards}
              onShowAll={() => setShowAllCards(true)}
              onQuantityChange={handleQuantityChange}
              onLanguageChange={handleLanguageChange}
              onConditionChange={handleConditionChange}
              onDelete={handleDelete}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onAdd={handleAdd}
              resetKey={homeResetKey}
            />
          )}
        </>
      )}

      {tab === 'scan' && <CameraScanner onResult={handleScanResult} onClose={() => setTab('home')} />}

      {tab === 'pokedex' && <PokedexBrowser cards={cards} onScan={() => setTab('scan')} />}

      {tab === 'collection' && (
        <>
          {!browsingSet && (
            <>
              <div className="px-5 pt-9 text-center">
                <h1 className="text-[26px] font-extrabold tracking-tight">{t('home.title')}</h1>
                <p className="mt-1 text-sm text-dim">{t('home.subtitle')}</p>
              </div>
              <SearchBar
                value={searchQuery}
                onChange={setSearchQuery}
                onAdd={handleAdd}
              />
            </>
          )}
          <SetBrowser
            onAdd={handleAdd}
            onSelectionChange={setBrowsingSet}
            collectionInfo={collectionInfo}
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
