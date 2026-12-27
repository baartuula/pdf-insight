import { z } from 'zod';
import { analysisSchema, type Analysis } from '../../shared/schema';

const STORAGE_KEY = 'pdf-insight:history';
const MAX_ENTRIES = 10;

const entrySchema = z.object({
  id: z.string(),
  savedAt: z.iso.datetime(),
  analysis: analysisSchema,
});
export type HistoryEntry = z.infer<typeof entrySchema>;

/** Uszkodzona lub stara historia nie może zepsuć aplikacji, więc wtedy zaczynamy od pustej. */
export function loadHistory(): HistoryEntry[] {
  try {
    return z.array(entrySchema).parse(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]'));
  } catch {
    return [];
  }
}

export function addEntry(entries: HistoryEntry[], analysis: Analysis): HistoryEntry[] {
  const entry = { id: crypto.randomUUID(), savedAt: new Date().toISOString(), analysis };
  return [entry, ...entries].slice(0, MAX_ENTRIES);
}

/** Zapis może się nie udać (tryb prywatny, brak miejsca). Wynik i tak zostaje na ekranie. */
export function saveHistory(entries: HistoryEntry[]): void {
  try {
    if (entries.length === 0) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch (error) {
    console.error('Nie udało się zapisać historii:', error);
  }
}
