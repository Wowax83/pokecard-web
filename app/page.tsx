'use client';

import { useCallback, useEffect, useState } from 'react';
import { Card, SearchResult, SortMode, Tab } from '@/types';
import {
  getCollection,
  addToCollection,
  deleteFromCollection,
} from '@/lib/api';
import PortfolioHeader from '@/components/PortfolioHeader';
import CollectionList from '@/components/CollectionList';
import SearchBar from '@/components/SearchBar';
import CameraScanner from '@/components/CameraScanner';
import BottomNav from '@/components/BottomNav';

export default function Home() {
  const [tab, setTab] = useState<Tab>('home');
  const [cards, setCards] = useState<Card[]>([]);
  const [sortMode, setSortMode] = useState<SortMode>('value');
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

  function handleScanResult(q: string) {
    setSearchQuery(q);
    setTab('collection');
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black text-[#8E8E93]">
        Lade …
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black pb-20 text-white">
      {tab === 'home' && (
        <>
          <PortfolioHeader cards={cards} />
          <div className="px-5 pt-5 text-xs font-bold uppercase tracking-wider text-[#8E8E93]">
            {cards.length
              ? `${cards.length} ${cards.length === 1 ? 'Karte' : 'Karten'}`
              : 'Karten'}
          </div>
          <CollectionList
            cards={cards}
            sortMode={sortMode}
            onSort={setSortMode}
            withDelete={false}
            onDelete={handleDelete}
          />
        </>
      )}

      {tab === 'scan' && <CameraScanner onResult={handleScanResult} />}

      {tab === 'collection' && (
        <>
          <SearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            onAdd={handleAdd}
          />
          <div className="px-5 pt-4 text-xs font-bold uppercase tracking-wider text-[#8E8E93]">
            {cards.length ? `Sammlung · ${cards.length} Karten` : 'Sammlung'}
          </div>
          <CollectionList
            cards={cards}
            sortMode={sortMode}
            onSort={setSortMode}
            withDelete
            onDelete={handleDelete}
          />
        </>
      )}

      <BottomNav active={tab} onChange={setTab} />
    </div>
  );
}
