import { describe, expect, it } from 'vitest';
import { analysis, facts, overview } from './fixtures';
import { analysisSchema, factsSchema, overviewSchema } from './schema';

const isValidOverview = (change: object) =>
  overviewSchema.safeParse({ ...overview, ...change }).success;
const areValidFacts = (change: object) => factsSchema.safeParse({ ...facts, ...change }).success;

describe('schemat wyniku', () => {
  it('przyjmuje poprawny wynik', () => {
    expect(analysisSchema.parse(analysis)).toEqual(analysis);
  });

  it('przyjmuje brak informacji jako null i puste listy', () => {
    expect(isValidOverview({ title: null, date: null, keywords: [] })).toBe(true);
    expect(areValidFacts({ amounts: [], dates: [] })).toBe(true);
  });

  it.each(['01.09.2026', '2026-02-30', '2026-09', ''])('odrzuca datę "%s"', (date) => {
    expect(isValidOverview({ date })).toBe(false);
    expect(areValidFacts({ dates: [{ date, context: 'termin' }] })).toBe(false);
  });

  it.each(['zł', 'pln', 'XYZ', ''])('odrzuca walutę "%s"', (currency) => {
    expect(areValidFacts({ amounts: [{ value: 1, currency, context: 'opłata' }] })).toBe(false);
  });

  it('odrzuca kwotę zapisaną jako tekst', () => {
    expect(
      areValidFacts({ amounts: [{ value: '12 500,00', currency: 'PLN', context: 'opłata' }] }),
    ).toBe(false);
  });

  it('odrzuca typ dokumentu spoza listy i pełną nazwę języka', () => {
    expect(isValidOverview({ type: 'contract' })).toBe(false);
    expect(isValidOverview({ language: 'polski' })).toBe(false);
  });

  it('pilnuje 3-5 zdań i 3-7 punktów', () => {
    const list = (length: number) => Array.from({ length }, (_, i) => `Pozycja ${i}`);
    expect(isValidOverview({ summarySentences: list(2) })).toBe(false);
    expect(isValidOverview({ summarySentences: list(6) })).toBe(false);
    expect(isValidOverview({ keyPoints: list(2) })).toBe(false);
    expect(isValidOverview({ keyPoints: list(8) })).toBe(false);
  });

  it('odrzuca wynik bez wymaganego pola', () => {
    expect(analysisSchema.safeParse({ ...analysis, entities: undefined }).success).toBe(false);
  });
});
