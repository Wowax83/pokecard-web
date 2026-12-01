'use client';

import { useCallback, useEffect, useState } from 'react';
import { Card, SearchResult, SortMode, Tab, TimeRange } from '@/types';
import {
  getCollection,
  addToCollection,
  deleteFromCollection,
  searchCards,
} from '@/lib/api';
import PortfolioHeader from '@/components/PortfolioHeader';
import CollectionList from '@/components/CollectionList';
import SearchBar from '@/components/SearchBar';
import SetBrowser from '@/components/SetBrowser';
import CameraScanner from '@/components/CameraScanner';
import BottomNav from '@/components/BottomNav';
import Settings from '@/components/Settings';

export default function Home() {
  const [tab, setTab] = useState<Tab>('home');
  const [cards, setCards] = useState<Card[]>([]);
  const [sortMode, setSortMode] = useState<SortMode>('value');
  const [timeRange, setTimeRange] = useState<TimeRange>('1M');
  const [browsingSet, setBrowsingSet] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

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
  }, [reload]);

  async function handleAdd(r: SearchResult) {
    try {
      await addToCollection(r);
      await reload();
      setTab('collection');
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

  async function handleScanResult(q: string) {
    setSearchQuery(q);
    try {
      const results = await searchCards(q);
      if (results.length > 0) {
        await addToCollection(results[0]);
        await reload();
        setTab('collection');
      } else {
        setTab('home');
      }
    } catch (e) {
      console.error('Scan-Fehler:', e);
      setTab('home');
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-dim">
        Lade …
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20 text-foreground">
      {tab === 'home' && (
        <>
          {!browsingSet && (
            <>
              <div className="px-5 pt-10 text-center">
                <h1 className="text-2xl font-bold">Karten suchen</h1>
                <p className="mt-1 text-sm text-dim">
                  Namen eingeben und Treffer zur Sammlung hinzufügen
                </p>
              </div>
              <SearchBar
                value={searchQuery}
                onChange={setSearchQuery}
                onAdd={handleAdd}
              />
            </>
          )}
          <SetBrowser onAdd={handleAdd} onSelectionChange={setBrowsingSet} />
        </>
      )}

      {tab === 'scan' && <CameraScanner onResult={handleScanResult} />}

      {tab === 'collection' && (
        <>
          <PortfolioHeader
            cards={cards}
            activePill={timeRange}
            onTimeRangeChange={setTimeRange}
          />
          <div className="px-5 pt-4 text-xs font-bold uppercase tracking-wider text-dim">
            {cards.length ? `Sammlung · ${cards.length} Karten` : 'Sammlung'}
          </div>
          <CollectionList
            cards={cards}
            sortMode={sortMode}
            onSort={setSortMode}
            withDelete
            onDelete={handleDelete}
            timeRange={timeRange}
          />
        </>
      )}

      {tab === 'settings' && <Settings />}

      <BottomNav active={tab} onChange={setTab} />
    </div>
  );
}
