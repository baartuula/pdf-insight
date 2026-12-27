import type { Facts } from '../../shared/schema';

const lower = (text: string) => text.toLowerCase();

/** Pomija to, co wypisał już wcześniejszy fragment, np. datę umowy z nagłówka każdej strony. */
function mergeLists<T>(lists: T[][], key: (item: T) => string): T[] {
  const seen = new Set<string>();
  return lists.flatMap((list) => {
    const fresh = list.filter((item) => !seen.has(key(item)));
    fresh.forEach((item) => seen.add(key(item)));
    return fresh;
  });
}

const LEGAL_FORM = /^\s(sp\.|s\.\s?[ackj]\.|ltd|llc|inc|plc|gmbh|ag\b)/i;

/** Usuwa "Kwadrat Software", gdy na liście jest też "Kwadrat Software S.A.". */
function dropShortNames(names: string[]): string[] {
  const isShortFormOf = (name: string, other: string) =>
    lower(other).startsWith(lower(name)) && LEGAL_FORM.test(other.slice(name.length));
  return names.filter((name) => !names.some((other) => isShortFormOf(name, other)));
}

/** Łączy fakty w kodzie, bez modelu, żeby żadna kwota nie zginęła przy skracaniu. */
export function mergeFacts(parts: Facts[]): Facts {
  return {
    entities: {
      organizations: dropShortNames(
        mergeLists(
          parts.map((part) => part.entities.organizations),
          lower,
        ),
      ),
      people: mergeLists(
        parts.map((part) => part.entities.people),
        lower,
      ),
    },
    amounts: mergeLists(
      parts.map((part) => part.amounts),
      (item) => `${item.value} ${item.currency}`,
    ),
    dates: mergeLists(
      parts.map((part) => part.dates),
      (item) => item.date,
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
 * Kwoty 150 w zapisie "2 150" nie odrzuci: spacja może też oddzielać dwie różne liczby.
 */
export function isAmountInText(value: number, text: string): boolean {
  return SCALES.some(([scale, unit]) => {
    const [whole = '', fraction] = String(Math.abs(value) / scale).split('.');
    const grouped = whole.replace(/\B(?=(\d{3})+$)/g, "[\\s.,'’]?");
    const decimals = fraction ? `[.,]${fraction}0*` : '([.,]0+)?';
    return new RegExp(`(?<!\\d)${grouped}${decimals}(?!\\d)${unit}`, 'i').test(text);
  });
}

/** Rok daty musi być w dokumencie. Łapie np. "12.03.2026" odczytane jako rok 1203. */
export function isYearInText(isoDate: string, text: string): boolean {
  return new RegExp(`(?<!\\d)${isoDate.slice(0, 4)}(?!\\d)`).test(text);
}
