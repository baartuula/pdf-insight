import type { Facts } from '../../shared/schema';

function uniqueBy<T>(items: T[], key: (item: T) => string): T[] {
  const seen = new Map<string, T>();
  for (const item of items) {
    const id = key(item).toLowerCase();
    if (!seen.has(id)) seen.set(id, item);
  }
  return [...seen.values()];
}

/** Łączy fakty z fragmentów w kodzie, bez modelu, żeby żadna kwota nie zginęła przy skracaniu. */
export function mergeFacts(parts: Facts[]): Facts {
  return {
    entities: {
      organizations: uniqueBy(
        parts.flatMap((part) => part.entities.organizations),
        (name) => name,
      ),
      people: uniqueBy(
        parts.flatMap((part) => part.entities.people),
        (name) => name,
      ),
    },
    amounts: uniqueBy(
      parts.flatMap((part) => part.amounts),
      (item) => `${item.value}|${item.currency}|${item.context}`,
    ),
    dates: uniqueBy(
      parts.flatMap((part) => part.dates),
      (item) => `${item.date}|${item.context}`,
    ),
  };
}

const SCALES: [number, string][] = [
  [1, ''],
  [1e3, '\\s*(tys|thousand|k)'],
  [1e6, '\\s*(mln|million|m)'],
  [1e9, '\\s*(mld|billion|bn)'],
];

/**
 * Sprawdza, czy kwota naprawdę jest w dokumencie. Zna zapisy "184 500,00", "1,234.50" i "4,2 mln".
 * Nie sprawdza opisu kwoty, tylko łapie liczby zmyślone albo policzone przez model.
 */
export function isAmountInText(value: number, text: string): boolean {
  return SCALES.some(([scale, unit]) => {
    const [whole = '', fraction] = String(Math.abs(value) / scale).split('.');
    const grouped = whole.replace(/\B(?=(\d{3})+$)/g, "[\\s.,'’]?");
    const decimals = fraction ? `[.,]${fraction}0*` : '([.,]0+)?';
    return new RegExp(`(?<!\\d)${grouped}${decimals}(?!\\d)${unit}`, 'i').test(text);
  });
}
