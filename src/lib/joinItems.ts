interface TextPiece {
  str: string;
  width: number;
  height: number;
  hasEOL: boolean;
}

/**
 * Składa kawałki tekstu ze strony. Odstęp szerszy niż 1,5 wysokości pisma to
 * granica kolumny tabeli (w tekście wyjustowanym odstępy są mniejsze).
 * Bez znaku "|" model czytał "4 szt." i "2 150,00" jako jedną liczbę.
 */
export function joinItems(items: (TextPiece | object)[]): string {
  let text = '';
  let fontHeight = 0;
  for (const item of items) {
    if (!('str' in item)) continue; // Znaczniki struktury nie mają tekstu.
    const isColumnGap = !item.str.trim() && item.width > 1.5 * fontHeight;
    text += isColumnGap ? ' | ' : item.str;
    if (item.hasEOL) text += '\n';
    if (item.height > 0) fontHeight = item.height;
  }
  return text.trim();
}
