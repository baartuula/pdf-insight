import { expect, it } from 'vitest';
import { isAmountInText } from './facts';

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
