import { expect, it } from 'vitest';
import { MAX_TEXT_CHARS } from '../../shared/schema';
import { factsChunkChars, OVERVIEW_CHUNK_CHARS, splitIntoChunks } from './chunk';

it('krótki dokument zostaje w jednym fragmencie i ma numery stron', () => {
  const chunks = splitIntoChunks(['Pierwsza', 'Druga'], 100);
  expect(chunks).toHaveLength(1);
  expect(chunks[0]).toContain('[page 2]\nDruga');
});

it('oznacza stronę bez tekstu, żeby model nie zgadywał jej treści', () => {
  expect(splitIntoChunks(['Tekst', '  '], 100)[0]).toContain('[page 2]\n(no text layer');
});

it('dzieli po stronach i pilnuje limitu', () => {
  const chunks = splitIntoChunks(['a'.repeat(60), 'b'.repeat(60), 'c'.repeat(250)], 100);
  expect(chunks.every((chunk) => chunk.length <= 100)).toBe(true);
  expect(chunks.join('').match(/c/g)).toHaveLength(250);
});

it.each([500, 2_000, 2_600, 4_100, 6_000, 20_100])(
  'najdłuższy dokument ze stronami po %i znaków mieści się w limicie 50 pytań do AI',
  (pageLength) => {
    const pages = Array.from({ length: Math.floor(MAX_TEXT_CHARS / pageLength) }, () =>
      'x'.repeat(pageLength),
    );
    const facts = splitIntoChunks(pages, factsChunkChars(pages));
    const overviews = splitIntoChunks(pages, OVERVIEW_CHUNK_CHARS);
    expect(facts.length + overviews.length + 1).toBeLessThan(50); // +1 to łączenie opisów
  },
);
