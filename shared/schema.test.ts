import { describe, expect, it } from 'vitest';
import { analysis, modelOutput } from './fixtures';
import { analysisSchema, modelOutputSchema } from './schema';

const isValid = (change: object) =>
  modelOutputSchema.safeParse({ ...modelOutput, ...change }).success;

describe('schemat wyniku', () => {
  it('przyjmuje poprawny wynik', () => {
    expect(analysisSchema.parse(analysis)).toEqual(analysis);
  });

  it('przyjmuje brak informacji jako null i puste listy', () => {
    expect(isValid({ title: null, date: null, amounts: [], dates: [], keywords: [] })).toBe(true);
  });

  it.each(['01.09.2026', '2026-02-30', '2026-09', ''])('odrzuca datę "%s"', (date) => {
    expect(isValid({ date })).toBe(false);
    expect(isValid({ dates: [{ date, context: 'termin' }] })).toBe(false);
  });

  it.each(['zł', 'pln', 'XYZ', ''])('odrzuca walutę "%s"', (currency) => {
    expect(isValid({ amounts: [{ value: 1, currency, context: 'opłata' }] })).toBe(false);
  });

  it('odrzuca kwotę zapisaną jako tekst', () => {
    expect(isValid({ amounts: [{ value: '12 500,00', currency: 'PLN', context: 'opłata' }] })).toBe(
      false,
    );
  });

  it('odrzuca typ dokumentu spoza listy i pełną nazwę języka', () => {
    expect(isValid({ type: 'contract' })).toBe(false);
    expect(isValid({ language: 'polski' })).toBe(false);
  });

  it('pilnuje 3-5 zdań i 3-7 punktów', () => {
    const list = (length: number) => Array.from({ length }, (_, i) => `Pozycja ${i}`);
    expect(isValid({ summarySentences: list(2) })).toBe(false);
    expect(isValid({ summarySentences: list(6) })).toBe(false);
    expect(isValid({ keyPoints: list(2) })).toBe(false);
    expect(isValid({ keyPoints: list(8) })).toBe(false);
  });

  it('odrzuca wynik bez wymaganego pola', () => {
    expect(analysisSchema.safeParse({ ...analysis, entities: undefined }).success).toBe(false);
  });
});
