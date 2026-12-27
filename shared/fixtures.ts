import type { Analysis, Facts, Overview } from './schema';

// Poprawne dane do testów. Każdy test psuje w nich jedną rzecz.

export const overview: Overview = {
  language: 'pl',
  type: 'umowa',
  title: 'Umowa serwisowa',
  date: '2026-09-01',
  summarySentences: ['Umowa dotyczy serwisu.', 'Trwa 12 miesięcy.', 'Kosztuje 12 500 zł.'],
  keyPoints: ['Okres 12 miesięcy', 'Płatność w 14 dni', 'Reakcja w 4 godziny'],
  keywords: ['serwis', 'SLA'],
};

export const facts: Facts = {
  entities: { organizations: ['Przykład sp. z o.o.'], people: [] },
  amounts: [{ value: 12500, currency: 'PLN', context: 'wynagrodzenie' }],
  dates: [{ date: '2026-10-01', context: 'termin płatności' }],
};

export const analysis: Analysis = {
  document: {
    fileName: 'umowa.pdf',
    pages: 4,
    pagesWithoutText: [],
    language: 'pl',
    type: 'umowa',
    title: 'Umowa serwisowa',
    date: '2026-09-01',
  },
  summary: 'Umowa dotyczy serwisu. Trwa 12 miesięcy. Kosztuje 12 500 zł.',
  keyPoints: overview.keyPoints,
  ...facts,
  keywords: overview.keywords,
};
