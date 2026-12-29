import { scanCard, scanMulti, type MultiScanItem } from '@/lib/api';
import type { SearchResult } from '@/types';

export type QueueTcg = 'pokemon' | 'op' | 'mtg';

export type QueuedScan = {
  id: number;
  kind: 'single' | 'multi';
  tcg?: QueueTcg;
  blob: Blob;
  createdAt: number;
  attempts: number;
};

const DB_NAME = 'pokecard_scan_queue';
const STORE = 'scans';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB nicht verfügbar'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB-Fehler'));
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('IndexedDB-Transaktion fehlgeschlagen'));
    tx.onabort = () => reject(tx.error || new Error('IndexedDB-Transaktion abgebrochen'));
  });
}

export async function enqueueScan(kind: 'single' | 'multi', blob: Blob, tcg: QueueTcg = 'pokemon'): Promise<number> {
  const db = await openDb();
  const tx = db.transaction(STORE, 'readwrite');
  const store = tx.objectStore(STORE);
  const countReq = store.count();
  const count = await new Promise<number>((resolve) => {
    countReq.onsuccess = () => resolve(Number(countReq.result) || 0);
    countReq.onerror = () => resolve(0);
  });
  if (count >= 20) {
    // ältesten Eintrag entfernen, damit der Speicher nicht vollläuft
    await new Promise<void>((resolve) => {
      const curReq = store.openCursor();
      curReq.onsuccess = () => {
        const cur = curReq.result;
        if (cur) {
          cur.delete();
        }
        resolve();
      };
      curReq.onerror = () => resolve();
    });
  }
  const addReq = store.add({
    kind,
    tcg,
    blob,
    createdAt: Date.now(),
    attempts: 0,
  });
  const id = await new Promise<number>((resolve, reject) => {
    addReq.onsuccess = () => resolve(Number(addReq.result));
    addReq.onerror = () => reject(addReq.error || new Error('Queue-Fehler'));
  });
  await txDone(tx);
  db.close();
  return id;
}

export async function getQueuedScanCount(): Promise<number> {
  try {
    const db = await openDb();
    const tx = db.transaction(STORE, 'readonly');
    const req = tx.objectStore(STORE).count();
    const n = await new Promise<number>((resolve) => {
      req.onsuccess = () => resolve(Number(req.result) || 0);
      req.onerror = () => resolve(0);
    });
    db.close();
    return n;
  } catch {
    return 0;
  }
}

async function listQueue(): Promise<QueuedScan[]> {
  const db = await openDb();
  const tx = db.transaction(STORE, 'readonly');
  const req = tx.objectStore(STORE).getAll();
  const rows = await new Promise<QueuedScan[]>((resolve) => {
    req.onsuccess = () => resolve((req.result as QueuedScan[]) || []);
    req.onerror = () => resolve([]);
  });
  db.close();
  return rows.sort((a, b) => a.createdAt - b.createdAt);
}

async function removeQueueItem(id: number): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORE, 'readwrite');
  tx.objectStore(STORE).delete(id);
  await txDone(tx);
  db.close();
}

async function bumpAttempts(item: QueuedScan): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORE, 'readwrite');
  tx.objectStore(STORE).put({ ...item, attempts: (item.attempts || 0) + 1 });
  await txDone(tx);
  db.close();
}

export type FlushResult = {
  single: SearchResult[];
  multi: MultiScanItem[][];
  remaining: number;
};

export async function flushScanQueue(onlyTcg: QueueTcg | 'all' = 'all'): Promise<FlushResult> {
  const out: FlushResult = { single: [], multi: [], remaining: 0 };
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    out.remaining = await getQueuedScanCount();
    return out;
  }
  let items: QueuedScan[] = [];
  try {
    items = await listQueue();
  } catch {
    return out;
  }
  for (const item of items) {
    const itemTcg = item.tcg || 'pokemon';
    if (onlyTcg !== 'all' && itemTcg !== onlyTcg) continue;
    try {
      const tcg = item.tcg || 'pokemon';
      if (item.kind === 'multi') {
        let res: { cards: MultiScanItem[]; detected?: number };
        if (tcg === 'op') {
          const m = await import('@/lib/opApi'); res = await m.scanOpMulti(item.blob);
        } else if (tcg === 'mtg') {
          const m = await import('@/lib/mtgApi'); res = await m.scanMtgMulti(item.blob);
        } else {
          res = await scanMulti(item.blob);
        }
        if ((res.cards || []).length > 0) out.multi.push(res.cards || []);
        await removeQueueItem(item.id);
      } else {
        let res: SearchResult;
        if (tcg === 'op') {
          const m = await import('@/lib/opApi'); res = await m.scanOpCard(item.blob);
        } else if (tcg === 'mtg') {
          const m = await import('@/lib/mtgApi'); res = await m.scanMtgCard(item.blob);
        } else {
          res = await scanCard(item.blob);
        }
        out.single.push(res);
        await removeQueueItem(item.id);
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      const network = typeof navigator !== 'undefined' && navigator.onLine === false || /fetch|network|offline|timeout/i.test(msg);
      const nextAttempts = (item.attempts || 0) + 1;
      if (network || nextAttempts < 3) {
        try {
          await bumpAttempts(item);
        } catch {
          /* ignore */
        }
      } else {
        // endgültig ungültiger Scan (mehrfach vom Server abgelehnt) → verwerfen
        try {
          await removeQueueItem(item.id);
        } catch {
          /* ignore */
        }
      }
    }
  }
  out.remaining = await getQueuedScanCount();
  return out;
}
