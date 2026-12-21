const KEY = 'search_history';
const MAX = 12;

export type SearchHistoryItem = { q: string; ts: number };

export function getSearchHistory(): SearchHistoryItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr.filter((x) => x && typeof x.q === 'string');
  } catch {
    return [];
  }
}

export function addSearchHistory(q: string) {
  const term = (q || '').trim();
  if (term.length < 2) return;
  try {
    const list = getSearchHistory().filter(
      (x) => x.q.toLowerCase() !== term.toLowerCase(),
    );
    list.unshift({ q: term, ts: Date.now() });
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX)));
  } catch {
    /* ignore */
  }
}

export function removeSearchHistory(q: string) {
  try {
    const list = getSearchHistory().filter(
      (x) => x.q.toLowerCase() !== q.toLowerCase(),
    );
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* ignore */
  }
}

export function clearSearchHistory() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
