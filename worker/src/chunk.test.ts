import { expect, it } from 'vitest';
import { splitIntoChunks } from './chunk';

it('krótki dokument zostaje w jednym fragmencie i ma numery stron', () => {
  const chunks = splitIntoChunks(['Pierwsza', 'Druga']);
  expect(chunks).toHaveLength(1);
  expect(chunks[0]).toContain('[page 2]\nDruga');
});

it('oznacza stronę bez tekstu, żeby model nie zgadywał jej treści', () => {
  expect(splitIntoChunks(['Tekst', '  '])[0]).toContain('[page 2]\n(no text layer');
});

it('dzieli po stronach i pilnuje limitu', () => {
  const chunks = splitIntoChunks(['a'.repeat(60), 'b'.repeat(60), 'c'.repeat(250)], 100);
  expect(chunks.every((chunk) => chunk.length <= 100)).toBe(true);
  expect(chunks.join('').match(/c/g)).toHaveLength(250);
});
