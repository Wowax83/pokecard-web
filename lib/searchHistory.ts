const KEY = 'search_history';
const keyFor = (scope?: string) => (!scope || scope === 'pokemon' ? KEY : `search_history_${scope}`);
const MAX = 12;

export type SearchHistoryItem = { q: string; ts: number };

export function getSearchHistory(scope?: string): SearchHistoryItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(keyFor(scope));
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr.filter((x) => x && typeof x.q === 'string');
  } catch {
    return [];
  }
}

export function addSearchHistory(q: string, scope?: string) {
  const term = (q || '').trim();
  if (term.length < 2) return;
  try {
    const list = getSearchHistory(scope).filter(
      (x) => x.q.toLowerCase() !== term.toLowerCase(),
    );
    list.unshift({ q: term, ts: Date.now() });
    localStorage.setItem(keyFor(scope), JSON.stringify(list.slice(0, MAX)));
  } catch {
    /* ignore */
  }
}

export function removeSearchHistory(q: string, scope?: string) {
  try {
    const list = getSearchHistory(scope).filter(
      (x) => x.q.toLowerCase() !== q.toLowerCase(),
    );
    localStorage.setItem(keyFor(scope), JSON.stringify(list));
  } catch {
    /* ignore */
  }
}

export function clearSearchHistory(scope?: string) {
  try {
    localStorage.removeItem(keyFor(scope));
  } catch {
    /* ignore */
  }
}
