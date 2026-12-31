'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import PokeLogo from '@/components/PokeLogo';
import {
  ArrowDownRight,
  ArrowLeftRight,
  ArrowUpRight,
  Bell,
  ChevronRight,
  Eye,
  EyeOff,
  Heart,
  Layers,
  LineChart,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import GradeBadge from './GradeBadge';
import { Card, SearchResult, TimeRange } from '@/types';
import ValueDistributionView from '@/components/ValueDistributionView';
import { fmtEur, effectiveValue, getPortfolioHistory, getSetCompletion, addSale, getPushStatus, getTradeSummary, updateCollectionItem, type PortfolioHistoryPoint, type TradeSummary } from '@/lib/api';
import { enableWebPush, pushPermission } from '@/lib/push';
import SellSheet from '@/components/SellSheet';
import AddCardSheet from '@/components/AddCardSheet';
import { useLanguage } from '@/lib/i18n';
import Sparkline from '@/components/Sparkline';
import PortfolioChart from '@/components/PortfolioChart';
import CardDetail from '@/components/CardDetail';
import DeckBuilder from '@/components/DeckBuilder';
import SearchBar from '@/components/SearchBar';
import { basePokemonName, loadPokedex } from '@/lib/pokedex';

const CHART_PILLS: TimeRange[] = ['7D', '1M', '3M', '6M', 'All'];
const CHART_DAYS: Record<TimeRange, number> = { '7D': 7, '1M': 30, '3M': 90, '6M': 180, All: 365 };

function langFlag(l?: string): string {
  const k = (l || 'DE').toUpperCase();
  if (k === 'DE') return '🇩🇪';
  if (k === 'EN') return '🇬🇧';
  if (k === 'JA' || k === 'JP') return '🇯🇵';
  if (k === 'KO' || k === 'KR') return '🇰🇷';
  if (k === 'ZH' || k === 'ZH-CN' || k === 'ZH-TW') return '🇨🇳';
  return '';
}

function langLabel(l?: string): string {
  const k = (l || 'DE').toUpperCase();
  if (k === 'JA' || k === 'JP') return 'JP';
  if (k === 'KO' || k === 'KR') return 'KR';
  if (k.startsWith('ZH')) return 'CN';
  return k;
}

function CountUp({ value }: { value: number }) {
  const [anim, setAnim] = useState(value);
  const prev = useRef(value);
  useEffect(() => {
    const from = prev.current;
    const to = value;
    if (from === to) {
      setAnim(to);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const dur = 650;
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      setAnim(from + (to - from) * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    prev.current = to;
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{fmtEur(anim)}</>;
}

export default function HomeDashboard({
  cards,
  onShowAll,
  onQuantityChange,
  onLanguageChange,
  onConditionChange,
  onPurchasePriceChange,
  onRefreshPrice,
  onToggleWishlist,
  onEditionChange,
  onGradeChange,
  onVariantChange,
  onShowWishlist,
  onReload,
  onTargetPriceChange,
  onAlertPctChange,
  onSealedChange,
  onDelete,
  searchQuery,
  onSearchChange,
  onAdd,
  onSearchSubmit,
  onOpenPreGrade,
  onOpenTrade,
  onOpenHistory,
  onSeekTrade,
  resetKey,
}: {
  cards: Card[];
  onShowAll: () => void;
  onQuantityChange: (id: number, qty: number) => void;
  onLanguageChange: (id: number, lang: string) => void;
  onConditionChange: (id: number, cond: string) => void;
  onPurchasePriceChange?: (id: number, price: number) => void;
  onRefreshPrice?: (id: number) => Promise<void>;
  onToggleWishlist?: (c: Card) => void;
  onEditionChange?: (id: number, ed: string) => void;
  onGradeChange?: (id: number, grade: string) => void;
  onVariantChange?: (id: number, variant: string) => void;
  onShowWishlist?: () => void;
  onReload?: () => void | Promise<void>;
  onTargetPriceChange?: (id: number, price: number) => void;
  onAlertPctChange?: (id: number, pct: number) => void;
  onSealedChange?: (id: number, sealed: boolean) => void;
  onDelete: (id: number) => void;
  searchQuery: string;
  onSearchChange: (v: string) => void;
  onAdd: (r: SearchResult, opts?: { language?: string; condition?: string; quantity?: number; grade?: string; wishlist?: boolean; edition?: string; variant?: string; purchasePrice?: number }) => void;
  onSearchSubmit?: (q: string) => void;
  onOpenPreGrade?: () => void;
  onOpenTrade?: () => void;
  onOpenHistory?: () => void;
  onSeekTrade?: (card: { card_id?: string; name: string; set_name?: string; number?: string; image_url?: string; language?: string }) => void;
  resetKey?: number;
}) {
  const { cardName, tr } = useLanguage();
  const [history, setHistory] = useState<PortfolioHistoryPoint[]>([]);
  const [trade, setTrade] = useState<TradeSummary | null>(null);
  const chartRef = useRef<HTMLDivElement | null>(null);
  const [chartFlash, setChartFlash] = useState(false);
  const openChart = () => {
    if (onOpenHistory) {
      onOpenHistory();
      return;
    }
    try {
      chartRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setChartFlash(true);
      window.setTimeout(() => setChartFlash(false), 1600);
    } catch {
      /* ignore */
    }
  };
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);
  const [sellCard, setSellCard] = useState<Card | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [hintsOpen, setHintsOpen] = useState(false);
  const [seenHints, setSeenHints] = useState<Record<string, string>>({});
  useEffect(() => {
    try {
      const raw = localStorage.getItem('hints_seen_v1');
      if (raw) setSeenHints(JSON.parse(raw));
    } catch {
      /* ignore */
    }
  }, []);
  useEffect(() => {
    if (!onOpenTrade) return;
    getTradeSummary()
      .then((s) => setTrade(s))
      .catch(() => {});
  }, [onOpenTrade]);

  const markHintsSeen = (list: { id: string; sig: string }[]) => {
    setSeenHints((prev) => {
      const next = { ...prev };
      for (const h of list) next[h.id] = h.sig;
      try {
        localStorage.setItem('hints_seen_v1', JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  };
  const [distPage, setDistPage] = useState(false);
  const [deckPage, setDeckPage] = useState(false);
  const [showPushBanner, setShowPushBanner] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushMsg, setPushMsg] = useState('');

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (localStorage.getItem('push_banner_dismissed') === '1') return;
        const perm = pushPermission();
        if (perm === 'denied' || perm === 'unsupported') return;
        const st = await getPushStatus();
        if (!st.enabled || st.devices > 0) return;
        if (alive) setShowPushBanner(true);
      } catch {
        /* nicht eingeloggt o. ä. */
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  async function activatePushFromBanner() {
    setPushBusy(true);
    setPushMsg('');
    try {
      const r = await enableWebPush();
      if (r.ok) {
        setShowPushBanner(false);
        setPushMsg('');
      } else {
        setPushMsg(r.message);
        if (r.message.includes('nicht erlaubt')) {
          localStorage.setItem('push_banner_dismissed', '1');
        }
      }
    } finally {
      setPushBusy(false);
    }
  }
  const [dexNames, setDexNames] = useState<Set<string>>(new Set());
  const [perfMode, setPerfMode] = useState<'gains' | 'losses'>('gains');
  const [langFilter, setLangFilter] = useState<string>('all');
  const [quick, setQuick] = useState<'all' | 'graded' | 'dupes'>('all');

  // Home-Tab erneut gedrückt → zurück zum Startbildschirm (Detailansicht schließen)
  useEffect(() => {
    setSelectedCard(null);
  }, [resetKey]);
  const [perfMetric, setPerfMetric] = useState<'eur' | 'pct'>('eur');
  const [perfRange, setPerfRange] = useState<'24h' | '30d'>('30d');
  const [hideTotal, setHideTotal] = useState(false);
  const [historyRange, setHistoryRange] = useState<TimeRange>('1M');

  useEffect(() => {
    let alive = true;
    loadPokedex().then((d) => {
      if (alive) setDexNames(new Set(d.map((e) => basePokemonName(e.name))));
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    getPortfolioHistory(CHART_DAYS[historyRange])
      .then((h) => {
        if (!cancelled) setHistory(h);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [cards.length, historyRange]);

  const ownedAll = useMemo(() => cards.filter((c) => !c.wishlist), [cards]);

  // Verfügbare Sprachen in der Sammlung (mit Anzahl)
  const langs = useMemo(() => {
    const m = new Map<string, number>();
    for (const c of ownedAll) {
      const k = (c.language || 'DE').toUpperCase();
      m.set(k, (m.get(k) || 0) + (c.quantity || 1));
    }
    const out: [string, number][] = [];
    m.forEach((v, k) => out.push([k, v]));
    return out.sort((a, b) => b[1] - a[1]);
  }, [ownedAll]);

  // Filter aktiv? (fällt auf 'all' zurück, wenn die Sprache nicht mehr existiert)
  const activeLang = langFilter !== 'all' && langs.some(([k]) => k === langFilter) ? langFilter : 'all';

  // Gefilterte Sammlung – Wert/Pokédex/Vorschau richten sich nach der Sprachauswahl
  const owned = useMemo(
    () =>
      activeLang === 'all'
        ? ownedAll
        : ownedAll.filter((c) => (c.language || 'DE').toUpperCase() === activeLang),
    [ownedAll, activeLang],
  );
  const total = useMemo(
    () => owned.reduce((s, c) => s + effectiveValue(c) * (c.quantity || 1), 0),
    [owned],
  );

  const avg30 = owned.reduce((s, c) => s + (c.avg30 || 0) * (c.quantity || 1), 0);

  // Portfolio-Historie gilt nur für die Gesamtsammlung; bei Sprachfilter Vergleich mit 30-Tage-Schnitt
  const hist = activeLang === 'all' ? history.filter((h) => h.total_eur > 0) : [];
  const lastHist = hist.length ? hist[hist.length - 1].total_eur : 0;
  const prevHist = hist.length >= 2 ? hist[hist.length - 2].total_eur : 0;
  let delta24 = prevHist > 0 ? lastHist - prevHist : 0;
  let hasDelta = prevHist > 0;
  let deltaLabel = '24 h';
  if (activeLang !== 'all') {
    // Sprachfilter: 30-Tage-Änderung aus der Historie je Karte (skaliert auf effektiven Wert)
    let d = 0;
    let n = 0;
    for (const c of owned) {
      const pct = c.hist_pct_30d;
      if (pct != null && Number.isFinite(pct) && 100 + pct !== 0) {
        d += (effectiveValue(c) * (c.quantity || 1) * pct) / (100 + pct);
        n += 1;
      }
    }
    delta24 = d;
    hasDelta = n > 0;
    deltaLabel = '30 Tage';
  }
  const sparkPoints =
    hist.length >= 2 ? hist.map((h) => h.total_eur) : [avg30, total].filter((v) => v > 0);
  const histPoints = hist.map((h) => h.total_eur);
  const histDates = hist.map((h) => h.date);

  // Sammlungsfortschritt (Ring in der Hero-Karte): eigene Karten / Gesamtkarten der gesammelten Sets
  const [completion, setCompletion] = useState<{ owned: number; total: number } | null>(null);
  useEffect(() => {
    let alive = true;
    getSetCompletion()
      .then((list) => {
        if (!alive) return;
        const rel = list.filter((s) => s.owned > 0);
        if (rel.length) {
          // Gleiche Edition in DE/EN nur einmal zählen (z. B. sv10 Ewige Rivalen + en:sv10 Destined Rivals)
          const byCode = new Map<string, { owned: number; total: number }>();
          for (const s of rel) {
            const _sid = String((s as { set_id?: string }).set_id || s.name || '').toLowerCase();
            const key = _sid.includes(':') ? _sid.split(':').pop() || _sid : _sid;
            const cur = byCode.get(key) || { owned: 0, total: 0 };
            cur.owned += s.owned;
            cur.total = Math.max(cur.total, s.total);
            byCode.set(key, cur);
          }
          const merged = Array.from(byCode.values());
          setCompletion({
            owned: merged.reduce((n, s) => n + s.owned, 0),
            total: merged.reduce((n, s) => n + s.total, 0),
          });
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [ownedAll.length]);
  const topFan = useMemo(
    () =>
      [...owned]
        .sort((a, b) => effectiveValue(b) * (b.quantity || 1) - effectiveValue(a) * (a.quantity || 1))
        .slice(0, 3)
        .reverse(),
    [owned],
  );
  const completionPct = completion && completion.total > 0 ? Math.round((completion.owned / completion.total) * 100) : 0;
  const deltaPct = total > 0 ? (delta24 / Math.max(1, total - delta24)) * 100 : 0;

  const dex = useMemo(() => {
    // nur echte Pokémon-Arten zählen (keine Trainer-/Energiekarten)
    const names = new Set<string>();
    for (const c of owned) {
      const b = basePokemonName(c.name);
      if (b && dexNames.has(b)) names.add(b);
    }
    return names.size;
  }, [owned, dexNames]);

  // Dubletten (mehr als 1× derselbe card_id in der Sammlung)
  const dupIds = useMemo(() => {
    const m = new Map<string, number>();
    for (const c of ownedAll) {
      if (!c.card_id) continue;
      m.set(c.card_id, (m.get(c.card_id) || 0) + (c.quantity || 1));
    }
    const s = new Set<string>();
    m.forEach((v, k) => {
      if (v > 1) s.add(k);
    });
    return s;
  }, [ownedAll]);

  const wishes = useMemo(() => cards.filter((c) => !!c.wishlist), [cards]);

  // In-App-Hinweise: Zielpreis erreicht + starke Preisbewegungen
  const hints = useMemo(() => {
    const out: { id: string; text: string; sig: string; tone: 'gain' | 'loss'; card: Card }[] = [];
    for (const c of cards) {
      const tpv = c.target_price || 0;
      const p = effectiveValue(c);
      if (c.wishlist && tpv > 0 && p > 0 && p <= tpv) {
        out.push({
          id: `t${c.id}`,
          sig: 'ziel',
          tone: 'gain',
          text: `Zielpreis erreicht: ${cardName(c.name, c.name_en)} · ${fmtEur(p)} ≤ Ziel ${fmtEur(tpv)}`,
          card: c,
        });
      }
    }
    const movers = owned
      .filter((c) => c.hist_pct_30d != null && Math.abs(c.hist_pct_30d) >= 10)
      .sort((a, b) => Math.abs(b.hist_pct_30d || 0) - Math.abs(a.hist_pct_30d || 0))
      .slice(0, 4);
    for (const c of movers) {
      const pct = c.hist_pct_30d as number;
      const txt = `${cardName(c.name, c.name_en)}: ${pct >= 0 ? '+' : ''}${pct
        .toFixed(1)
        .replace('.', ',')} % im Monat`;
      out.push({
        id: `m${c.id}`,
        sig: txt,
        tone: pct >= 0 ? 'gain' : 'loss',
        text: txt,
        card: c,
      });
    }
    return out;
  }, [cards, owned, cardName]);

  const unreadHints = useMemo(
    () => hints.filter((h) => seenHints[h.id] !== h.sig),
    [hints, seenHints],
  );

  // Wertverteilung (Sprache, Graded/Roh, Top-Sets)
  const dist = useMemo(() => {
    const totalV = owned.reduce((s, c) => s + effectiveValue(c) * (c.quantity || 1), 0);
    const byLang = new Map<string, number>();
    const bySet = new Map<string, number>();
    let graded = 0;
    let raw = 0;
    for (const c of owned) {
      const v = effectiveValue(c) * (c.quantity || 1);
      const l = (c.language || 'DE').toUpperCase();
      byLang.set(l, (byLang.get(l) || 0) + v);
      if (c.grade) graded += v;
      else raw += v;
      const s = c.set_name || '—';
      bySet.set(s, (bySet.get(s) || 0) + v);
    }
    return {
      totalV,
      lang: Array.from(byLang.entries()).sort((a, b) => b[1] - a[1]),
      graded,
      raw,
      sets: Array.from(bySet.entries()).sort((a, b) => b[1] - a[1]).slice(0, 12),
    };
  }, [owned]);

  const quickCounts = useMemo(() => {
    let graded = 0;
    let dupes = 0;
    for (const c of owned) {
      if (c.grade) graded += 1;
      if (c.card_id && dupIds.has(c.card_id)) dupes += 1;
    }
    return { graded, dupes };
  }, [owned, dupIds]);

  const top = useMemo(() => {
    let list = owned;
    if (quick === 'graded') list = owned.filter((c) => !!c.grade);
    else if (quick === 'dupes') list = owned.filter((c) => !!c.card_id && dupIds.has(c.card_id));
    return [...list]
      .sort((a, b) => effectiveValue(b) * (b.quantity || 1) - effectiveValue(a) * (a.quantity || 1))
      .slice(0, 12);
  }, [owned, quick, dupIds]);

  // Summe Kaufpreise für G/V im Hero
  const totalCost = useMemo(
    () => owned.reduce((s, c) => s + (c.purchase_price || 0) * (c.quantity || 1), 0),
    [owned],
  );

  // Zuletzt hinzugefügt (neueste zuerst, max. 10)
  const recent = useMemo(
    () =>
      [...owned]
        .filter((c) => !!c.added_at)
        .sort((a, b) => (b.added_at || '').localeCompare(a.added_at || ''))
        .slice(0, 10),
    [owned],
  );

  // Top-Performances: % aus der echten Tageshistorie (24 h = Vortag, Monat = ~30 T),
  // auf den aktuellen effektiven Wert skaliert (funktioniert auch für Graded/Sprache/Variante)
  const perfAll = useMemo(() => {
    const build = (range: '24h' | '30d') => {
      const minPct = range === '24h' ? 0.2 : 0.5;
      const rows = owned
        .map((c) => {
          const p = effectiveValue(c);
          if (!(p > 0)) return null;
          const pct = range === '24h' ? c.hist_pct_24h : c.hist_pct_30d;
          if (pct == null || !Number.isFinite(pct)) return null;
          if (Math.abs(pct) < minPct || 100 + pct === 0) return null;
          // Basis = p / (1 + pct/100); absolute Änderung = p * pct / (100 + pct)
          const abs = ((p * pct) / (100 + pct)) * (c.quantity || 1);
          return { c, pct, abs };
        })
        .filter(Boolean) as { c: Card; pct: number; abs: number }[];
      return {
        gains: rows.filter((r) => r.pct > 0).sort((a, b) => b.pct - a.pct).slice(0, 3),
        losses: rows.filter((r) => r.pct < 0).sort((a, b) => a.pct - b.pct).slice(0, 3),
      };
    };
    return { '24h': build('24h'), '30d': build('30d') };
  }, [owned]);
  const perf = perfAll[perfRange][perfMode];
  const otherMode: 'gains' | 'losses' = perfMode === 'gains' ? 'losses' : 'gains';
  const otherRange: '24h' | '30d' = perfRange === '24h' ? '30d' : '24h';
  const altModeCount = perfAll[perfRange][otherMode].length;
  const altRangeCount = perfAll[otherRange][perfMode].length;

  const now = useMemo(
    () =>
      new Date().toLocaleDateString('de-DE', { day: 'numeric', month: 'short' }) +
      ', ' +
      new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }),
    [],
  );

  if (deckPage) {
    return (
      <DeckBuilder
        onBack={() => setDeckPage(false)}
        onOpenCard={(collectionId) => {
          const c = cards.find((x) => x.id === collectionId);
          if (c) {
            setDeckPage(false);
            setSelectedCard(c);
          }
        }}
        onAdd={onAdd}
      />
    );
  }

  if (selectedCard) {
    const liveCard = cards.find((c) => c.id === selectedCard.id) || selectedCard;
    const variants = cards
      .filter((c) => c.card_id === liveCard.card_id && c.id !== liveCard.id)
      .map((v) => ({ ...v, price_eur: effectiveValue(v) }));
    return (
      <>
      <CardDetail
        card={{
          ...liveCard,
          sealed: selectedCard.sealed,
          grade: selectedCard.grade,
          variant: selectedCard.variant,
          language: selectedCard.language,
          condition: selectedCard.condition,
          quantity: selectedCard.quantity,
          purchase_price: selectedCard.purchase_price,
          edition: selectedCard.edition,
          stamp: selectedCard.stamp,
          price_eur: effectiveValue(liveCard),
        }}
        variants={variants}
        onBack={() => setSelectedCard(null)}
        quantity={selectedCard.quantity}
        onQuantityChange={(qty) => {
          onQuantityChange(selectedCard.id, qty);
          if (qty <= 0) setSelectedCard(null);
          else setSelectedCard({ ...selectedCard, quantity: qty });
        }}
        language={selectedCard.language}
        onLanguageChange={(lang) => {
          onLanguageChange(selectedCard.id, lang);
          setSelectedCard({ ...selectedCard, language: lang });
        }}
        condition={selectedCard.condition}
        onConditionChange={(cond) => {
          onConditionChange(selectedCard.id, cond);
          setSelectedCard({ ...selectedCard, condition: cond });
        }}
        purchasePrice={selectedCard.purchase_price}
        onPurchasePriceChange={(price) => {
          onPurchasePriceChange?.(selectedCard.id, price);
          setSelectedCard({ ...selectedCard, purchase_price: price });
        }}
        onRefreshPrice={async () => {
          await onRefreshPrice?.(selectedCard.id);
        }}
        onEditionChange={
          onEditionChange
            ? (ed) => {
                onEditionChange(selectedCard.id, ed);
                setSelectedCard({ ...selectedCard, edition: ed });
              }
            : undefined
        }
        onGradeChange={
          onGradeChange
            ? (g) => {
                onGradeChange(selectedCard.id, g);
                setSelectedCard({ ...selectedCard, grade: g });
              }
            : undefined
        }
        onVariantChange={
          onVariantChange
            ? (v) => {
                onVariantChange(selectedCard.id, v);
                setSelectedCard({ ...selectedCard, variant: v });
              }
            : undefined
        }
        onEdit={() => setEditOpen(true)}
        onSell={() => setSellCard(liveCard)}
        onSealedChange={
          onSealedChange
            ? (v) => {
                onSealedChange(selectedCard.id, v);
                setSelectedCard({ ...selectedCard, sealed: v ? 1 : 0 });
              }
            : undefined
        }
        onOpenTrade={onOpenTrade}
        onSeekTrade={onSeekTrade ? (c) => onSeekTrade(c) : undefined}
        onTradeFlagsChange={async (patch) => {
          const next = { ...selectedCard, ...patch };
          setSelectedCard(next);
          try {
            await updateCollectionItem(selectedCard.id, patch);
            await onReload?.();
          } catch (e) {
            console.error('Verkauf/Tausch speichern fehlgeschlagen:', e);
          }
        }}
        targetPrice={selectedCard.target_price}
        onTargetPriceChange={
          onTargetPriceChange
            ? (v) => {
                onTargetPriceChange(selectedCard.id, v);
                setSelectedCard({ ...selectedCard, target_price: v });
              }
            : undefined
        }
        alertPct={selectedCard.alert_pct}
        onAlertPctChange={
          onAlertPctChange
            ? (v) => {
                onAlertPctChange(selectedCard.id, v);
                setSelectedCard({ ...selectedCard, alert_pct: v });
              }
            : undefined
        }
        onLocationChange={(v) => {
          updateCollectionItem(selectedCard.id, { location: v } as never).then(() => onReload?.()).catch(() => {});
          setSelectedCard({ ...selectedCard, location: v });
        }}
        onSlabChange={(grader, cert) => {
          updateCollectionItem(selectedCard.id, { grader, cert_number: cert } as never).then(() => onReload?.()).catch(() => {});
          setSelectedCard({ ...selectedCard, grader, cert_number: cert });
        }}
        onDelete={() => {
          onDelete(selectedCard.id);
          setSelectedCard(null);
        }}
      />
      {editOpen && (
        <AddCardSheet
          card={{
            id: liveCard.card_id || '',
            name: liveCard.name,
            name_en: liveCard.name_en,
            set_name: liveCard.set_name || '',
            number: liveCard.number || '',
            price_eur: effectiveValue(liveCard),
            price_usd: liveCard.price_usd || 0,
            avg7: liveCard.avg7 || 0,
            avg30: liveCard.avg30 || 0,
            image_url: liveCard.image_url,
            price_de: liveCard.price_de,
            price_en: liveCard.price_en,
            price_normal: liveCard.price_normal,
            price_holo: liveCard.price_holo,
            price_reverse: liveCard.price_reverse,
            variants: liveCard.variants,
            rarity: liveCard.rarity,
            edition_possible: liveCard.edition_possible,
            sealed_promo: liveCard.sealed_promo,
            lang: liveCard.language ? liveCard.language.toLowerCase() : undefined,
          }}
          mode="edit"
          initial={{
            language: liveCard.language || 'DE',
            condition: liveCard.condition || 'NM',
            quantity: liveCard.quantity || 1,
            grade: liveCard.grade || '',
            edition: liveCard.edition || '',
            variant: liveCard.variant || '',
            stamp: liveCard.stamp || '',
            purchasePrice: liveCard.purchase_price || 0,
            sealed: !!liveCard.sealed,
            wishlist: false,
          }}
          onClose={() => setEditOpen(false)}
          onConfirm={async (opts) => {
            try {
              await updateCollectionItem(liveCard.id, {
                language: opts.language,
                condition: opts.condition,
                quantity: opts.quantity,
                grade: opts.grade,
                edition: opts.edition,
                variant: opts.variant,
                stamp: opts.stamp || '',
                purchase_price: opts.purchasePrice,
                sealed: opts.sealed ? 1 : 0,
              });
              setSelectedCard({
                ...liveCard,
                language: opts.language,
                condition: opts.condition,
                quantity: opts.quantity,
                grade: opts.grade,
                edition: opts.edition,
                variant: opts.variant,
                stamp: opts.stamp || '',
                purchase_price: opts.purchasePrice,
                sealed: opts.sealed ? 1 : 0,
              });
              await onReload?.();
            } catch (e) {
              console.error('Karte bearbeiten fehlgeschlagen:', e);
            } finally {
              setEditOpen(false);
            }
          }}
        />
      )}
      {sellCard && (
        <SellSheet
          card={sellCard}
          onClose={() => setSellCard(null)}
          onConfirm={async (opts) => {
            await addSale({ collection_id: sellCard.id, quantity: opts.quantity, sale_price: opts.sale_price, fees: opts.fees, sold_at: opts.sold_at, note: opts.note });
            setSellCard(null);
            setSelectedCard(null);
            await onReload?.();
          }}
        />
      )}
      </>
    );
  }

  return (
    <div className="pt-5">
      {/* Suche oben (Karten suchen & hinzufügen) */}
      <SearchBar
        value={searchQuery}
        onChange={onSearchChange}
        onAdd={onAdd}
        onSearchSubmit={onSearchSubmit}
      />

      <div className="px-4 pt-4">
      {showPushBanner && (
        <div className="mb-3 rounded-2xl border border-primary/30 bg-primary/10 px-3.5 py-3">
          <div className="flex items-center gap-3">
            <Bell size={18} className="shrink-0 text-primary" />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold">Preisalarme – ohne extra App</div>
              <div className="text-[11px] text-dim">
                Wunschziel erreicht &amp; starke Preisbewegungen direkt aufs Gerät.
              </div>
            </div>
            <button
              onClick={activatePushFromBanner}
              disabled={pushBusy}
              className="shrink-0 rounded-full bg-primary px-3 py-1.5 text-[11px] font-extrabold text-background disabled:opacity-50"
            >
              {pushBusy ? '…' : 'Aktivieren'}
            </button>
            <button
              onClick={() => {
                localStorage.setItem('push_banner_dismissed', '1');
                setShowPushBanner(false);
              }}
              aria-label="Hinweis ausblenden"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-light text-dim"
            >
              <X size={14} />
            </button>
          </div>
          {pushMsg && <div className="mt-2 text-[11px] text-dim">{pushMsg}</div>}
        </div>
      )}

      {/* Dezente Hintergrund-Silhouette (Drache/Schlange) wie im Mockup */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 top-[-40px] z-0 mx-auto h-[430px] w-full max-w-[520px] opacity-[0.14]"
      >
        <svg viewBox="0 0 400 430" className="h-full w-full" fill="none">
          <defs>
            <linearGradient id="bgDrag" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#2ee6d6" />
              <stop offset="100%" stopColor="#1a6dff" stopOpacity="0.2" />
            </linearGradient>
          </defs>
          <path
            d="M330 30 C250 10 170 40 150 95 C130 150 200 165 255 140 C315 112 360 160 330 215 C300 270 210 250 160 290 C105 334 140 400 220 405 C260 408 285 385 270 360 C255 335 215 350 215 315 C215 275 320 285 355 235 C395 178 390 55 330 30 Z"
            fill="url(#bgDrag)"
          />
          <path
            d="M120 70 C60 90 30 140 55 185 C80 230 140 220 150 185"
            stroke="url(#bgDrag)"
            strokeWidth="18"
            strokeLinecap="round"
            opacity="0.5"
          />
        </svg>
      </div>

      <div className="relative z-10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <PokeLogo size={38} />
          <div>
            <div className="bg-gradient-to-r from-primary via-emerald-300 to-sky-400 bg-clip-text text-[21px] font-black leading-none tracking-tight text-transparent">
              PokéScan
            </div>
            <div className="mt-0.5 text-[8px] font-bold uppercase tracking-[0.32em] text-dim">Collector</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden text-[10px] text-dim sm:block">Stand: {now}</span>
          <button
            onClick={() => {
              setHintsOpen(true);
              if (unreadHints.length > 0) markHintsSeen(hints);
            }}
            aria-label={tr("Hinweise")}
            className="relative flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-dim transition hover:text-foreground"
          >
          <Bell size={17} />
          {unreadHints.length > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-primary px-1 text-[9px] font-extrabold text-background">
              {unreadHints.length}
            </span>
          )}
          </button>
        </div>
      </div>

      {/* Gesamtwert-Karte: Neon-Frame + Karten-Fächer + Fortschritts-Ring */}
      <div className="neon-frame relative mt-4">
        <div className="neon-inner relative overflow-hidden p-4">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-20 -top-24 h-56 w-56 rounded-full bg-primary/25 blur-3xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -left-16 bottom-0 h-40 w-40 rounded-full bg-sky-500/15 blur-3xl"
          />
          <div
            className="relative flex cursor-pointer items-center gap-3"
            onClick={openChart}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') openChart();
            }}
          >
            {/* Karten-Fächer (3 wertvollste Karten) */}
            <div className="relative h-[84px] w-[64px] shrink-0">
              {topFan.map((c, i) => (
                <div
                  key={c.id}
                  className={`absolute inset-0 overflow-hidden rounded-lg border border-white/25 bg-surface shadow-[0_10px_20px_-10px_rgba(0,0,0,0.95)] ${
                    i === 0 ? '-rotate-[12deg] -translate-x-1.5 translate-y-1' : i === 1 ? 'rotate-[10deg] translate-x-1.5' : 'z-10'
                  }`}
                >
                  {c.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={c.image_url} alt="" loading="lazy" className="h-full w-full object-cover" />
                  ) : null}
                </div>
              ))}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-start gap-1.5">
                <span className="text-[9.5px] font-bold uppercase leading-tight tracking-[0.1em] text-dim">
                  Gesamtwert deiner Sammlung
                </span>
                {activeLang !== 'all' && (
                  <span className="shrink-0 rounded-full bg-primary/15 px-1.5 py-0.5 text-[9px] font-bold text-primary">
                    {langFlag(activeLang)} {langLabel(activeLang)}
                  </span>
                )}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setHideTotal((v) => !v);
                  }}
                  aria-label={hideTotal ? 'Gesamtwert einblenden' : 'Gesamtwert ausblenden'}
                  className="ml-auto flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/5 text-dim transition-colors hover:text-foreground"
                >
                  {hideTotal ? <EyeOff size={13} /> : <Eye size={13} />}
                </button>
              </div>
              <div className="mt-1 text-[30px] font-extrabold leading-none tracking-tight tabular-nums">
                {hideTotal ? '•••••• €' : <CountUp value={total} />}
              </div>
              {!hideTotal && (hasDelta || histPoints.length >= 2) && (
                <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                  {hasDelta && (
                    <div
                      className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-[11px] font-extrabold tabular-nums ${
                        delta24 >= 0 ? 'text-gain' : 'text-loss'
                      }`}
                    >
                      {delta24 >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                      {delta24 >= 0 ? '+' : '−'}
                      {Math.abs(deltaPct).toFixed(1).replace('.', ',')} %{' '}
                      <span className="font-semibold text-dim">({deltaLabel})</span>
                    </div>
                  )}
                  {histPoints.length >= 2 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openChart();
                      }}
                      className="inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap text-[9.5px] font-bold text-primary/90"
                    >
                      Preisverlauf ansehen <ChevronRight size={11} />
                    </button>
                  )}
                </div>
              )}
              {!hideTotal && totalCost > 0 && (() => {
                const gain = total - totalCost;
                const up = gain >= 0;
                const pct = (gain / totalCost) * 100;
                return (
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-bold tabular-nums">
                    <span className="text-dim">Einsatz {fmtEur(totalCost)}</span>
                    <span className={up ? 'text-gain' : 'text-loss'}>
                      {up ? '+' : '−'}
                      {fmtEur(Math.abs(gain))} ({up ? '+' : '−'}
                      {Math.abs(pct).toFixed(1).replace('.', ',')} %)
                    </span>
                  </div>
                );
              })()}
            </div>

            {/* Fortschritts-Ring mit Pokéball */}
            <div className="relative flex h-[72px] w-[72px] shrink-0 flex-col items-center justify-center">
              <svg viewBox="0 0 80 80" className="absolute inset-0 -rotate-90">
                <circle cx="40" cy="40" r="34" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="7" />
                <circle
                  cx="40"
                  cy="40"
                  r="34"
                  fill="none"
                  stroke="url(#ringGrad)"
                  strokeWidth="7"
                  strokeLinecap="round"
                  pathLength={100}
                  strokeDasharray={`${Math.max(2, completionPct)} ${100 - Math.max(2, completionPct)}`}
                />
                <defs>
                  <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#34f5a1" />
                    <stop offset="100%" stopColor="#2ee6d6" />
                  </linearGradient>
                </defs>
              </svg>
              <span className="relative mb-0.5 flex h-[15px] w-[15px] items-center justify-center rounded-full border-[1.5px] border-white/75">
                <span className="absolute inset-x-0 top-1/2 h-[1.5px] -translate-y-1/2 bg-white/75" />
                <span className="relative h-[5px] w-[5px] rounded-full border border-white/75 bg-[#050a14]" />
              </span>
              <span className="num relative text-[12px] font-extrabold leading-none">
                {completion ? `${completionPct} %` : '—'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Vorschau (umrandete Kategorie) */}
      <section className="mt-7 glass p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-[15px] font-bold tracking-tight">{tr("Vorschau meiner Karten")}</h2>
        <button
          onClick={onShowAll}
          className="rounded-full bg-surface-light px-2.5 py-1 text-[11px] font-semibold text-primary transition hover:bg-primary/15"
        >
          Alle anzeigen
        </button>
      </div>

      {/* Sprachfilter (aggregiert Wert/Pokédex/Vorschau oben) */}
      <div className="-mx-1 mt-2.5 flex gap-1.5 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <button
          onClick={() => setLangFilter('all')}
          className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold transition ${
            activeLang === 'all'
              ? 'bg-primary text-background'
              : 'bg-surface-light text-foreground/80'
          }`}
        >
          Alle Sprachen
        </button>
        {langs.map(([k, n]) => (
          <button
            key={k}
            onClick={() => setLangFilter(k)}
            className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold transition ${
              activeLang === k
                ? 'bg-primary text-background'
                : 'bg-surface-light text-foreground/80'
            }`}
          >
            {langFlag(k)} {langLabel(k)} · {n}
          </button>
        ))}
      </div>

      {/* Schnellfilter: Gegradet / Dubletten / Wunschliste */}
      <div className="mt-2 flex flex-wrap gap-1.5">
        {(
          [
            ['all', 'Alle'],
            ['graded', `Gegradet · ${quickCounts.graded}`],
            ['dupes', `Dubletten · ${quickCounts.dupes}`],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setQuick(id)}
            className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
              quick === id
                ? 'bg-primary text-background shadow-[0_4px_14px_-6px_var(--primary)]'
                : 'bg-surface-light text-foreground/80'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {top.length === 0 ? (
        <div className="mt-3 rounded-2xl border border-dashed border-edge py-8 text-center text-sm text-dim">
          {quick === 'all'
            ? tr("Noch keine Karten in der Sammlung.")
            : quick === 'graded'
              ? tr("Keine gegradeten Karten in der Sammlung.")
              : tr("Keine Dubletten vorhanden.")}
        </div>
      ) : (
        <div className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
          {top.map((c) => {
            const p = effectiveValue(c);
            return (
              <button
                key={c.id}
                onClick={() => setSelectedCard(c)}
                className="relative aspect-[63/88] overflow-hidden rounded-2xl border border-edge bg-surface text-left shadow-[0_8px_20px_-12px_rgba(0,0,0,0.9)] transition hover:border-primary/50 active:scale-[0.98]"
              >
                {c.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={c.image_url}
                    alt={cardName(c.name, c.name_en)}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="flex h-full w-full items-center justify-center p-1 text-center text-[10px] text-dim">
                    {cardName(c.name, c.name_en)}
                  </span>
                )}
                {c.grade && <GradeBadge grade={c.grade} className="absolute right-1 top-1" />}
                {c.quantity > 1 && (
                  <span className="absolute left-1 top-1 rounded-md bg-background/85 px-1.5 py-0.5 text-[9px] font-bold text-foreground backdrop-blur-sm">
                    {c.quantity}×
                  </span>
                )}
                <span className="absolute bottom-1.5 left-1.5 inline-flex max-w-[calc(100%-12px)] items-center gap-1 rounded-full bg-black/75 px-2 py-1 shadow-[0_2px_8px_rgba(0,0,0,0.6)] backdrop-blur-sm">
                  {langFlag(c.language) && (
                    <span className="shrink-0 text-[13px] leading-none">{langFlag(c.language)}</span>
                  )}
                  <span className="truncate text-[11px] font-extrabold leading-none text-white">
                    {p > 0 ? fmtEur(p) : '—'}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}
      </section>

      {/* Statistiken: Sammlungsfortschritt + Wertentwicklung */}
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="glass flex flex-col items-center p-3.5">
          <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-dim">{tr("Sammlungsfortschritt")}</div>
          <div className="relative mt-2 flex h-[92px] w-[92px] items-center justify-center">
            <svg viewBox="0 0 80 80" className="absolute inset-0 -rotate-90">
              <circle cx="40" cy="40" r="34" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="7" />
              <circle
                cx="40"
                cy="40"
                r="34"
                fill="none"
                stroke="url(#ringGrad2)"
                strokeWidth="7"
                strokeLinecap="round"
                pathLength={100}
                strokeDasharray={`${Math.max(2, completionPct)} ${100 - Math.max(2, completionPct)}`}
              />
              <defs>
                <linearGradient id="ringGrad2" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#34f5a1" />
                  <stop offset="100%" stopColor="#2ee6d6" />
                </linearGradient>
              </defs>
            </svg>
            <span className="num text-[19px] font-extrabold leading-none">{completion ? `${completionPct} %` : '—'}</span>
          </div>
          <div className="mt-2 text-[11px] font-bold tabular-nums text-foreground">
            {completion ? `${completion.owned} / ${completion.total} Karten` : `${owned.reduce((s, x) => s + (x.quantity || 1), 0)} Karten`}
          </div>
          <div className="text-[10px] text-dim">{tr("in deinen Sets")}</div>
        </div>

        <div className="glass flex flex-col p-3.5">
          <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-dim">{tr("Wertentwicklung")}</div>
          <div className={`num mt-2 text-[22px] font-extrabold leading-none ${delta24 >= 0 ? 'text-gain' : 'text-loss'}`}>
            {hasDelta ? `${delta24 >= 0 ? '+' : '−'}${Math.abs(deltaPct).toFixed(1).replace('.', ',')} %` : '—'}
          </div>
          <div className="text-[10px] font-semibold text-dim">
            {hasDelta ? `(${deltaLabel})` : tr("keine Historie")}
          </div>
          <div className="mt-auto flex justify-end pt-2">
            <div className="w-full">
              <Sparkline points={sparkPoints} height={40} dot />
            </div>
          </div>
        </div>
      </div>

      {/* Preisverlauf */}
      <div
        ref={chartRef}
        className={`glass mt-3 scroll-mt-24 p-4 transition-all duration-500 ${
          chartFlash ? 'ring-2 ring-primary/70 shadow-[0_0_34px_-8px_var(--primary)]' : ''
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-1.5 text-[15px] font-bold tracking-tight">
            <LineChart size={16} className="text-primary" /> Preisverlauf
          </h2>
          {hasDelta && !hideTotal && (
            <span
              className={`num inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                delta24 >= 0 ? 'bg-gain/15 text-gain' : 'bg-loss/15 text-loss'
              }`}
            >
              {delta24 >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
              {delta24 >= 0 ? '+' : '−'}
              {Math.abs(deltaPct).toFixed(1).replace('.', ',')} %
            </span>
          )}
        </div>
        {activeLang === 'all' && histPoints.length >= 2 ? (
          <>
            <PortfolioChart points={histPoints} dates={histDates} hidden={hideTotal} />
            <div className="mt-2 flex gap-1 rounded-full bg-white/5 p-1">
              {CHART_PILLS.map((p) => (
                <button
                  key={p}
                  onClick={() => setHistoryRange(p)}
                  className={`flex-1 rounded-full py-1 text-[11px] font-bold transition-colors ${
                    historyRange === p ? 'bg-primary text-background' : 'text-dim'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </>
        ) : (
          <div className="mt-2 flex justify-end">
            <div className="w-24 shrink-0 pb-0.5">
              <Sparkline points={sparkPoints} height={44} dot />
            </div>
          </div>
        )}
        <div className="mt-3 border-t border-white/10 pt-3">
          <div className="flex items-center justify-between gap-2 text-[11px] text-dim">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-3 w-3 rounded-sm bg-primary/70" aria-hidden />
              Pokédex <span className="font-bold text-foreground">{dex}/1025</span>
            </span>
            <span>
              <span className="font-bold text-foreground">
                {owned.reduce((s, x) => s + (x.quantity || 1), 0)}
              </span>{' '}
              Karten · <span className="font-bold text-foreground">{owned.filter((x) => !!x.grade).length}</span> gegradet
            </span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-primary transition-all"
              style={{ width: `${Math.min(100, (dex / 1025) * 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Top-Performances */}
      {(
        <section className="mt-7 glass p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-1.5 text-[15px] font-bold tracking-tight">
              <LineChart size={16} className="text-primary" /> Top-Performances · {perfRange === '24h' ? '24 h' : 'Monat'}
            </h2>
            {onShowAll && (
              <button onClick={onShowAll} className="text-[11px] font-bold text-primary">
                Alle anzeigen ›
              </button>
            )}
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-2">
            <div className="flex gap-1.5">
              {(
                [
                  ['gains', 'Gewinne'],
                  ['losses', 'Verluste'],
                ] as const
              ).map(([m, label]) => (
                <button
                  key={m}
                  onClick={() => setPerfMode(m)}
                  className={`rounded-full px-3 py-1.5 text-[12px] font-bold transition ${
                    perfMode === m
                      ? 'bg-primary text-background shadow-[0_4px_14px_-6px_var(--primary)]'
                      : 'bg-surface-light text-foreground/80'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="flex gap-1.5">
              {(
                [
                  ['eur', '€'],
                  ['pct', '%'],
                ] as const
              ).map(([m, label]) => (
                <button
                  key={m}
                  onClick={() => setPerfMetric(m)}
                  className={`rounded-full px-3 py-1.5 text-[12px] font-bold transition ${
                    perfMetric === m
                      ? 'bg-primary text-background shadow-[0_4px_14px_-6px_var(--primary)]'
                      : 'bg-surface-light text-foreground/80'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="ml-auto flex gap-1.5">
              {(
                [
                  ['24h', '24 h'],
                  ['30d', 'Monat'],
                ] as const
              ).map(([m, label]) => (
                <button
                  key={m}
                  onClick={() => setPerfRange(m)}
                  className={`rounded-full px-3 py-1.5 text-[12px] font-bold transition ${
                    perfRange === m
                      ? 'bg-primary text-background shadow-[0_4px_14px_-6px_var(--primary)]'
                      : 'bg-surface-light text-foreground/80'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          {perf.length === 0 ? (
            <div className="mt-3 rounded-2xl border border-dashed border-edge py-6 text-center text-xs text-dim">
              {perfMode === 'gains'
                ? `Keine Gewinner im Zeitraum (${perfRange === '24h' ? '24 h' : 'Monat'}).`
                : `Keine Verluste im Zeitraum (${perfRange === '24h' ? '24 h' : 'Monat'}).`}
              {perfRange !== '24h' && (
                <div className="mt-1 text-[10px] text-dim/80">
                  {activeLang !== 'all'
                    ? 'Sprachfilter ist aktiv — ggf. auf „Alle" wechseln.'
                    : 'Nur Karten mit belastbarem Preisverlauf aus der Tageshistorie.'}
                </div>
              )}
              {(altModeCount > 0 || altRangeCount > 0) && (
                <div className="mt-3 flex flex-wrap justify-center gap-2">
                  {altModeCount > 0 && (
                    <button
                      onClick={() => setPerfMode(otherMode)}
                      className="rounded-full bg-surface-light px-3 py-1.5 text-[11px] font-bold text-foreground transition active:scale-95"
                    >
                      {otherMode === 'losses' ? 'Verluste' : 'Gewinne'} anzeigen ({altModeCount})
                    </button>
                  )}
                  {altRangeCount > 0 && (
                    <button
                      onClick={() => setPerfRange(otherRange)}
                      className="rounded-full bg-surface-light px-3 py-1.5 text-[11px] font-bold text-foreground transition active:scale-95"
                    >
                      {otherRange === '30d' ? 'Monat' : '24 h'} anzeigen ({altRangeCount})
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : (
          <div className="-mx-4 mt-3 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {perf.map(({ c, pct, abs }, idx) => {
              const up = pct >= 0;
              const col = up ? 'text-gain' : 'text-loss';
              const sign = up ? '+' : '−';
              const pctShort = `${Math.abs(pct).toFixed(Math.abs(pct) >= 100 ? 0 : 1).replace('.', ',')} %`;
              const pctTxt = `${sign}${pctShort}`;
              const eurTxt = `${sign}${fmtEur(Math.abs(abs))}`;
              return (
                <button
                  key={c.id}
                  onClick={() => setSelectedCard(c)}
                  className="w-[31%] shrink-0 snap-start text-left transition active:scale-[0.98]"
                >
                  <div
                    className={`relative aspect-[63/88] w-full overflow-hidden rounded-[18px] border-2 bg-surface shadow-[0_14px_28px_-14px_rgba(0,0,0,0.95)] transition ${
                      up ? 'border-gain/40 hover:border-gain/70' : 'border-loss/40 hover:border-loss/70'
                    }`}
                  >
                    {c.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={c.image_url}
                        alt={cardName(c.name, c.name_en)}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center p-1 text-center text-[10px] text-dim">
                        {cardName(c.name, c.name_en)}
                      </span>
                    )}
                    {/* Rang */}
                    <span className="absolute left-1 top-1 z-10 flex h-[19px] w-[19px] items-center justify-center rounded-full bg-sky-500 text-[10px] font-extrabold text-white shadow-[0_2px_8px_rgba(0,0,0,0.6)]">
                      {idx + 1}
                    </span>
                    {/* Trend-Badge */}
                    <span
                      className={`num absolute right-1 top-1 inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[9px] font-extrabold leading-none shadow ${
                        up ? 'bg-gain text-black' : 'bg-loss text-white'
                      }`}
                    >
                      {up ? <ArrowUpRight size={10} /> : <ArrowDownRight size={10} />} {pctShort}
                    </span>
                    {/* Preis-Bubble wie bei „Zuletzt hinzugefügt“ */}
                    <span className="absolute bottom-1.5 left-1.5 inline-flex max-w-[calc(100%-12px)] items-center gap-1 rounded-full bg-black/75 px-2 py-1 shadow-[0_2px_8px_rgba(0,0,0,0.6)] backdrop-blur-sm">
                      {langFlag(c.language) && (
                        <span className="shrink-0 text-[13px] leading-none">{langFlag(c.language)}</span>
                      )}
                      <span className="truncate text-[11px] font-extrabold leading-none text-white">
                        {effectiveValue(c) > 0 ? fmtEur(effectiveValue(c)) : '—'}
                      </span>
                    </span>
                  </div>
                  <div className="mt-1 truncate text-[9px] font-bold uppercase tracking-wide text-dim">
                    {c.set_name}
                  </div>
                  <div className="truncate text-[12px] font-extrabold leading-tight text-foreground">
                    {cardName(c.name, c.name_en)}
                  </div>
                  <div className="mt-0.5 flex items-baseline justify-between gap-1">
                    <span className="truncate text-[12px] font-extrabold tabular-nums text-foreground">
                      {effectiveValue(c) > 0 ? fmtEur(effectiveValue(c)) : '—'}
                    </span>
                  </div>
                  <div className={`mt-0.5 text-[11px] font-extrabold leading-tight tabular-nums ${col}`}>
                    {perfMetric === 'pct' ? `${eurTxt} · ${pctTxt}` : `${pctTxt} · ${eurTxt}`}
                  </div>
                </button>
              );
            })}
          </div>
          )}
        </section>
      )}

      {/* Zuletzt hinzugefügt – umrandete Kategorie, horizontal scrollbar */}
      {recent.length > 0 && (
        <section className="mt-7 glass p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[13px] font-bold tracking-tight">{tr("Zuletzt hinzugefügt")}</h2>
            <button
              onClick={onShowAll}
              className="rounded-full bg-surface-light px-2.5 py-1 text-[11px] font-semibold text-dim transition hover:text-foreground"
            >
              Alle anzeigen
            </button>
          </div>
          <div className="mt-3 flex snap-x snap-mandatory gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {recent.map((c) => {
              const p = effectiveValue(c);
              const flag = langFlag(c.language);
              return (
                <button
                  key={c.id}
                  onClick={() => setSelectedCard(c)}
                  className="relative aspect-[63/88] w-[31%] shrink-0 snap-start overflow-hidden rounded-xl border border-edge bg-surface text-left shadow-[0_8px_18px_-12px_rgba(0,0,0,0.9)] transition hover:border-primary/50 active:scale-[0.98]"
                >
                  {c.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={c.image_url}
                      alt={cardName(c.name, c.name_en)}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center p-1 text-center text-[10px] text-dim">
                      {cardName(c.name, c.name_en)}
                    </span>
                  )}
                  {c.grade && <GradeBadge grade={c.grade} className="absolute right-1 top-1" />}
                  {c.quantity > 1 && (
                    <span className="absolute left-1 top-1 rounded-md bg-background/85 px-1.5 py-0.5 text-[9px] font-bold text-foreground backdrop-blur-sm">
                      {c.quantity}×
                    </span>
                  )}
                  {/* Preis-/Sprach-Bubble (schwebend, wie im Referenzbild) */}
                  <span className="absolute bottom-1.5 left-1.5 inline-flex max-w-[calc(100%-12px)] items-center gap-1 rounded-full bg-black/75 px-2 py-1 shadow-[0_2px_8px_rgba(0,0,0,0.6)] backdrop-blur-sm">
                    {flag && (
                      <span className="flex h-[15px] w-[15px] shrink-0 items-center justify-center rounded-full bg-white/25 text-[9px] leading-none">
                        {flag}
                      </span>
                    )}
                    <span className="truncate text-[11px] font-extrabold leading-none text-white">
                      {p > 0 ? fmtEur(p) : '—'}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Wertverteilung → eigene Seite */}
      {dist.totalV > 0 && (
        <section className="mt-7 glass overflow-hidden">
          <button
            onClick={() => setDistPage(true)}
            className="flex w-full items-center justify-between gap-3 p-4 text-left transition active:scale-[0.99]"
          >
            <div className="min-w-0">
              <h2 className="text-[15px] font-bold tracking-tight">{tr("Wertverteilung")}</h2>
              <p className="mt-0.5 truncate text-[11px] text-dim">
                Nach Sprache, Graded/Roh &amp; Top-Sets · {fmtEur(dist.totalV)}
              </p>
            </div>
            <ChevronRight size={18} className="shrink-0 text-dim" />
          </button>
        </section>
      )}

      {distPage && (
        <ValueDistributionView
          lang={dist.lang}
          sets={dist.sets}
          graded={dist.graded}
          raw={dist.raw}
          totalV={dist.totalV}
          onBack={() => setDistPage(false)}
        />
      )}

      {/* Tauschbörse */}
      {onOpenTrade && (
        <section className="mt-7">
          <button
            onClick={onOpenTrade}
            className="glass relative flex w-full items-center gap-3.5 overflow-hidden border border-white/20 p-4 text-left transition active:scale-[0.99]"
          >
            <div
              aria-hidden
              className="pointer-events-none absolute -right-10 -top-14 h-36 w-36 rounded-full bg-sky-500/20 blur-3xl"
            />
            <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-primary/40 bg-gradient-to-br from-primary/30 to-sky-500/15 text-primary shadow-[0_0_20px_-6px_var(--primary)]">
              <ArrowLeftRight size={21} />
            </span>
            <span className="relative min-w-0 flex-1">
              <span className="flex items-center gap-2 text-[15px] font-extrabold">
                Tauschbörse
                {trade && trade.unread > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-loss px-1.5 text-[10px] font-extrabold text-white">
                    {trade.unread}
                  </span>
                )}
              </span>
              <span className="mt-0.5 block text-[11px] leading-snug text-dim">
                {trade && (trade.demand > 0 || trade.open_offers > 0)
                  ? trade.demand > 0
                    ? `${trade.demand} ${trade.demand === 1 ? 'Trainer sucht' : 'Trainer suchen'} deine Karten · ${trade.open_offers} Angebote`
                    : `${trade.open_offers} ${trade.open_offers === 1 ? 'Angebot' : 'Angebote'} · Karten tauschen & chatten`
                  : 'Karten tauschen, Angebote stellen & mit anderen Trainern chatten'}
              </span>
            </span>
            <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/5 text-primary">
              <ChevronRight size={16} />
            </span>
          </button>
        </section>
      )}

      {/* Pre-Grading (Beta) – Kategorie */}
      {onOpenPreGrade && (
        <section className="mt-7">
          <button
            onClick={onOpenPreGrade}
            className="flex w-full items-center gap-3 rounded-2xl border border-white/30 bg-gradient-to-r from-primary/15 via-surface/60 to-surface/30 p-4 text-left shadow-[0_18px_40px_-30px_rgba(0,0,0,0.95)] transition active:scale-[0.99]"
          >
            <span className="relative flex h-14 w-10 shrink-0 flex-col items-center justify-center rounded-md border border-white/30 bg-gradient-to-b from-slate-200/90 via-slate-400/70 to-slate-200/90 p-1 shadow-[0_8px_18px_-8px_rgba(0,0,0,0.8)]">
              <span className="flex h-7 w-full items-center justify-center rounded-[3px] bg-[#0a1220] text-[8px] font-extrabold tracking-wider text-primary">
                PSA
              </span>
              <span className="mt-0.5 text-[6px] font-bold leading-none text-slate-800">PRE-GRADING</span>
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2 text-sm font-bold">
                Pre-Grading
                <span className="rounded-full bg-primary/20 px-1.5 py-0.5 text-[9px] font-bold uppercase text-primary">
                  Beta
                </span>
              </span>
              <span className="mt-0.5 block text-[11px] text-dim">
                Kartenfoto hochladen · Zustand, Zentrierung &amp; Note schätzen lassen
              </span>
            </span>
            <ChevronRight size={18} className="shrink-0 text-dim" />
          </button>
        </section>
      )}

      {/* Deckbau – Karten aus der eigenen Sammlung */}
      <section className="mt-7">
        <button
          onClick={() => setDeckPage(true)}
          className="glass flex w-full items-center gap-3.5 border border-white/20 p-4 text-left transition active:scale-[0.99]"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-sky-400/40 bg-gradient-to-br from-sky-500/25 to-primary/15 text-sky-300">
            <Layers size={21} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-extrabold">{tr("Deckbau")}</span>
            <span className="mt-0.5 block text-[11px] leading-snug text-dim">
              Decks aus deiner Sammlung bauen · 60-Karten-Check, Kopienlimit &amp; fehlende Kopien
            </span>
          </span>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/5 text-primary">
            <ChevronRight size={16} />
          </span>
        </button>
      </section>

      {/* Wunschliste – eigene Kategorie unten */}
      <section className="mt-7 glass p-4">
        <div className="relative flex items-center justify-between gap-2">
          <h2 className="text-[15px] font-bold tracking-tight">{tr("Wunschliste")}</h2>
          {onShowWishlist && (
            <button onClick={onShowWishlist} className="text-[11px] font-bold text-primary">
              {wishes.length > 0 ? `${wishes.length} ${wishes.length === 1 ? 'Karte' : 'Karten'} fehlen ›` : tr("Alle anzeigen ›")}
            </button>
          )}
        </div>
        {wishes.length > 0 && (() => {
          const withTarget = wishes.filter((c) => (c.target_price || 0) > 0).length;
          const reached = wishes.filter((c) => (c.target_price || 0) > 0 && effectiveValue(c) > 0 && effectiveValue(c) <= (c.target_price || 0)).length;
          const wishCost = wishes.reduce((n, c) => n + effectiveValue(c), 0);
          const saving = wishes.reduce((n, c) => {
            const t = c.target_price || 0; const p = effectiveValue(c);
            return n + (t > 0 && p > t ? p - t : 0);
          }, 0);
          return (
            <div className="relative mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-dim">
              <span>{withTarget} mit Zielpreis</span>
              {reached > 0 && <span className="rounded-full bg-gain/20 px-1.5 py-0.5 font-bold text-gain">{reached} Ziel erreicht</span>}
              <span>· Gesamtkosten {fmtEur(wishCost)}</span>
              {saving > 0 && <span className="text-gain">· Sparpotenzial {fmtEur(saving)}</span>}
              <span>· nach größtem Abstand sortiert</span>
            </div>
          );
        })()}
        {wishes.length === 0 ? (
          <div className="relative mt-3 overflow-hidden rounded-2xl border border-dashed border-white/15 bg-white/[0.03] px-4 py-6">
            <div className="relative z-10 flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/5 text-dim">
                <Heart size={16} />
              </span>
              <div className="text-[11px] leading-snug text-dim">
                Leer – tippe auf das <span className="text-primary">♥</span> bei einer Karte, um sie hinzuzufügen.
              </div>
            </div>
            <Heart
              size={110}
              aria-hidden
              className="pointer-events-none absolute -right-4 -top-3 rotate-12 text-white/[0.05]"
            />
          </div>
        ) : (
          <div className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
            {[...wishes]
              .sort((a, b) => {
                const gap = (c: Card) => {
                  const t = c.target_price || 0; const p = effectiveValue(c);
                  if (t <= 0 || p <= 0) return -1;
                  if (p <= t) return 1e9;
                  return (p - t) / t;
                };
                return gap(b) - gap(a);
              })
              .slice(0, 12)
              .map((c) => {
                const p = effectiveValue(c);
                const targetHit = (c.target_price || 0) > 0 && p > 0 && p <= (c.target_price || 0);
                return (
                  <button
                    key={c.id}
                    onClick={() => setSelectedCard(c)}
                    className="relative aspect-[63/88] overflow-hidden rounded-2xl border border-red-400/30 bg-surface text-left shadow-[0_8px_20px_-12px_rgba(0,0,0,0.9)] transition hover:border-red-400/60 active:scale-[0.98]"
                  >
                    {targetHit && (
                      <span className="absolute left-1 top-1 z-10 rounded-full bg-gain px-1.5 py-0.5 text-[8px] font-extrabold uppercase tracking-wide text-black shadow">
                        Ziel erreicht
                      </span>
                    )}
                    {c.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={c.image_url}
                        alt={cardName(c.name, c.name_en)}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center p-1 text-center text-[10px] text-dim">
                        {cardName(c.name, c.name_en)}
                      </span>
                    )}
                    <span className="absolute bottom-1.5 left-1.5 inline-flex max-w-[calc(100%-12px)] items-center gap-1 rounded-full bg-black/75 px-2 py-1 shadow-[0_2px_8px_rgba(0,0,0,0.6)] backdrop-blur-sm">
                      {langFlag(c.language) && (
                        <span className="shrink-0 text-[13px] leading-none">{langFlag(c.language)}</span>
                      )}
                      <span className="truncate text-[11px] font-extrabold leading-none text-white">
                        {p > 0 ? fmtEur(p) : '—'}
                        {(c.target_price || 0) > 0 && p > (c.target_price || 0) ? ` · noch ${Math.round(((p - (c.target_price || 0)) / (c.target_price || 0)) * 100)} %` : ''}
                      </span>
                    </span>
                    <span
                      role="button"
                      aria-label={tr("Von Wunschliste entfernen")}
                      onClick={(ev) => {
                        ev.stopPropagation();
                        onToggleWishlist?.(c);
                      }}
                      className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-white shadow backdrop-blur-sm transition active:scale-90"
                    >
                      <Heart size={13} className="fill-red-500 text-red-500" />
                    </span>
                  </button>
                );
              })}
          </div>
        )}
      </section>

      {hintsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 md:items-center"
          onClick={() => setHintsOpen(false)}
        >
          <div
            className="sheet-in max-h-[70vh] w-full max-w-md overscroll-y-contain overflow-y-auto rounded-t-3xl border-t border-edge bg-background px-5 pb-7 pt-3 md:max-h-[80vh] md:rounded-3xl md:border"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-surface-light" />
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-bold">{tr("Hinweise")}</h2>
              <button
                onClick={() => setHintsOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-light text-dim"
              >
                <X size={16} />
              </button>
            </div>
            {hints.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-edge py-6 text-center text-xs text-dim">
                Keine neuen Hinweise – Zielpreise bei Wunschkarten setzen oder Preisbewegungen abwarten.
              </div>
            ) : (
              <div className="space-y-2">
                {hints.map((h) => (
                  <button
                    key={h.id}
                    onClick={() => {
                      setHintsOpen(false);
                      setSelectedCard(h.card);
                    }}
                    className="flex w-full items-center gap-2 rounded-xl border border-edge bg-surface px-3 py-2.5 text-left text-xs font-semibold transition active:scale-[0.99]"
                  >
                    {h.tone === 'gain' ? (
                      <ArrowUpRight size={14} className="shrink-0 text-gain" />
                    ) : (
                      <ArrowDownRight size={14} className="shrink-0 text-loss" />
                    )}
                    <span className="min-w-0 flex-1">{h.text}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
