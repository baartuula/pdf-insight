import { beforeEach, describe, expect, it, vi } from 'vitest';
import { analysis } from '../../shared/fixtures';
import { MAX_PDF_BYTES, MAX_TEXT_CHARS } from '../../shared/schema';
import { formatPages } from './format';
import { addEntry, loadHistory, saveHistory, type HistoryEntry } from './history';
import { joinItems } from './joinItems';
import { checkText, findFileProblem } from './pdf';

describe('sprawdzanie pliku', () => {
  it('przepuszcza PDF do 10 MB', async () => {
    const file = new File(['%PDF-1.7', new Uint8Array(MAX_PDF_BYTES - 8)], 'a.pdf');
    expect(await findFileProblem(file)).toBeNull();
  });

  it('odrzuca za duży plik', async () => {
    const file = new File(['%PDF-1.7', new Uint8Array(MAX_PDF_BYTES)], 'a.pdf');
    expect(await findFileProblem(file)).toContain('limit to 10 MB');
  });

  it('odrzuca inny format mimo rozszerzenia .pdf', async () => {
    expect(await findFileProblem(new File(['zwykły tekst'], 'a.pdf'))).toContain(
      'nie jest plik PDF',
    );
  });
});

describe('sprawdzanie tekstu', () => {
  it('rozpoznaje skan i zbyt długi dokument', () => {
    expect(() => checkText(['', ''])).toThrow('skan');
    expect(() => checkText(['a'.repeat(MAX_TEXT_CHARS + 1)])).toThrow('za dużo tekstu');
    expect(() => checkText(['tekst', ''])).not.toThrow();
  });
});

it('oddziela kolumny tabeli, a zwykłe odstępy zostawia', () => {
  const piece = (str: string, width: number, hasEOL = false) => ({
    str,
    width,
    height: str.trim() ? 10 : 0,
    hasEOL,
  });
  const items = [piece('4', 5), piece(' ', 30), piece('2 150,00', 40), piece(' ', 12)];
  expect(joinItems([...items, piece('zł', 10, true), { type: 'endMarkedContent' }])).toBe(
    '4 | 2 150,00 zł',
  );
});

describe('historia', () => {
  const store = new Map<string, string>();
  beforeEach(() => {
    store.clear();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
      removeItem: (key: string) => store.delete(key),
    });
  });

  it('zapisuje, wczytuje i czyści wyniki', () => {
    const entries = addEntry([], analysis);
    saveHistory(entries);
    expect(loadHistory()).toEqual(entries);
    saveHistory([]);
    expect(store.size).toBe(0);
  });

  it('trzyma 10 najnowszych', () => {
    let entries: HistoryEntry[] = [];
    for (let i = 0; i < 12; i++) entries = addEntry(entries, analysis);
    expect(entries).toHaveLength(10);
  });

  it('uszkodzone dane traktuje jak pustą historię', () => {
    store.set('pdf-insight:history', '[{"id":1}]');
    expect(loadHistory()).toEqual([]);
  });
});

it('odmienia liczbę stron', () => {
  expect([1, 2, 5, 12, 22].map(formatPages)).toEqual([
    '1 strona',
    '2 strony',
    '5 stron',
    '12 stron',
    '22 strony',
  ]);
});
