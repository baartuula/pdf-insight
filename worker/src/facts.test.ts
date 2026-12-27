import { expect, it } from 'vitest';
import { facts } from '../../shared/fixtures';
import { isAmountInText, isYearInText, mergeFacts } from './facts';

it.each([
  [184500, 'wynagrodzenie 184 500,00 zł'],
  [68080.5, 'do zapłaty: 68 080,50 zł'],
  [1234567.89, 'total $1,234,567.89'],
  [4200000, 'wzrost o 4,2 mln zł'],
  [14000, 'około 14 tys. zł'],
])('znajduje %d w "%s"', (value, text) => {
  expect(isAmountInText(value, text)).toBe(true);
});

it('nie znajduje kwoty zmyślonej ani policzonej przez model', () => {
  expect(isAmountInText(99999, 'wynagrodzenie 184 500,00 zł')).toBe(false);
  expect(isAmountInText(150, 'faktura 1500 zł')).toBe(false);
  expect(isAmountInText(4000000, 'termin 4 dni, kwota 200 zł')).toBe(false);
});

it('odrzuca rok, którego nie ma w dokumencie', () => {
  expect(isYearInText('2026-03-12', 'zawarta 12.03.2026 r.')).toBe(true);
  expect(isYearInText('1203-03-12', 'zawarta 12.03.2026 r.')).toBe(false);
});

it('łączy fakty: powtórki między fragmentami znikają, a różne fakty z tego samego dnia zostają', () => {
  const day = '2026-10-12';
  const first = {
    ...facts,
    dates: ['start etapu', 'Go-live'].map((context) => ({ date: day, context })),
  };
  const second = { ...facts, dates: [{ date: day, context: 'uruchomienie' }] };
  const merged = mergeFacts([first, second]);
  expect(merged.dates.map((item) => item.context)).toEqual(['start etapu', 'Go-live']);
  expect(merged.amounts).toEqual(facts.amounts);
});

it('usuwa nazwę firmy bez formy prawnej, jeśli jest też pełna', () => {
  const withNames = (organizations: string[]) => ({
    ...facts,
    entities: { organizations, people: [] },
  });
  const merged = mergeFacts([
    withNames(['Kwadrat Software S.A.', 'Bank Polski']),
    withNames(['Kwadrat Software', 'Bank Polski Leasing']),
  ]);
  expect(merged.entities.organizations).toEqual([
    'Kwadrat Software S.A.',
    'Bank Polski',
    'Bank Polski Leasing',
  ]);
});
