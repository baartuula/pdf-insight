export const CHUNK_CHARS = 40_000;

/** Składa strony w fragmenty nie dłuższe niż limit. Tnie w środku strony tylko, gdy musi. */
export function splitIntoChunks(pages: string[], limit = CHUNK_CHARS): string[] {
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
