'use client';

import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ChevronRight, FolderPlus, Heart, Layers, Minus, Plus, Search, Trash2 } from 'lucide-react';
import {
  fmtEur,
  addDeckCard,
  createDeck,
  deleteDeck,
  getCollection,
  getDeck,
  getDecks,
  getMetaDecks,
  importDeck,
  importMetaDeck,
  shareDeck,
  removeDeckCard,
  renameDeck,
  updateDeckCard,
  wishlistMissingFromDeck,
  wantedMissingFromDeck,
  type DeckDetail,
  type DeckSummary,
  type MetaDeck,
} from '@/lib/api';
import type { Card, SearchResult } from '@/types';
import AddCardSheet from '@/components/AddCardSheet';
import useSwipeBack from '@/lib/useSwipeBack';

function langLabel(l?: string) {
  const k = (l || 'DE').toUpperCase();
  if (k === 'JA' || k === 'JP') return '🇯🇵';
  if (k === 'KO' || k === 'KR') return '🇰🇷';
  if (k.startsWith('ZH')) return '🇨🇳';
  if (k === 'EN') return '🇬🇧';
  return '🇩🇪';
}

export default function DeckBuilder({
  onBack,
  onOpenCard,
  onAdd,
}: {
  onBack: () => void;
  onOpenCard?: (collectionId: number) => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onAdd?: (r: SearchResult, opts?: any) => void;
}) {
  const [decks, setDecks] = useState<DeckSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState<DeckDetail | null>(null);
  const [newName, setNewName] = useState('');
  const [renaming, setRenaming] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [owned, setOwned] = useState<Card[] | null>(null);
  const [query, setQuery] = useState('');
  const [metaDecks, setMetaDecks] = useState<MetaDeck[]>([]);
  const [metaLoading, setMetaLoading] = useState(true);
  const [metaError, setMetaError] = useState('');
  const [openMeta, setOpenMeta] = useState<string | null>(null);
  const [previewMetaCard, setPreviewMetaCard] = useState<MetaDeck['cards'][number] | null>(null);
  const [wishAdded, setWishAdded] = useState<Record<string, boolean>>({});
  const swipeBack = useSwipeBack(() => {
    if (active) setActive(null);
    else onBack();
  });

  async function loadDecks() {
    setLoading(true);
    try {
      const r = await getDecks();
      setDecks(r.decks || []);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : 'Decks konnten nicht geladen werden');
    } finally {
      setLoading(false);
    }
  }

  async function loadMetaDecks() {
    setMetaLoading(true);
    setMetaError('');
    try {
      const r = await getMetaDecks();
      setMetaDecks(r.decks || []);
    } catch (e) {
      setMetaError(e instanceof Error ? e.message : 'Meta-Decks konnten nicht geladen werden');
    } finally {
      setMetaLoading(false);
    }
  }

  useEffect(() => {
    loadDecks();
    loadMetaDecks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function openDeck(id: number) {
    setBusy(true);
    setNotice('');
    try {
      const d = await getDeck(id);
      setActive(d);
      setRenaming(d.deck.name);
      setPickerOpen(false);
      setQuery('');
    } catch (e) {
      setNotice(e instanceof Error ? e.message : 'Deck konnte nicht geladen werden');
    } finally {
      setBusy(false);
    }
  }

  async function refreshActive() {
    if (!active) return;
    const d = await getDeck(active.deck.id);
    setActive(d);
  }

  async function addMissingToWishlist() {
    if (!active || busy) return;
    setBusy(true);
    setNotice('');
    try {
      const r = await wishlistMissingFromDeck(active.deck.id);
      setNotice(
        `${r.missing} fehlende ${r.missing === 1 ? 'Kopie' : 'Kopien'} auf der Wunschliste` +
          (r.added || r.updated ? ` (${r.added} neu, ${r.updated} ergänzt)` : ''),
      );
    } catch (e) {
      setNotice(e instanceof Error ? e.message : 'Wunschliste konnte nicht aktualisiert werden');
    } finally {
      setBusy(false);
    }
  }

  async function addMissingAsWanted() {
    if (!active || busy) return;
    setBusy(true);
    setNotice('');
    try {
      const r = await wantedMissingFromDeck(active.deck.id);
      setNotice(
        `${r.added} ${r.added === 1 ? 'Karte' : 'Karten'} als Gesucht eingestellt` +
          (r.skipped ? `, ${r.skipped} übersprungen` : '') +
          (r.limit_reached ? ' (Limit 25 offene Angebote erreicht)' : ''),
      );
    } catch (e) {
      setNotice(e instanceof Error ? e.message : 'Gesucht konnte nicht eingestellt werden');
    } finally {
      setBusy(false);
    }
  }

  async function copyDeckLink() {
    if (!active || busy) return;
    setBusy(true);
    setNotice('');
    try {
      const r = await shareDeck(active.deck.id);
      if (!r.ok || !r.token) throw new Error(r.error || 'Teilen fehlgeschlagen');
      const url = `${window.location.origin}/deck/${r.token}`;
      try {
        await navigator.clipboard.writeText(url);
        setNotice('Deck-Link kopiert');
      } catch {
        setNotice(`Deck-Link: ${url}`);
      }
    } catch (e) {
      setNotice(e instanceof Error ? e.message : 'Teilen fehlgeschlagen');
    } finally {
      setBusy(false);
    }
  }

  function exportDeck() {
    if (!active) return;
    const payload = {
      app: 'PokeScan',
      version: 1,
      name: active.deck.name,
      cards: active.cards.map((c) => ({
        name: c.name,
        set_name: c.set_name,
        number: c.number,
        card_id: c.card_id,
        image_url: c.image_url,
        language: c.language,
        condition: c.condition,
        grade: c.grade,
        variant: c.variant,
        quantity: c.quantity,
        collection_id: c.collection_id,
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pokecard-deck-${(active.deck.name || 'deck').replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice('Deck exportiert');
  }

  async function importDeckFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setNotice('');
    try {
      const parsed = JSON.parse(await file.text());
      const r = await importDeck(parsed);
      if (!r.ok) throw new Error(r.error || 'Import fehlgeschlagen');
      await loadDecks();
      if (r.id) await openDeck(r.id);
      setNotice(`Deck importiert (${r.cards || 0} Einträge)`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Deck konnte nicht importiert werden');
    } finally {
      setBusy(false);
    }
  }

  async function adoptMeta(m: MetaDeck) {
    setBusy(true);
    setNotice('');
    try {
      const r = await importMetaDeck(m.id);
      if (!r.ok) throw new Error(r.error || 'Meta-Deck konnte nicht übernommen werden');
      await loadDecks();
      if (r.id) await openDeck(r.id);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : 'Meta-Deck konnte nicht übernommen werden');
    } finally {
      setBusy(false);
    }
  }

  async function createNew() {
    const name = newName.trim() || 'Neues Deck';
    setBusy(true);
    try {
      const r = await createDeck(name);
      if (!r.ok) throw new Error(r.error || 'Deck konnte nicht erstellt werden');
      setNewName('');
      await loadDecks();
      if (r.id) await openDeck(r.id);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : 'Deck konnte nicht erstellt werden');
    } finally {
      setBusy(false);
    }
  }

  async function saveRename() {
    if (!active) return;
    const name = renaming.trim();
    if (!name || name === active.deck.name) return;
    setBusy(true);
    try {
      await renameDeck(active.deck.id, name);
      setActive({ ...active, deck: { ...active.deck, name } });
      await loadDecks();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : 'Umbenennen fehlgeschlagen');
    } finally {
      setBusy(false);
    }
  }

  async function removeDeck() {
    if (!active) return;
    if (!window.confirm(`Deck „${active.deck.name}“ wirklich löschen?`)) return;
    setBusy(true);
    try {
      await deleteDeck(active.deck.id);
      setActive(null);
      await loadDecks();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : 'Löschen fehlgeschlagen');
    } finally {
      setBusy(false);
    }
  }

  async function openPicker() {
    setPickerOpen(true);
    setNotice('');
    if (!owned) {
      try {
        const list = await getCollection();
        setOwned(list.filter((c) => !c.wishlist && (c.quantity || 0) > 0));
      } catch (e) {
        setNotice(e instanceof Error ? e.message : 'Sammlung konnte nicht geladen werden');
      }
    }
  }

  async function addCard(col: Card) {
    if (!active || busy) return;
    setBusy(true);
    try {
      await addDeckCard(active.deck.id, col.id, 1);
      await refreshActive();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : 'Karte konnte nicht hinzugefügt werden');
    } finally {
      setBusy(false);
    }
  }

  async function changeQty(rowId: number, qty: number) {
    if (!active || busy) return;
    setBusy(true);
    try {
      if (qty <= 0) await removeDeckCard(active.deck.id, rowId);
      else await updateDeckCard(active.deck.id, rowId, qty);
      await refreshActive();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : 'Menge konnte nicht geändert werden');
    } finally {
      setBusy(false);
    }
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (owned || [])
      .filter((c) => {
        if (!q) return true;
        return (
          (c.name || '').toLowerCase().includes(q) ||
          (c.name_en || '').toLowerCase().includes(q) ||
          (c.set_name || '').toLowerCase().includes(q) ||
          (c.number || '').toLowerCase().includes(q)
        );
      })
      .slice(0, 60);
  }, [owned, query]);

  function metaToSearch(c: MetaDeck['cards'][number]): SearchResult {
    return {
      id: c.card_id || c.name,
      name: c.name,
      set_name: c.set_name || '',
      number: c.number || '',
      price_eur: c.price_eur || 0,
      price_usd: c.price_usd || 0,
      avg7: c.avg7 || 0,
      avg30: c.avg30 || 0,
      image_url: c.image_url || '',
      price_de: c.price_de,
      price_en: c.price_en,
      price_normal: c.price_normal,
      price_holo: c.price_holo,
      price_reverse: c.price_reverse,
      rarity: c.rarity,
      lang: (c.language || 'EN').toLowerCase(),
    };
  }

  return (
    <div className="px-4 pb-28 pt-4" {...swipeBack}>
      <div className="mb-3 flex items-center gap-3">
        <button
          onClick={() => (active ? setActive(null) : onBack())}
          aria-label="Zurück"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-edge bg-surface text-foreground"
        >
          <ArrowLeft size={18} />
        </button>
        <div className="min-w-0">
          <h1 className="truncate text-[19px] font-extrabold tracking-tight">
            {active ? active.deck.name : 'Deckbau'}
          </h1>
          <p className="text-[11px] text-dim">
            {active ? 'Deck aus deiner Sammlung' : 'Decks aus deinen Karten bauen · 60-Karten-Check & Kopienlimit'}
          </p>
        </div>
      </div>

      {notice && (
        <div className="mb-3 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-[12px] font-semibold text-amber-200">
          {notice}
        </div>
      )}

      {!active ? (
        <>
          <div className="glass mb-4 flex flex-wrap gap-2 p-3">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') createNew();
              }}
              maxLength={80}
              placeholder="Name für neues Deck …"
              className="min-w-0 flex-1 rounded-xl border border-edge bg-surface px-3 py-2.5 text-[13px] outline-none placeholder:text-dim focus:border-primary/60"
            />
            <button
              onClick={createNew}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-[12px] font-extrabold text-background active:scale-95 disabled:opacity-50"
            >
              <FolderPlus size={15} /> Neues Deck
            </button>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-edge/70 bg-surface-light/70 px-3 py-2.5 text-[12px] font-extrabold text-dim">
              Importieren
              <input type="file" accept=".json,application/json" className="hidden" onChange={importDeckFile} disabled={busy} />
            </label>
          </div>

          <div className="mb-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-[14px] font-extrabold">Meta-Decks – aktuell</h2>
                <p className="text-[10px] text-dim">
                  Vorschläge aus deinen Karten: nach deinem Besitz sortiert · Standard-Meta (Limitless, DLR 2026)
                </p>
              </div>
            </div>
            {metaLoading ? (
              <div className="py-3 text-center text-[11px] text-dim">Lade Meta-Decks …</div>
            ) : metaError ? (
              <div className="rounded-xl border border-loss/30 bg-loss/10 p-3 text-[11px] text-loss">
                <div>{metaError}</div>
                <button
                  onClick={loadMetaDecks}
                  className="mt-2 rounded-full bg-white/10 px-3 py-1 text-[10px] font-bold text-foreground"
                >
                  Erneut versuchen
                </button>
              </div>
            ) : metaDecks.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/10 p-3 text-[11px] text-dim">
                Keine Meta-Decks verfügbar.
              </div>
            ) : (
              <div className="space-y-2">
                {metaDecks.map((m, idx) => {
                  const open = openMeta === m.id;
                  const missingList = m.cards.filter((c) => c.missing > 0);
                  const deckWord = m.name.toLowerCase().split(/[ (]/)[0];
                  const mainCard =
                    m.cards.find((c) => c.image_url && c.name && c.name.toLowerCase().includes(deckWord)) ||
                    m.cards.find((c) => c.image_url);
                  return (
                    <div
                      key={m.id}
                      className={`rounded-2xl border p-3.5 transition ${
                        open ? 'border-primary/40 bg-primary/[0.06]' : 'border-edge/80 bg-gradient-to-br from-white/[0.05] to-white/[0.02]'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="relative h-[86px] w-[62px] shrink-0 overflow-hidden rounded-xl border border-white/15 bg-surface shadow-[0_10px_22px_-14px_rgba(0,0,0,0.9)]">
                          {mainCard?.image_url ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img src={mainCard.image_url} alt={mainCard.name} loading="lazy" className="h-full w-full object-cover" />
                          ) : (
                            <span className="flex h-full w-full items-center justify-center text-primary"><Layers size={20} /></span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/5 text-[10px] font-extrabold text-dim">
                              {idx + 1}
                            </span>
                            <span className="truncate text-[14px] font-extrabold">{m.name}</span>
                            {m.share != null && (
                              <span className="rounded-full bg-sky-400/15 px-1.5 py-0.5 text-[9px] font-bold text-sky-300">
                                {m.share.toFixed(1)} % Meta
                              </span>
                            )}
                            {m.win_rate != null && (
                              <span className="rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300">
                                {m.win_rate.toFixed(1)} % WR
                              </span>
                            )}
                          </div>
                          <div className="mt-1 text-[10px] font-semibold text-dim">
                            {m.owned_cards}/{m.total} Karten vorhanden
                            {m.missing_cards > 0 ? ` · ${m.missing_cards} fehlen` : ' · komplett'}
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                            m.coverage >= 90
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : m.coverage >= 50
                                ? 'bg-amber-400/15 text-amber-300'
                                : 'bg-rose-500/15 text-rose-300'
                          }`}
                        >
                          {m.coverage} %
                        </span>
                      </div>
                      <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-black/25">
                        <div
                          className={`h-full rounded-full transition-all ${
                            m.coverage >= 90
                              ? 'bg-gradient-to-r from-emerald-400 to-teal-300'
                              : m.coverage >= 50
                                ? 'bg-gradient-to-r from-amber-400 to-yellow-300'
                                : 'bg-gradient-to-r from-rose-500 to-orange-400'
                          }`}
                          style={{ width: `${Math.max(4, m.coverage)}%` }}
                        />
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <button
                          onClick={() => adoptMeta(m)}
                          disabled={busy}
                          className="rounded-full bg-primary px-3 py-1.5 text-[11px] font-extrabold text-background active:scale-95 disabled:opacity-50"
                        >
                          Als Deck übernehmen
                        </button>
                        <button
                          onClick={() => setOpenMeta(open ? null : m.id)}
                          className="rounded-full bg-white/5 px-3 py-1.5 text-[11px] font-bold text-dim"
                        >
                          {open ? 'Liste ausblenden' : 'Kartenliste anzeigen'}
                        </button>
                        {missingList.length > 0 && (
                          <span className="truncate text-[10px] text-amber-300/90">
                            fehlt: {missingList.slice(0, 3).map((c) => `${c.name} (${c.missing}×)`).join(', ')}
                            {missingList.length > 3 ? ' …' : ''}
                          </span>
                        )}
                      </div>
                      {open && (
                        <div className="mt-3 border-t border-edge/70 pt-3">
                          <div className="mb-2 flex items-center justify-between gap-2 text-[10px] font-bold text-dim">
                            <span>{m.total} Karten · {m.cards.length} Einträge</span>
                            <span>{m.owned_cards}/{m.total} in deiner Sammlung</span>
                          </div>
                          <div className="max-h-[420px] space-y-3 overscroll-y-contain overflow-y-auto pr-1">
                            {(() => {
                              const groups: Record<string, typeof m.cards> = {};
                              for (const c of m.cards) {
                                const raw = (c.category || '').toLowerCase();
                                const label = raw.includes('energy') || raw.includes('energie') || /energy|energie/i.test(c.name)
                                  ? 'Energie'
                                  : raw.includes('trainer')
                                    ? 'Trainer'
                                    : raw.includes('pok')
                                      ? 'Pokémon'
                                      : 'Sonstige';
                                (groups[label] ||= []).push(c);
                              }
                              return ['Pokémon', 'Trainer', 'Energie', 'Sonstige']
                                .filter((k) => groups[k]?.length)
                                .map((label) => (
                                  <div key={label}>
                                    <div className="mb-1.5 flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-wider text-dim">
                                      <span>{label}</span>
                                      <span className="rounded-full bg-white/5 px-1.5 py-0.5 text-[9px] font-bold normal-case tracking-normal">
                                        {groups[label].reduce((n, c) => n + (c.count || 0), 0)}
                                      </span>
                                      <span className="h-px flex-1 bg-edge/60" />
                                    </div>
                                    <div className="space-y-1.5">
                                      {groups[label].map((c, i) => (
                                        <div
                                          key={`${c.name}-${i}`}
                                          role="button"
                                          tabIndex={0}
                                          onClick={() => {
                                            if (c.collection_id && c.owned > 0 && onOpenCard) {
                                              onOpenCard(c.collection_id);
                                            } else if (onAdd) {
                                              setPreviewMetaCard(c);
                                            }
                                          }}
                                          onKeyDown={(e) => {
                                            if (e.key === 'Enter' || e.key === ' ') {
                                              e.preventDefault();
                                              if (c.collection_id && c.owned > 0 && onOpenCard) onOpenCard(c.collection_id);
                                              else if (onAdd) setPreviewMetaCard(c);
                                            }
                                          }}
                                          title={
                                            c.collection_id && c.owned > 0 && onOpenCard
                                              ? 'In deiner Sammlung öffnen'
                                              : onAdd
                                                ? 'Karte ansehen / zur Sammlung hinzufügen'
                                                : 'Nicht in deiner Sammlung'
                                          }
                                          className={`flex w-full items-center gap-2.5 rounded-xl border border-edge/70 bg-background/40 p-2 text-left transition ${
                                            (c.collection_id && c.owned > 0 && onOpenCard) || onAdd
                                              ? 'cursor-pointer hover:border-primary/50 hover:bg-primary/[0.06] active:scale-[0.99]'
                                              : 'cursor-default opacity-90'
                                          }`}
                                        >
                                          {c.image_url ? (
                                            // eslint-disable-next-line @next/next/no-img-element
                                            <img
                                              src={c.image_url}
                                              alt={c.name}
                                              loading="lazy"
                                              className="h-14 w-10 shrink-0 rounded-md border border-white/10 object-cover"
                                            />
                                          ) : (
                                            <span className="flex h-14 w-10 shrink-0 items-center justify-center rounded-md bg-white/5 text-[8px] text-dim">
                                              Karte
                                            </span>
                                          )}
                                          <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-1.5">
                                              <span className="rounded-md bg-primary/15 px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums text-primary">
                                                {c.count}×
                                              </span>
                                              <span className="truncate text-[12px] font-extrabold">{c.name}</span>
                                            </div>
                                            <div className="mt-0.5 truncate text-[10px] text-dim">
                                              {c.set_name || c.set_code}
                                              {c.number ? ` · ${c.set_code ? `${c.set_code}-` : '#'}${c.number}` : ''}
                                            </div>
                                            <div
                                              className={`mt-0.5 text-[10px] font-bold ${
                                                c.missing > 0 ? 'text-amber-300' : 'text-emerald-300'
                                              }`}
                                            >
                                              {c.owned > 0 ? `${c.owned} im Besitz` : 'nicht im Besitz'}
                                              {c.missing > 0 ? ` · ${c.missing} fehlen` : ' · vorhanden'}
                                            </div>
                                          </div>
                                          <span
                                            className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-extrabold ${
                                              c.missing > 0
                                                ? 'bg-amber-400/15 text-amber-300'
                                                : 'bg-emerald-500/15 text-emerald-300'
                                            }`}
                                          >
                                            {c.missing > 0 ? `${c.missing} fehlt` : '✓'}
                                          </span>
                                          {c.missing > 0 && onAdd && (
                                            <button
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                const key = `${m.id}-${c.name}-${i}`;
                                                onAdd(metaToSearch(c), {
                                                  wishlist: true,
                                                  quantity: Math.max(1, c.missing || c.count || 1),
                                                  language: (c.language || 'EN').toUpperCase(),
                                                });
                                                setWishAdded((prev) => ({ ...prev, [key]: true }));
                                                setNotice(
                                                  `${c.name}: ${Math.max(1, c.missing || c.count || 1)}× auf die Wunschliste gesetzt`,
                                                );
                                              }}
                                              aria-label="Auf die Wunschliste"
                                              title="Fehlende Kopien auf die Wunschliste"
                                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-edge/70 transition active:scale-90 ${
                                                wishAdded[`${m.id}-${c.name}-${i}`]
                                                  ? 'bg-red-500/15 text-red-500'
                                                  : 'bg-white/5 text-dim hover:text-red-400'
                                              }`}
                                            >
                                              <Heart
                                                size={13}
                                                className={
                                                  wishAdded[`${m.id}-${c.name}-${i}`] ? 'fill-red-500 text-red-500' : ''
                                                }
                                              />
                                            </button>
                                          )}
                                          {((c.collection_id && c.owned > 0 && onOpenCard) || onAdd) && (
                                            <span className="shrink-0 text-[12px] font-bold text-primary">›</span>
                                          )}
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                ));
                            })()}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <h2 className="mb-2 text-[14px] font-extrabold">Meine Decks</h2>
          {loading ? (
            <div className="p-5 text-center text-[12px] text-dim">Lade Decks …</div>
          ) : decks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/15 p-6 text-center text-[12px] text-dim">
              Noch keine Decks. Erstelle dein erstes Deck und füge Karten aus deiner Sammlung hinzu.
            </div>
          ) : (
            <div className="space-y-2.5">
              {decks.map((d) => (
                <button
                  key={d.id}
                  onClick={() => openDeck(d.id)}
                  className="group relative w-full overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-primary/10 via-surface to-surface p-3 text-left shadow-[0_14px_30px_-22px_rgba(0,0,0,0.9)] transition hover:border-primary/40 active:scale-[0.99]"
                >
                  <div aria-hidden className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-primary/20 blur-3xl" />
                  <div className="relative flex items-center gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary/35 bg-primary/15 text-primary">
                      <Layers size={19} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="truncate text-[13px] font-extrabold">{d.name}</div>
                        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${d.cards === 60 ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-400/15 text-amber-300'}`}>
                          {d.cards}/60
                        </span>
                      </div>
                      <div className="mt-0.5 text-[10px] text-foreground/55">{d.cards} Karten · {d.unique_cards} verschiedene</div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-background/70">
                        <div className="h-full rounded-full bg-gradient-to-r from-primary/70 to-primary transition-all" style={{ width: `${Math.min(100, (d.cards / 60) * 100)}%` }} />
                      </div>
                    </div>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary transition group-hover:bg-primary group-hover:text-background"><ChevronRight size={16} /></span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </>
      ) : (
        <>
          <div className="relative mb-3 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-primary/20 via-surface to-surface p-4 shadow-[0_20px_45px_-30px_rgba(0,0,0,0.95)]">
            <div aria-hidden className="pointer-events-none absolute -right-8 -top-12 h-36 w-36 rounded-full bg-primary/25 blur-3xl" />
            <div className="relative flex flex-wrap items-center gap-2">
              <input
                value={renaming}
                onChange={(e) => setRenaming(e.target.value)}
                onBlur={saveRename}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                }}
                maxLength={80}
                className="min-w-0 flex-1 rounded-xl border border-white/15 bg-background/50 px-3 py-2 text-[15px] font-extrabold outline-none backdrop-blur focus:border-primary/60"
              />
              <span className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold ${active.total === 60 ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-400/15 text-amber-300'}`}>
                {active.total}/60
              </span>
              <button onClick={copyDeckLink} disabled={busy} className="rounded-full bg-primary px-2.5 py-1 text-[9px] font-extrabold text-background shadow disabled:opacity-50">Teilen</button>
              <button onClick={exportDeck} disabled={busy} className="rounded-full border border-white/15 bg-background/50 px-2.5 py-1 text-[9px] font-bold text-foreground/75 backdrop-blur disabled:opacity-50">Export</button>
              <button
                onClick={removeDeck}
                disabled={busy}
                aria-label="Deck löschen"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-loss/15 text-loss disabled:opacity-50"
              >
                <Trash2 size={15} />
              </button>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-background/70">
                <div className="h-full rounded-full bg-gradient-to-r from-primary/70 to-primary transition-all" style={{ width: `${Math.min(100, (active.total / 60) * 100)}%` }} />
              </div>
            </div>
          </div>

          {(() => {
            const isEnergy = (n: string) => /energy|energie|énergie|エネルギー|能量|에너지/i.test(n || '');
            const energy = active.legality ? active.legality.energy : active.cards.filter((c) => isEnergy(c.name)).reduce((n, c) => n + c.quantity, 0);
            const other = active.total - energy;
            return (
              <div className="mb-3 flex flex-wrap gap-1.5 text-[10px] font-bold">
                {active.legality && (
                  <>
                    <span className="rounded-full bg-white/5 px-2 py-1 text-dim">
                      Pokémon {active.legality.pokemon} · Basis {active.legality.basic_pokemon}
                    </span>
                    <span className="rounded-full bg-white/5 px-2 py-1 text-dim">Trainer {active.legality.trainer}</span>
                  </>
                )}
                <span className="rounded-full bg-white/5 px-2 py-1 text-dim">Energie {energy}</span>
                {!active.legality && <span className="rounded-full bg-white/5 px-2 py-1 text-dim">Andere {other}</span>}
                <span className="rounded-full bg-white/5 px-2 py-1 text-dim">Fehlend {active.missing_total}</span>
                {(active.missing_cost || 0) > 0 && (
                  <span className="rounded-full bg-amber-400/10 px-2 py-1 text-amber-300">
                    Fehlend ca. {fmtEur(active.missing_cost || 0)}
                  </span>
                )}
              </div>
            );
          })()}

          {active.warnings.length > 0 && (
            <div className="mb-3 space-y-1 rounded-2xl border border-amber-400/25 bg-amber-400/10 p-3">
              {active.warnings.map((w) => (
                <div key={w} className="text-[11px] font-semibold text-amber-200">
                  ⚠ {w}
                </div>
              ))}
            </div>
          )}

          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[12px] font-bold text-dim">
              {active.cards.length} Einträge · {active.missing_total > 0 ? `${active.missing_total} fehlen` : 'alle Kopien vorhanden'}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {active.missing_total > 0 && (
                <>
                  <button
                    onClick={addMissingToWishlist}
                    disabled={busy}
                    className="rounded-full border border-sky-400/35 bg-sky-400/10 px-3 py-2 text-[11px] font-extrabold text-sky-300 active:scale-95 disabled:opacity-50"
                  >
                    Fehlende auf Wunschliste
                  </button>
                  <button
                    onClick={addMissingAsWanted}
                    disabled={busy}
                    className="rounded-full border border-emerald-400/35 bg-emerald-400/10 px-3 py-2 text-[11px] font-extrabold text-emerald-300 active:scale-95 disabled:opacity-50"
                  >
                    Fehlende als Gesucht
                  </button>
                </>
              )}
              <button
                onClick={() => (pickerOpen ? setPickerOpen(false) : openPicker())}
              className="inline-flex items-center gap-1.5 rounded-full bg-primary/15 px-3 py-2 text-[12px] font-extrabold text-primary active:scale-95"
            >
              <Plus size={14} /> Karte hinzufügen
              </button>
            </div>
          </div>

          {pickerOpen && (
            <div className="mb-3 rounded-2xl border border-primary/25 bg-surface/80 p-3">
              <div className="mb-2 flex items-center gap-2 rounded-xl border border-edge bg-surface px-3 py-2">
                <Search size={14} className="shrink-0 text-dim" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Aus Sammlung suchen (Name, Set, Nummer) …"
                  className="min-w-0 flex-1 bg-transparent text-[12px] outline-none placeholder:text-dim"
                />
              </div>
              {!owned ? (
                <div className="py-4 text-center text-[11px] text-dim">Lade Sammlung …</div>
              ) : filtered.length === 0 ? (
                <div className="py-4 text-center text-[11px] text-dim">Keine passenden Karten in deiner Sammlung.</div>
              ) : (
                <div className="max-h-72 space-y-1.5 overscroll-y-contain overflow-y-auto pr-1">
                  {filtered.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => addCard(c)}
                      disabled={busy}
                      className="flex w-full items-center gap-2.5 rounded-xl border border-edge/70 bg-white/[0.03] p-2 text-left transition active:scale-[0.99] disabled:opacity-50"
                    >
                      {c.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={c.image_url}
                          alt={c.name}
                          loading="lazy"
                          className="h-14 w-10 shrink-0 rounded-md object-cover"
                        />
                      ) : (
                        <span className="flex h-14 w-10 shrink-0 items-center justify-center rounded-md bg-white/5 text-[8px] text-dim">
                          Karte
                        </span>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[12px] font-extrabold">{c.name}</span>
                        <span className="block truncate text-[10px] text-dim">
                          {c.set_name} · #{c.number} · {langLabel(c.language)} {c.condition}
                          {c.grade ? ` · ${c.grade}` : ''}
                        </span>
                        <span className="block text-[10px] font-bold text-primary">
                          {c.quantity}× im Besitz
                        </span>
                      </span>
                      <Plus size={15} className="shrink-0 text-primary" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {active.cards.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/15 p-6 text-center text-[12px] text-dim">
              Noch keine Karten im Deck. Füge Karten aus deiner Sammlung hinzu.
            </div>
          ) : (
            <div className="space-y-2">
              {active.cards.map((c) => (
                <div
                  key={c.id}
                  onClick={() => {
                    if (c.collection_id && onOpenCard) onOpenCard(c.collection_id);
                  }}
                  className={`glass flex items-center gap-3 p-2.5 ${
                    c.collection_id && onOpenCard ? 'cursor-pointer active:scale-[0.99]' : ''
                  }`}
                >
                  {c.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={c.image_url}
                      alt={c.name}
                      loading="lazy"
                      className="h-16 w-11 shrink-0 rounded-md border border-white/10 object-cover"
                    />
                  ) : (
                    <span className="flex h-16 w-11 shrink-0 items-center justify-center rounded-md bg-white/5 text-[8px] text-dim">
                      Karte
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-extrabold">{c.name}</div>
                    <div className="truncate text-[10px] text-dim">
                      {c.set_name} · #{c.number} · {langLabel(c.language)} {c.condition}
                      {c.grade ? ` · ${c.grade}` : ''}
                    </div>
                    <div className={`mt-0.5 text-[10px] font-bold ${c.missing > 0 ? 'text-amber-300' : 'text-dim'}`}>
                      {c.owned_qty} im Besitz{c.missing > 0 ? ` · ${c.missing} fehlen` : ''}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => changeQty(c.id, c.quantity - 1)}
                      disabled={busy}
                      aria-label="Weniger"
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-white/5 text-foreground disabled:opacity-40"
                    >
                      <Minus size={14} />
                    </button>
                    <span className="w-6 text-center text-[13px] font-extrabold tabular-nums">{c.quantity}</span>
                    <button
                      onClick={() => changeQty(c.id, c.quantity + 1)}
                      disabled={busy}
                      aria-label="Mehr"
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-white/5 text-foreground disabled:opacity-40"
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
      {previewMetaCard && (
        <AddCardSheet
          card={{
            id: previewMetaCard.card_id || previewMetaCard.name,
            name: previewMetaCard.name,
            set_name: previewMetaCard.set_name || '',
            number: previewMetaCard.number || '',
            price_eur: previewMetaCard.price_eur || 0,
            price_usd: previewMetaCard.price_usd || 0,
            avg7: previewMetaCard.avg7 || 0,
            avg30: previewMetaCard.avg30 || 0,
            image_url: previewMetaCard.image_url || '',
            price_de: previewMetaCard.price_de,
            price_en: previewMetaCard.price_en,
            price_normal: previewMetaCard.price_normal,
            price_holo: previewMetaCard.price_holo,
            price_reverse: previewMetaCard.price_reverse,
            rarity: previewMetaCard.rarity,
            lang: (previewMetaCard.language || 'EN').toLowerCase(),
          }}
          mode="add"
          onClose={() => setPreviewMetaCard(null)}
          onConfirm={(opts) => {
            const c = previewMetaCard;
            setPreviewMetaCard(null);
            onAdd?.(
              {
                id: c.card_id || c.name,
                name: c.name,
                set_name: c.set_name || '',
                number: c.number || '',
                price_eur: c.price_eur || 0,
                price_usd: c.price_usd || 0,
                avg7: c.avg7 || 0,
                avg30: c.avg30 || 0,
                image_url: c.image_url || '',
                lang: (c.language || 'EN').toLowerCase(),
              },
              opts,
            );
          }}
        />
      )}
    </div>
  );
}
