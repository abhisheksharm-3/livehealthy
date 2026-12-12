/**
 * The last 10 results, kept in this browser's localStorage and nowhere else.
 */

const KEY = 'livehealthy:history';
const LIMIT = 10;

/** One past result. */
export interface HistoryEntry {
  at: number;
  rank: number;
  bmi: number;
}

const isEntry = (value: unknown): value is HistoryEntry =>
  typeof value === 'object' && value !== null && ['at', 'rank', 'bmi'].every((k) => typeof (value as Record<string, unknown>)[k] === 'number');

/** Past results, newest first. Storage that is blocked or holds something unreadable reads as no history. */
export function readHistory(): HistoryEntry[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter(isEntry) : [];
  } catch {
    return [];
  }
}

/** Stores the entries, newest first, keeping 10. Returns false when the browser refuses storage. */
export function writeHistory(entries: readonly HistoryEntry[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(entries.slice(0, LIMIT)));
    return true;
  } catch {
    return false;
  }
}

/** Adds a result to the front of the history and returns the new list. */
export function addToHistory(entry: HistoryEntry): HistoryEntry[] {
  const next = [entry, ...readHistory()].slice(0, LIMIT);
  writeHistory(next);
  return next;
}
