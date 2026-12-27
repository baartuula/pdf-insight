// Do opisu model potrzebuje szerokiego kontekstu.
export const OVERVIEW_CHUNK_CHARS = 40_000;

/**
 * Fakty model wypisuje tym szybciej, im mniejsze fragmenty czyta równolegle. Długi dokument
 * dostaje większe fragmenty, bo darmowy plan pozwala na 50 pytań do AI w jednym żądaniu.
 * Dwa sąsiednie fragmenty są razem dłuższe niż limit, więc 1/18 tekstu daje najwyżej 37 pytań.
 */
export function factsChunkChars(pages: string[]): number {
  return Math.max(3_000, Math.ceil(pages.join('').length / 18));
}

/** Składa strony w fragmenty nie dłuższe niż limit. Tnie w środku strony tylko, gdy musi. */
export function splitIntoChunks(pages: string[], limit: number): string[] {
  const chunks: string[] = [];
  let current = '';

  pages.forEach((page, index) => {
    const body = page.trim() || '(no text layer: scan or image)';
    const labelled = `[page ${index + 1}]\n${body}\n\n`;

    for (let start = 0; start < labelled.length; start += limit) {
      const part = labelled.slice(start, start + limit);
      if (current && current.length + part.length > limit) {
        chunks.push(current);
        current = '';
      }
      current += part;
    }
  });

  if (current) chunks.push(current);
  return chunks;
}
