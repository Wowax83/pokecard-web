'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  Info,
  MessageCircle,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { Card, SearchResult } from '@/types';
import PokeLogo from '@/components/PokeLogo';
import { useLanguage } from '@/lib/i18n';
import { useScrollLock } from '@/lib/useScrollLock';
import useSwipeBack from '@/lib/useSwipeBack';
import {
  createTradeOffer,
  deleteTradeOffer,
  effectiveValue,
  fmtEur,
  getCollection,
  getTradeOffers,
  getTradeThread,
  getTradeThreads,
  searchCards,
  sendTradeMessage,
  markTradeDone,
  rateTrade,
  updateTradeShipping,
  blockTradeUser,
  unblockTradeUser,
  reportTradeUser,
  tradeInterest,
  TradeOffer,
  TradeThread,
  TradeThreadDetail,
  updateTradeOffer,
} from '@/lib/api';

function flag(l?: string): string {
  const k = (l || 'DE').toUpperCase();
  if (k === 'DE') return '🇩🇪';
  if (k === 'EN') return '🇬🇧';
  if (k === 'JA' || k === 'JP') return '🇯🇵';
  if (k === 'KO' || k === 'KR') return '🇰🇷';
  if (k === 'ZH-CN' || k === 'CN') return '🇨🇳';
  if (k === 'ZH-TW' || k === 'TW') return '🇹🇼';
  return '';
}

function srToCard(r: SearchResult): Card {
  const extra = r as SearchResult & { language?: string; lang?: string };
  return {
    id: 0,
    name: r.name || '',
    set_name: r.set_name || '',
    number: r.number || '',
    price_eur: r.price_eur || 0,
    price_usd: r.price_usd || 0,
    avg7: r.avg7 || 0,
    avg30: r.avg30 || 0,
    image_url: r.image_url || '',
    card_id: r.id,
    grade: '',
    manual_price: 0,
    quantity: 1,
    language: extra.language || (extra.lang === 'en' ? 'EN' : 'DE'),
    condition: 'NM',
    added_at: '',
  } as Card;
}

export default function TradeBrowser({
  onBack,
  initialCardId,
  initialThreadId,
  initialTab = 'market',
  initialWantedCard,
}: {
  onBack: () => void;
  initialCardId?: string;
  initialThreadId?: number;
  initialTab?: 'market' | 'mine' | 'chats';
  initialWantedCard?: {
    card_id?: string;
    name: string;
    set_name?: string;
    number?: string;
    image_url?: string;
    language?: string;
  } | null;
}) {
  const { tr } = useLanguage();
  // Hintergrund-Seite sperren: nur die Tauschbörse selbst scrollt
  useScrollLock();
  const [tab, setTab] = useState<'market' | 'mine' | 'chats'>(initialTab);
  const [offers, setOffers] = useState<TradeOffer[]>([]);
  const [threads, setThreads] = useState<TradeThread[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [thread, setThread] = useState<TradeThreadDetail | null>(null);
  const swipeBack = useSwipeBack(() => {
    if (thread) {
      setThread(null);
      load();
    } else {
      onBack();
    }
  });
  const [chatText, setChatText] = useState('');
  const [ratingStars, setRatingStars] = useState(5);
  const [ratingComment, setRatingComment] = useState('');
  const [tradeActionResult, setTradeActionResult] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState(tr(tr("Betrug")));
  const [reportNote, setReportNote] = useState('');
  const [sending, setSending] = useState(false);

  // „Karte anbieten“
  const [pickerOpen, setPickerOpen] = useState(false);
  const [myCards, setMyCards] = useState<Card[] | null>(null);
  const [pickerQuery, setPickerQuery] = useState('');
  const [note, setNote] = useState('');
  const [expiresDays, setExpiresDays] = useState(14);
  const [picked, setPicked] = useState<Card | null>(null);
  const [creating, setCreating] = useState(false);
  const [wants, setWants] = useState<{ card_id?: string; name: string }[]>([]);
  const [wantQuery, setWantQuery] = useState('');
  const [wantResults, setWantResults] = useState<SearchResult[]>([]);
  const [editingOffer, setEditingOffer] = useState<TradeOffer | null>(null);
  const [pickerMode, setPickerMode] = useState<'offer' | 'wanted'>('offer');
  const [searchPickResults, setSearchPickResults] = useState<SearchResult[]>([]);
  const [kindFilter, setKindFilter] = useState<'all' | 'offer' | 'wanted'>('all');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [o, t] = await Promise.all([
        getTradeOffers(initialCardId),
        getTradeThreads(),
      ]);
      setOffers(o.offers || []);
      setThreads(t.threads || []);
    } catch (e) {
      setMsg((e as Error).message || 'Laden fehlgeschlagen');
    } finally {
      setLoading(false);
    }
  }, [initialCardId]);

  useEffect(() => {
    load();
  }, [load]);

  // Aus der Wunschliste geöffnet: Gesucht für diese Karte vorbereiten
  useEffect(() => {
    if (!initialWantedCard) return;
    const c = initialWantedCard;
    setPickerMode('wanted');
    setPicked({
      id: 0,
      name: c.name,
      set_name: c.set_name || '',
      number: c.number || '',
      price_eur: 0,
      price_usd: 0,
      avg7: 0,
      avg30: 0,
      image_url: c.image_url || '',
      card_id: c.card_id || '',
      grade: '',
      manual_price: 0,
      quantity: 1,
      language: c.language || 'DE',
      condition: 'NM',
      added_at: '',
    } as Card);
    setNote('');
    setExpiresDays(14);
    setWants([]);
    setEditingOffer(null);
    setPickerOpen(true);
    setTab('mine');
    if (!myCards) {
      getCollection()
        .then((list) => setMyCards(list))
        .catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialWantedCard]);

  // Aus Push-Benachrichtigung geöffnet: direkt in den Chat springen
  useEffect(() => {
    if (!initialThreadId) return;
    let alive = true;
    getTradeThread(initialThreadId)
      .then((d) => {
        if (alive) setThread(d);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [initialThreadId]);

  useEffect(() => {
    const q = wantQuery.trim();
    if (q.length < 2) {
      setWantResults([]);
      return;
    }
    let alive = true;
    const timer = setTimeout(() => {
      searchCards(q)
        .then((r) => {
          if (alive) setWantResults((r || []).slice(0, 8));
        })
        .catch(() => {});
    }, 280);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [wantQuery]);

  useEffect(() => {
    if (!pickerOpen || pickerMode !== 'wanted') return;
    const q = pickerQuery.trim();
    if (q.length < 2) {
      setSearchPickResults([]);
      return;
    }
    let alive = true;
    const timer = setTimeout(() => {
      searchCards(q)
        .then((r) => {
          if (alive) setSearchPickResults((r || []).slice(0, 30));
        })
        .catch(() => {});
    }, 280);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [pickerQuery, pickerOpen, pickerMode]);

  const wishlistCardsPick = useMemo(() => {
    if (!myCards) return [];
    const q = pickerQuery.trim().toLowerCase();
    return myCards
      .filter((c) => c.wishlist)
      .filter(
        (c) =>
          !q ||
          (c.name || '').toLowerCase().includes(q) ||
          (c.set_name || '').toLowerCase().includes(q) ||
          (c.number || '').toLowerCase().includes(q),
      )
      .slice(0, 60);
  }, [myCards, pickerQuery]);

  const ownOfferChoices = useMemo(() => {
    if (!myCards) return [];
    return myCards
      .filter((c) => !c.wishlist)
      .sort((a, b) => effectiveValue(b) - effectiveValue(a))
      .slice(0, 12);
  }, [myCards]);

  const wishlistWants = useMemo(() => {
    const seen = new Set<string>();
    const out: { card_id?: string; name: string }[] = [];
    for (const c of myCards || []) {
      if (!c.wishlist) continue;
      const key = c.card_id || c.name;
      if (!key || seen.has(key)) continue;
      seen.add(key);
      out.push({ card_id: c.card_id || '', name: c.name });
    }
    return out.slice(0, 12);
  }, [myCards]);

  const myOffers = useMemo(() => offers.filter((o) => o.mine), [offers]);
  const marketOffers = useMemo(
    () =>
      offers.filter(
        (o) => !o.mine && (kindFilter === 'all' || (o.kind || 'offer') === kindFilter),
      ),
    [offers, kindFilter],
  );
  const unreadTotal = useMemo(() => threads.reduce((n, t) => n + (t.unread || 0), 0), [threads]);

  async function openChat(threadId: number) {
    try {
      const d = await getTradeThread(threadId);
      setThread(d);
      setChatText('');
      setThreads((prev) => prev.map((t) => (t.id === threadId ? { ...t, unread: 0 } : t)));
    } catch (e) {
      setMsg((e as Error).message || 'Chat konnte nicht geladen werden');
    }
  }

  async function startChat(o: TradeOffer) {
    try {
      const r = await tradeInterest(o.id);
      if (r.thread_id) await openChat(r.thread_id);
      load();
    } catch (e) {
      setMsg((e as Error).message || 'Chat konnte nicht gestartet werden');
    }
  }

  async function sendMessage() {
    if (!thread || !chatText.trim() || sending) return;
    setSending(true);
    try {
      await sendTradeMessage(thread.thread.id, chatText.trim());
      setChatText('');
      const d = await getTradeThread(thread.thread.id);
      setThread(d);
    } catch (e) {
      setMsg((e as Error).message || 'Senden fehlgeschlagen');
    } finally {
      setSending(false);
    }
  }

  async function openPicker(mode: 'offer' | 'wanted' = 'offer') {
    setPickerMode(mode);
    setPickerOpen(true);
    setPicked(null);
    setNote('');
    setExpiresDays(14);
    setWants([]);
    setWantQuery('');
    setWantResults([]);
    setEditingOffer(null);
    setPickerQuery('');
    if (!myCards) {
      try {
        const list = await getCollection();
        setMyCards(list);
      } catch {
        setMsg('Sammlung konnte nicht geladen werden');
        setPickerOpen(false);
      }
    }
  }

  function editOffer(o: TradeOffer) {
    setPickerMode(o.kind === 'wanted' ? 'wanted' : 'offer');
    setEditingOffer(o);
    setPicked({
      id: 0,
      name: o.name,
      set_name: o.set_name,
      number: o.number,
      price_eur: 0,
      price_usd: 0,
      avg7: 0,
      avg30: 0,
      image_url: o.image_url,
      card_id: o.card_id,
      grade: '',
      manual_price: 0,
      quantity: 1,
      language: o.language,
      condition: o.condition,
      added_at: '',
    } as Card);
    setNote(o.note || '');
    setExpiresDays(() => {
      if (!o.expires_at) return 0;
      const days = Math.ceil((new Date(o.expires_at).getTime() - Date.now()) / 86400000);
      return Math.max(1, Math.min(365, days));
    });
    setWants(o.wants || []);
    setWantQuery('');
    setWantResults([]);
    setPickerOpen(true);
  }

  async function submitOffer() {
    if (!picked || creating) return;
    setCreating(true);
    try {
      if (editingOffer) {
        await updateTradeOffer(editingOffer.id, { note: note.trim(), wants, expires_days: expiresDays });
        setPickerOpen(false);
        setEditingOffer(null);
        setTab('mine');
        await load();
      } else {
        const r = await createTradeOffer({
          card_id: picked.card_id,
          name: picked.name,
          set_name: picked.set_name,
          number: picked.number,
          image_url: picked.image_url,
          language: picked.language || 'DE',
          condition: picked.condition || 'NM',
          quantity: 1,
          note: note.trim(),
          wants,
          kind: pickerMode === 'wanted' ? 'wanted' : 'offer',
          expires_days: expiresDays,
        });
        if (!r.ok) {
          setMsg(r.error || 'Angebot konnte nicht erstellt werden');
        } else {
          setPickerOpen(false);
          setTab('mine');
          await load();
        }
      }
    } catch (e) {
      setMsg((e as Error).message || 'Angebot konnte nicht erstellt werden');
    } finally {
      setCreating(false);
    }
  }

  const visibleCards = useMemo(() => {
    if (!myCards) return [];
    const q = pickerQuery.trim().toLowerCase();
    const own = myCards.filter((c) => !c.wishlist);
    const base = q
      ? own.filter(
          (c) =>
            (c.name || '').toLowerCase().includes(q) ||
            (c.set_name || '').toLowerCase().includes(q) ||
            (c.number || '').toLowerCase().includes(q),
        )
      : [...own].sort((a, b) => effectiveValue(b) - effectiveValue(a));
    return base.slice(0, 60);
  }, [myCards, pickerQuery]);


  async function markDone() {
    if (!thread || tradeActionResult) return;
    setTradeActionResult(true);
    try {
      await markTradeDone(thread.thread.id);
      const d = await getTradeThread(thread.thread.id);
      setThread(d);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Aktion fehlgeschlagen');
    } finally {
      setTradeActionResult(false);
    }
  }

  async function toggleBlock() {
    if (!thread || tradeActionResult) return;
    setTradeActionResult(true);
    try {
      if (thread.thread.blocked_by_me) await unblockTradeUser(thread.thread.id);
      else await blockTradeUser(thread.thread.id);
      setThread(await getTradeThread(thread.thread.id));
      setMsg(thread.thread.blocked_by_me ? 'Blockierung aufgehoben' : 'Nutzer blockiert');
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Aktion fehlgeschlagen');
    } finally {
      setTradeActionResult(false);
    }
  }

  async function sendReport() {
    if (!thread || tradeActionResult) return;
    setTradeActionResult(true);
    try {
      await reportTradeUser(thread.thread.id, reportReason, reportNote.trim());
      setReportOpen(false);
      setReportNote('');
      setMsg('Meldung gesendet – danke');
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Meldung fehlgeschlagen');
    } finally {
      setTradeActionResult(false);
    }
  }

  async function setShipping(status: 'pending' | 'shipped' | 'received' | 'completed') {
    if (!thread || tradeActionResult) return;
    setTradeActionResult(true);
    try {
      await updateTradeShipping(thread.thread.id, status);
      setThread(await getTradeThread(thread.thread.id));
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Versandstatus konnte nicht gesetzt werden');
    } finally {
      setTradeActionResult(false);
    }
  }

  async function submitRating() {
    if (!thread || tradeActionResult) return;
    setTradeActionResult(true);
    try {
      await rateTrade(thread.thread.id, ratingStars, ratingComment.trim());
      const d = await getTradeThread(thread.thread.id);
      setThread(d);
      setRatingComment('');
      setMsg('Bewertung gespeichert');
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Bewertung fehlgeschlagen');
    } finally {
      setTradeActionResult(false);
    }
  }


  return (
    <div className="fixed inset-0 z-50 overscroll-y-contain overflow-y-auto bg-[#050a14]/97 pb-10 backdrop-blur-xl" {...swipeBack}>
      {/* Kopf */}
      <div className="sticky top-0 z-10 border-b border-white/5 bg-[#050a14]/80 px-4 pb-2 pt-3 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          {thread ? (
            <button
              onClick={() => {
                setThread(null);
                load();
              }}
              aria-label={tr("Zurück")}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-foreground"
            >
              <ArrowLeft size={17} />
            </button>
          ) : (
            <button
              onClick={onBack}
              aria-label={tr("Zurück")}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-foreground"
            >
              <ArrowLeft size={17} />
            </button>
          )}
          <div className="flex items-center gap-2.5">
            <PokeLogo size={38} />
            <div>
              <div className="bg-gradient-to-r from-primary via-emerald-300 to-sky-400 bg-clip-text text-[19px] font-black leading-none tracking-tight text-transparent">
                Tauschbörse
              </div>
              <div className="mt-0.5 text-[8px] font-bold uppercase tracking-[0.28em] text-dim">
                Tauschen · Chatten
              </div>
            </div>
          </div>
          <button
            onClick={load}
            aria-label={tr("Aktualisieren")}
            className="ml-auto flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-dim"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>

        {!thread && (
          <div className="mt-3 flex gap-1 rounded-full border border-white/10 bg-white/5 p-1">
            {(
              [
                ['market', `Marktplatz${marketOffers.length ? ` · ${marketOffers.length}` : ''}`],
                ['mine', `Meine Angebote${myOffers.length ? ` · ${myOffers.length}` : ''}`],
                ['chats', `Nachrichten${unreadTotal ? ` · ${unreadTotal}` : ''}`],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`flex-1 rounded-full px-2 py-1.5 text-[11px] font-bold transition ${
                  tab === id ? 'bg-primary text-background shadow-[0_4px_14px_-6px_var(--primary)]' : 'text-dim'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>

      {msg && (
        <div className="mx-4 mt-3 flex items-center gap-2 rounded-2xl border border-primary/25 bg-primary/10 px-3 py-2 text-[11px] font-semibold text-primary">
          <Info size={14} className="shrink-0" />
          <span className="flex-1">{msg}</span>
          <button onClick={() => setMsg('')} aria-label={tr("Schließen")}>
            <X size={13} />
          </button>
        </div>
      )}

      {/* Chat-Ansicht */}
      {thread ? (
        <div className="px-4 pt-4">
          <div className="glass flex items-center gap-3 p-3">
            {thread.thread.image_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={thread.thread.image_url}
                alt={thread.thread.name}
                className="h-16 w-12 rounded-lg border border-white/10 object-cover"
              />
            ) : (
              <span className="flex h-16 w-12 items-center justify-center rounded-lg bg-white/5 text-[9px] text-dim">
                Karte
              </span>
            )}
            <div className="min-w-0 flex-1">
              <div className="truncate text-[14px] font-extrabold">{thread.thread.name}</div>
              <div className="truncate text-[10px] text-dim">
                {thread.thread.set_name} · #{thread.thread.number} · {flag(thread.thread.language)}{' '}
                {thread.thread.condition}
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] font-bold text-primary">
                <span>Chat mit @{thread.thread.username}</span>
                {(thread.thread.other_rating_count || 0) > 0 && (
                  <span className="rounded-full bg-amber-400/15 px-1.5 py-0.5 text-[9px] font-extrabold text-amber-300">
                    ★ {(thread.thread.other_rating_avg || 0).toFixed(1)} ({thread.thread.other_rating_count})
                  </span>
                )}
                {thread.thread.done && (
                  <span className="rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-300">
                    ✓ Abgeschlossen
                  </span>
                )}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                <button
                  onClick={toggleBlock}
                  disabled={tradeActionResult}
                  className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                    thread.thread.blocked_by_me
                      ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300'
                      : 'border-loss/35 bg-loss/10 text-loss'
                  }`}
                >
                  {thread.thread.blocked_by_me ? 'Entblocken' : 'Blockieren'}
                </button>
                <button
                  onClick={() => setReportOpen((v) => !v)}
                  className="rounded-full border border-amber-400/35 bg-amber-400/10 px-2 py-0.5 text-[10px] font-bold text-amber-300"
                >
                  Melden
                </button>
              </div>
              {(thread.thread.blocked_by_me || thread.thread.blocked_me) && (
                <div className="mt-1.5 rounded-lg border border-amber-400/25 bg-amber-400/10 px-2 py-1 text-[10px] font-semibold text-amber-200">
                  {thread.thread.blocked_by_me
                    ? 'Du hast diesen Nutzer blockiert – neue Nachrichten sind deaktiviert.'
                    : 'Dieser Nutzer hat dich blockiert.'}
                </div>
              )}
              {reportOpen && (
                <div className="mt-2 rounded-xl border border-amber-400/25 bg-background/50 p-2">
                  <div className="flex flex-wrap gap-1.5">
                    <select
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                      className="rounded-lg border border-edge bg-surface px-2 py-1 text-[11px] outline-none"
                    >
                      <option>{tr(tr("Betrug"))}</option>
                      <option>{tr(tr("Spam"))}</option>
                      <option>{tr(tr("Beleidigung"))}</option>
                      <option>{tr(tr("Sonstiges"))}</option>
                    </select>
                    <input
                      value={reportNote}
                      onChange={(e) => setReportNote(e.target.value)}
                      maxLength={500}
                      placeholder="Notiz (optional)"
                      className="min-w-0 flex-1 rounded-lg border border-edge bg-surface px-2 py-1 text-[11px] outline-none"
                    />
                    <button
                      onClick={sendReport}
                      disabled={tradeActionResult}
                      className="rounded-lg bg-amber-400/90 px-2.5 py-1 text-[11px] font-extrabold text-black disabled:opacity-50"
                    >
                      Absenden
                    </button>
                  </div>
                </div>
              )}
              {thread.thread.wants && thread.thread.wants.length > 0 && (
                <div className="mt-1 flex flex-wrap items-center gap-1">
                  <span className="text-[9px] font-bold text-dim">{tr("Sucht dafür:")}</span>
                  {thread.thread.wants.map((w, i) => (
                    <span
                      key={`${w.card_id || w.name}-${i}`}
                      className="rounded-full border border-sky-400/30 bg-sky-400/10 px-1.5 py-0.5 text-[9px] font-bold text-sky-300"
                    >
                      {w.name}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="mt-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3">
            {!thread.thread.done ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-[11px] text-dim">
                  Tausch erfolgreich abgeschlossen? Dann markiert ihn hier – danach könnt ihr euch gegenseitig bewerten.
                </div>
                <button
                  onClick={markDone}
                  disabled={tradeActionResult}
                  className="rounded-full bg-emerald-500 px-3 py-1.5 text-[11px] font-extrabold text-black active:scale-95 disabled:opacity-50"
                >
                  ✓ Trade abschließen
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[12px] font-extrabold text-emerald-300">✓ Trade abgeschlossen</span>
                  {(thread.thread.my_rating || 0) > 0 && (
                    <span className="text-[11px] font-bold text-amber-300">
                      Deine Bewertung: {'★'.repeat(thread.thread.my_rating || 0)}
                      {'☆'.repeat(5 - (thread.thread.my_rating || 0))}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-edge/70 bg-white/[0.03] p-2">
                  <span className="text-[10px] font-bold text-dim">{tr(tr("Versand:"))}</span>
                  {(
                    [
                      ['pending', 'Offen'],
                      ['shipped', 'Versendet'],
                      ['received', 'Empfangen'],
                      ['completed', 'Abgeschlossen'],
                    ] as const
                  ).map(([code, label]) => (
                    <button
                      key={code}
                      onClick={() => setShipping(code)}
                      disabled={tradeActionResult}
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold transition ${
                        (thread.thread.shipping_status || 'pending') === code
                          ? 'bg-primary text-background'
                          : 'bg-white/5 text-dim'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {!(thread.thread.my_rating || 0) ? (
                  <>
                    <div className="text-[11px] text-dim">Wie lief der Tausch mit @{thread.thread.username}?</div>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          onClick={() => setRatingStars(n)}
                          aria-label={`${n} Sterne`}
                          className={`text-[22px] leading-none transition ${
                            n <= ratingStars ? 'text-amber-300' : 'text-white/20'
                          }`}
                        >
                          ★
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        value={ratingComment}
                        onChange={(e) => setRatingComment(e.target.value)}
                        maxLength={300}
                        placeholder={tr("Kommentar (optional)")}
                        className="min-w-0 flex-1 rounded-full border border-white/10 bg-white/5 px-3 py-2 text-[12px] outline-none placeholder:text-dim focus:border-primary/60"
                      />
                      <button
                        onClick={submitRating}
                        disabled={tradeActionResult}
                        className="rounded-full bg-primary px-3 py-2 text-[11px] font-extrabold text-background active:scale-95 disabled:opacity-50"
                      >
                        Bewertung senden
                      </button>
                    </div>
                  </>
                ) : (
                  thread.thread.my_comment && (
                    <div className="text-[11px] italic text-dim">„{thread.thread.my_comment}“</div>
                  )
                )}
              </div>
            )}
          </div>

          <div className="mt-3 space-y-2">
            {thread.messages.length === 0 && (
              <div className="rounded-2xl border border-dashed border-white/15 p-4 text-center text-[11px] text-dim">
                Noch keine Nachrichten – schreib @{thread.thread.username} an und schlagt einen Tausch vor.
              </div>
            )}
            {thread.messages.map((m) => (
              <div key={m.id} className={`flex ${m.mine ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[80%] rounded-2xl px-3 py-2 text-[12px] leading-snug ${
                    m.mine
                      ? 'bg-primary text-background'
                      : 'border border-white/10 bg-white/[0.06] text-foreground backdrop-blur'
                  }`}
                >
                  <div>{m.body}</div>
                  <div className={`mt-1 text-[8px] ${m.mine ? 'text-background/70' : 'text-dim'}`}>
                    {m.sender} · {(m.created_at || '').slice(11, 16)}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-3 flex items-center gap-2">
            <input
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') sendMessage();
              }}
              placeholder={
                thread.thread.blocked_by_me || thread.thread.blocked_me
                  ? 'Blockiert – keine Nachrichten möglich'
                  : tr("Nachricht schreiben…")
              }
              disabled={!!thread.thread.blocked_by_me || !!thread.thread.blocked_me}
              maxLength={500}
              className="flex-1 rounded-full border border-white/10 bg-white/5 px-4 py-2.5 text-[13px] outline-none placeholder:text-dim focus:border-primary/60 disabled:opacity-50"
            />
            <button
              onClick={sendMessage}
              disabled={sending || !chatText.trim() || !!thread.thread.blocked_by_me || !!thread.thread.blocked_me}
              aria-label={tr("Senden")}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-r from-primary to-emerald-400 text-background shadow-[0_8px_20px_-8px_var(--primary)] disabled:opacity-40"
            >
              <Send size={16} />
            </button>
          </div>
        </div>
      ) : tab === 'market' ? (
        <div className="px-4 pt-4">
          <div className="mb-3 flex gap-1 rounded-full border border-white/10 bg-white/5 p-1">
            {(
              [
                ['all', 'Alle'],
                ['offer', 'Angebote'],
                ['wanted', 'Gesucht'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                onClick={() => setKindFilter(k)}
                className={`flex-1 rounded-full px-2 py-1.5 text-[11px] font-bold transition ${
                  kindFilter === k ? 'bg-primary text-background' : 'text-dim'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="mb-3 flex justify-end">
            {kindFilter === 'wanted' ? (
              <button
                onClick={() => openPicker('wanted')}
                className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-sky-400/10 px-3 py-1.5 text-[11px] font-extrabold text-sky-300 active:scale-95"
              >
                <Search size={13} /> Gesucht einstellen
              </button>
            ) : (
              <button
                onClick={() => openPicker('offer')}
                className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1.5 text-[11px] font-extrabold text-primary active:scale-95"
              >
                <Plus size={13} /> Karte anbieten
              </button>
            )}
          </div>
          {loading && offers.length === 0 ? (
            <div className="py-10 text-center text-sm text-dim">{tr("Lade Angebote…")}</div>
          ) : marketOffers.length === 0 ? (
            <div className="glass flex flex-col items-center gap-2 p-6 text-center">
              <ArrowLeftRight size={26} className="text-primary" />
              <div className="text-[13px] font-bold">{tr("Noch keine Tauschangebote")}</div>
              <div className="text-[11px] text-dim">
                Stelle eine Karte aus deiner Sammlung ein und andere Trainer können dir eine Nachricht schicken.
              </div>
              <button
                onClick={() => {
                  setTab('mine');
                  openPicker();
                }}
                className="mt-1 rounded-full bg-gradient-to-r from-primary to-emerald-400 px-4 py-2 text-[11px] font-extrabold text-background"
              >
                Karte anbieten
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {marketOffers.map((o) => (
                <div key={o.id} className="glass flex gap-3 p-3">
                  {o.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={o.image_url}
                      alt={o.name}
                      loading="lazy"
                      className="h-[92px] w-[66px] shrink-0 rounded-lg border border-white/10 object-cover"
                    />
                  ) : (
                    <span className="flex h-[92px] w-[66px] shrink-0 items-center justify-center rounded-lg bg-white/5 text-[9px] text-dim">
                      Karte
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-[9px] font-bold uppercase tracking-wider ${
                          o.kind === 'wanted' ? 'text-sky-300' : 'text-dim'
                        }`}
                      >
                        {o.kind === 'wanted' ? 'Gesucht' : 'Gibt ab'}
                      </span>
                      {o.kind === 'wanted' && (
                        <span className="rounded-full border border-sky-400/40 bg-sky-400/15 px-1.5 py-0.5 text-[8px] font-extrabold text-sky-300">
                          GESUCH
                        </span>
                      )}
                    </div>
                    <div className="truncate text-[13px] font-extrabold">{o.name}</div>
                    <div className="truncate text-[10px] text-dim">
                      {o.set_name} · #{o.number}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] font-semibold text-dim">
                      <span className="rounded-full bg-white/5 px-2 py-0.5">
                        @{o.username}
                      </span>
                      {(o.rating_count || 0) > 0 && (
                        <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-amber-300">
                          ★ {(o.rating_avg || 0).toFixed(1)} ({o.rating_count})
                        </span>
                      )}
                      <span className="rounded-full bg-white/5 px-2 py-0.5">
                        {flag(o.language)} {o.condition}
                      </span>
                      {o.quantity > 1 && (
                        <span className="rounded-full bg-white/5 px-2 py-0.5">{o.quantity}×</span>
                      )}
                    </div>
                    {o.price > 0 && (
                      <div className="mt-1 text-[12px] font-extrabold text-gain">
                        Verkaufspreis: {fmtEur(o.price)}
                      </div>
                    )}
                    {o.note && <div className="mt-1 text-[11px] text-foreground/85">{o.note}</div>}
                    {o.expires_at && <div className="mt-1 text-[10px] font-semibold text-dim">gültig bis {o.expires_at}</div>}
                    {o.wants && o.wants.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap items-center gap-1">
                        <span className="text-[10px] font-bold text-dim">
                          {o.kind === 'wanted' ? tr("Bietet dafür:") : tr("Sucht dafür:")}
                        </span>
                        {o.wants.map((w, i) => (
                          <span
                            key={`${w.card_id || w.name}-${i}`}
                            className="rounded-full border border-sky-400/30 bg-sky-400/10 px-2 py-0.5 text-[10px] font-bold text-sky-300"
                          >
                            {w.name}
                          </span>
                        ))}
                      </div>
                    )}
                    {o.demand > 0 && (
                      <div className="mt-1.5 flex items-center gap-1.5 rounded-xl border border-primary/20 bg-primary/10 px-2 py-1 text-[10px] font-bold text-primary">
                        <Info size={12} />
                        {o.demand} {o.demand === 1 ? 'Trainer sucht' : 'Trainer suchen'} diese Karte
                      </div>
                    )}
                    <button
                      onClick={() => startChat(o)}
                      className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-primary to-emerald-400 px-3 py-1.5 text-[11px] font-extrabold text-background shadow-[0_6px_16px_-8px_var(--primary)] active:scale-95"
                    >
                      <MessageCircle size={13} />{' '}
                      {o.kind === 'wanted' ? tr("Karte anbieten / Chat starten") : tr("Tauschangebot ansehen")}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : tab === 'mine' ? (
        <div className="px-4 pt-4">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              onClick={() => openPicker('offer')}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-primary/30 bg-primary/10 py-2.5 text-[12px] font-extrabold text-primary active:scale-[0.99]"
            >
              <Plus size={15} /> Karte anbieten
            </button>
            <button
              onClick={() => openPicker('wanted')}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-sky-400/30 bg-sky-400/10 py-2.5 text-[12px] font-extrabold text-sky-300 active:scale-[0.99]"
            >
              <Search size={14} /> Wunschkarte suchen (Gesucht)
            </button>
          </div>
          {myOffers.length === 0 ? (
            <div className="mt-3 rounded-2xl border border-dashed border-white/15 p-5 text-center text-[11px] text-dim">
              Du hast noch keine Karte zum Tausch angeboten.
            </div>
          ) : (
            <div className="mt-3 space-y-2.5">
              {myOffers.map((o) => (
                <div key={o.id} className="glass flex gap-3 p-3">
                  {o.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={o.image_url}
                      alt={o.name}
                      loading="lazy"
                      className="h-[80px] w-[58px] shrink-0 rounded-lg border border-white/10 object-cover"
                    />
                  ) : (
                    <span className="flex h-[80px] w-[58px] shrink-0 items-center justify-center rounded-lg bg-white/5 text-[9px] text-dim">
                      Karte
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      {o.kind === 'wanted' && (
                        <span className="rounded-full border border-sky-400/40 bg-sky-400/15 px-1.5 py-0.5 text-[8px] font-extrabold text-sky-300">
                          GESUCH
                        </span>
                      )}
                      <div className="truncate text-[13px] font-extrabold">{o.name}</div>
                    </div>
                    <div className="truncate text-[10px] text-dim">
                      {o.set_name} · #{o.number} · {flag(o.language)} {o.condition}
                    </div>
                    {o.price > 0 && (
                      <div className="mt-1 text-[12px] font-extrabold text-gain">
                        Verkaufspreis: {fmtEur(o.price)}
                      </div>
                    )}
                    {o.wants && o.wants.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap items-center gap-1">
                        <span className="text-[10px] font-bold text-dim">{tr("Sucht dafür:")}</span>
                        {o.wants.map((w, i) => (
                          <span
                            key={`${w.card_id || w.name}-${i}`}
                            className="rounded-full border border-sky-400/30 bg-sky-400/10 px-2 py-0.5 text-[10px] font-bold text-sky-300"
                          >
                            {w.name}
                          </span>
                        ))}
                      </div>
                    )}
                    {o.note && <div className="mt-1 text-[11px] text-foreground/85">{o.note}</div>}
                    {o.expires_at && <div className="mt-1 text-[10px] font-semibold text-dim">gültig bis {o.expires_at}</div>}
                    <div className="mt-1.5 text-[10px] font-bold text-primary">
                      {o.interests > 0
                        ? `${o.interests} ${o.interests === 1 ? 'Interessent' : 'Interessenten'} · Nachrichten ansehen`
                        : 'Noch keine Anfragen'}
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col gap-1.5">
                    <button
                      onClick={() => editOffer(o)}
                      aria-label={tr("Angebot bearbeiten")}
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-white/5 text-primary"
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      onClick={async () => {
                        await deleteTradeOffer(o.id);
                        load();
                      }}
                      aria-label={tr("Angebot löschen")}
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-loss/15 text-loss"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="px-4 pt-4">
          {threads.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/15 p-5 text-center text-[11px] text-dim">
              Noch keine Nachrichten – starte bei einem Angebot einen Chat.
            </div>
          ) : (
            <div className="space-y-2">
              {threads.map((t) => (
                <button
                  key={t.id}
                  onClick={() => openChat(t.id)}
                  className="glass flex w-full items-center gap-3 p-3 text-left active:scale-[0.99]"
                >
                  {t.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={t.image_url}
                      alt={t.name}
                      loading="lazy"
                      className="h-14 w-10 shrink-0 rounded-md border border-white/10 object-cover"
                    />
                  ) : (
                    <span className="flex h-14 w-10 shrink-0 items-center justify-center rounded-md bg-white/5 text-[8px] text-dim">
                      Karte
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-[12px] font-extrabold">{t.name}</span>
                      {t.unread > 0 && (
                        <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-extrabold text-background">
                          {t.unread}
                        </span>
                      )}
                      {t.done && (
                        <span className="rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[8px] font-extrabold text-emerald-300">
                          ✓ Abgeschlossen
                        </span>
                      )}
                    </div>
                    <div className="truncate text-[10px] text-dim">
                      @{t.username} · {t.is_owner ? 'dein Angebot' : 'dein Interesse'}
                    </div>
                    <div className="mt-0.5 truncate text-[11px] text-foreground/80">
                      {t.last_message || 'Noch keine Nachricht'}
                    </div>
                  </div>
                  <MessageCircle size={16} className="shrink-0 text-dim" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Karte auswählen */}
      {pickerOpen && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/60 md:items-center">
          <div className="sheet-in flex max-h-[84vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border-t border-primary/25 bg-gradient-to-b from-[#0a1526]/98 to-[#050a14]/98 shadow-[0_-18px_50px_-12px_rgba(46,230,214,0.25)] backdrop-blur-2xl md:max-h-[80vh] md:rounded-3xl md:border md:border-primary/25">
            <div className="flex items-center justify-between px-4 pb-2 pt-3">
              <div className="text-[15px] font-extrabold">
                {editingOffer
                  ? pickerMode === 'wanted'
                    ? tr("Gesucht bearbeiten")
                    : tr("Angebot bearbeiten")
                  : pickerMode === 'wanted'
                    ? tr("Wunschkarte suchen (Gesucht)")
                    : tr("Karte anbieten")}
              </div>
              <button
                onClick={() => setPickerOpen(false)}
                aria-label={tr("Schließen")}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/5 text-dim"
              >
                <X size={15} />
              </button>
            </div>
            {picked ? (
              <div className="overscroll-y-contain overflow-y-auto px-4 pb-5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-dim">
                  {pickerMode === 'wanted' ? 'Gesucht' : 'Gibt ab'}
                </div>
                <div className="mt-1 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3">
                  {picked.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={picked.image_url}
                      alt={picked.name}
                      className="h-20 w-14 rounded-lg object-cover"
                    />
                  ) : null}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-extrabold">{picked.name}</div>
                    <div className="truncate text-[10px] text-dim">
                      {picked.set_name} · #{picked.number} · {flag(picked.language)} {picked.condition}
                    </div>
                  </div>
                  <button onClick={() => setPicked(null)} className="text-[11px] font-bold text-primary">
                    ändern
                  </button>
                </div>
                {/* Suche dafür: welche Karten ich im Gegenzug suche */}
                <div className="mt-3">
                  <div className="text-[11px] font-bold text-dim">
                    {pickerMode === 'wanted' ? 'Bietet dafür (optional)' : 'Suche dafür (optional)'}
                  </div>
                  {wants.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {wants.map((w, i) => (
                        <span
                          key={`${w.card_id || w.name}-${i}`}
                          className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2 py-1 text-[10px] font-bold text-primary"
                        >
                          {w.name}
                          <button
                            onClick={() => setWants((prev) => prev.filter((_, idx) => idx !== i))}
                            aria-label={tr("Entfernen")}
                            className="text-primary/80 hover:text-foreground"
                          >
                            <X size={10} />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                  {pickerMode === 'wanted' ? (
                    ownOfferChoices.length > 0 && (
                      <div className="mt-2">
                        <div className="text-[10px] text-dim">{tr("Aus deiner Sammlung:")}</div>
                        <div className="mt-1 flex flex-wrap gap-1.5">
                          {ownOfferChoices
                            .filter(
                              (c) =>
                                c.card_id &&
                                !wants.some((x) => x.card_id === c.card_id),
                            )
                            .map((c) => (
                              <button
                                key={c.id}
                                onClick={() =>
                                  setWants((prev) =>
                                    prev.length >= 10
                                      ? prev
                                      : [...prev, { card_id: c.card_id, name: c.name }],
                                  )
                                }
                                className="rounded-full border border-white/10 bg-white/5 px-2 py-1 text-[10px] font-bold text-foreground/85 active:scale-95"
                              >
                                + {c.name}
                              </button>
                            ))}
                        </div>
                      </div>
                    )
                  ) : (
                    wishlistWants.length > 0 && (
                      <div className="mt-2">
                        <div className="text-[10px] text-dim">{tr("Aus deiner Wunschliste:")}</div>
                        <div className="mt-1 flex flex-wrap gap-1.5">
                          {wishlistWants
                            .filter((w) => !wants.some((x) => x.card_id === w.card_id && x.name === w.name))
                            .map((w) => (
                              <button
                                key={`${w.card_id}-${w.name}`}
                                onClick={() => setWants((prev) => (prev.length >= 10 ? prev : [...prev, w]))}
                                className="rounded-full border border-white/10 bg-white/5 px-2 py-1 text-[10px] font-bold text-foreground/85 active:scale-95"
                              >
                                + {w.name}
                              </button>
                            ))}
                        </div>
                      </div>
                    )
                  )}
                  <div className="relative mt-2">
                    <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-dim" />
                    <input
                      value={wantQuery}
                      onChange={(e) => setWantQuery(e.target.value)}
                      placeholder={tr("Andere Karte suchen (Name)…")}
                      className="w-full rounded-full border border-white/10 bg-white/5 py-2 pl-9 pr-3 text-[12px] outline-none placeholder:text-dim focus:border-primary/60"
                    />
                  </div>
                  {wantResults.length > 0 && (
                    <div className="mt-1.5 max-h-40 overscroll-y-contain overflow-y-auto rounded-xl border border-white/10 bg-white/[0.04]">
                      {wantResults.map((r) => {
                        const already = wants.some((w) => w.card_id === r.id);
                        return (
                          <button
                            key={r.id}
                            disabled={already || wants.length >= 10}
                            onClick={() => {
                              setWants((prev) =>
                                prev.some((x) => x.card_id === r.id)
                                  ? prev
                                  : [...prev, { card_id: r.id, name: r.name }],
                              );
                              setWantQuery('');
                              setWantResults([]);
                            }}
                            className="flex w-full items-center gap-2 border-b border-white/5 px-2.5 py-1.5 text-left text-[11px] last:border-0 disabled:opacity-40"
                          >
                            {r.image_url ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={r.image_url} alt="" className="h-9 w-6 rounded object-cover" />
                            ) : null}
                            <span className="min-w-0 flex-1 truncate font-bold">{r.name}</span>
                            <span className="shrink-0 text-[9px] text-dim">
                              {r.set_name} #{r.number}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  maxLength={300}
                  rows={3}
                  placeholder={tr("Notiz (z. B. Zustand, Wunschkarten für den Tausch …)")}
                  className="mt-3 w-full rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-[12px] outline-none placeholder:text-dim focus:border-primary/60"
                />
                <label className="mt-2 flex items-center justify-between gap-2 text-[11px] text-dim">
                  <span>{tr(tr("Angebot gültig"))}</span>
                  <select
                    value={expiresDays}
                    onChange={(e) => setExpiresDays(Number(e.target.value))}
                    className="rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[11px] text-foreground outline-none"
                  >
                    <option value={7}>{tr(tr("7 Tage"))}</option>
                    <option value={14}>{tr(tr("14 Tage"))}</option>
                    <option value={30}>{tr(tr("30 Tage"))}</option>
                    <option value={0}>{tr(tr("Unbegrenzt"))}</option>
                  </select>
                </label>
                <button
                  onClick={submitOffer}
                  disabled={creating}
                  className="mt-3 w-full rounded-full bg-gradient-to-r from-primary to-emerald-400 py-3 text-[14px] font-extrabold text-background shadow-[0_8px_20px_-8px_var(--primary)] disabled:opacity-50"
                >
                  {creating
                    ? 'Speichere…'
                    : editingOffer
                      ? 'Änderungen speichern'
                      : pickerMode === 'wanted'
                        ? tr("Gesucht einstellen")
                        : 'Angebot einstellen'}
                </button>
              </div>
            ) : (
              <>
                <div className="px-4 pb-2">
                  <div className="relative">
                    <Search
                      size={14}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-dim"
                    />
                    <input
                      value={pickerQuery}
                      onChange={(e) => setPickerQuery(e.target.value)}
                      placeholder={
                        pickerMode === 'wanted' ? 'Wunschkarte suchen…' : 'Karte suchen…'
                      }
                      className="w-full rounded-full border border-white/10 bg-white/5 py-2 pl-9 pr-3 text-[12px] outline-none placeholder:text-dim focus:border-primary/60"
                    />
                  </div>
                </div>
                <div className="overscroll-y-contain overflow-y-auto px-4 pb-5">
                  {pickerMode === 'wanted' ? (
                    (() => {
                      const q = pickerQuery.trim();
                      const items =
                        q.length >= 2
                          ? searchPickResults.map((r) => ({
                              key: r.id,
                              card: srToCard(r),
                              sub: `${r.set_name || ''} · #${r.number || ''}`,
                              val: r.price_eur || 0,
                            }))
                          : wishlistCardsPick.map((c) => ({
                              key: String(c.id),
                              card: c,
                              sub: `${c.set_name} · #${c.number}`,
                              val: effectiveValue(c),
                            }));
                      if (items.length === 0) {
                        return (
                          <div className="py-6 text-center text-[12px] text-dim">
                            {q.length >= 2
                              ? tr("Keine Karten gefunden.")
                              : 'Keine Wunschkarten in der Sammlung – suche nach einer Karte.'}
                          </div>
                        );
                      }
                      return (
                        <div className="space-y-1.5">
                          {items.map(({ key, card, sub, val }) => (
                            <button
                              key={key}
                              onClick={() => setPicked(card)}
                              className="flex w-full items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] p-2 text-left active:scale-[0.99]"
                            >
                              {card.image_url ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={card.image_url}
                                  alt={card.name}
                                  loading="lazy"
                                  className="h-12 w-9 shrink-0 rounded-md object-cover"
                                />
                              ) : null}
                              <div className="min-w-0 flex-1">
                                <div className="truncate text-[12px] font-bold">{card.name}</div>
                                <div className="truncate text-[10px] text-dim">{sub}</div>
                              </div>
                              <span className="shrink-0 text-[11px] font-bold text-primary">
                                {val > 0 ? fmtEur(val) : '—'}
                              </span>
                            </button>
                          ))}
                        </div>
                      );
                    })()
                  ) : !myCards ? (
                    <div className="py-6 text-center text-[12px] text-dim">{tr("Lade Sammlung…")}</div>
                  ) : visibleCards.length === 0 ? (
                    <div className="py-6 text-center text-[12px] text-dim">{tr("Keine Karten gefunden.")}</div>
                  ) : (
                    <div className="space-y-1.5">
                      {visibleCards.map((c) => (
                        <button
                          key={c.id}
                          onClick={() => setPicked(c)}
                          className="flex w-full items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] p-2 text-left active:scale-[0.99]"
                        >
                          {c.image_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={c.image_url}
                              alt={c.name}
                              loading="lazy"
                              className="h-12 w-9 shrink-0 rounded-md object-cover"
                            />
                          ) : null}
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-[12px] font-bold">{c.name}</div>
                            <div className="truncate text-[10px] text-dim">
                              {c.set_name} · #{c.number}
                            </div>
                          </div>
                          <span className="shrink-0 text-[11px] font-bold text-primary">
                            {effectiveValue(c) > 0 ? fmtEur(effectiveValue(c)) : '—'}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
