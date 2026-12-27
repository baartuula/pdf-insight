import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import { MAX_PDF_BYTES, MAX_TEXT_CHARS } from '../../shared/schema';
import { AppError } from './errors';
import { joinItems } from './joinItems';

/** Sprawdza plik przed odczytem. Zwraca komunikat błędu albo null. */
export async function findFileProblem(file: File): Promise<string | null> {
  if (file.size === 0) return 'Ten plik jest pusty.';
  // Liczy się początek pliku, a nie rozszerzenie: każdy PDF zawiera tam "%PDF-".
  const header = await file.slice(0, 1024).text();
  if (!header.includes('%PDF-')) return 'To nie jest plik PDF. Wybierz dokument w formacie PDF.';
  if (file.size > MAX_PDF_BYTES) {
    const size = (file.size / 1024 / 1024).toLocaleString('pl-PL', { maximumFractionDigits: 1 });
    return `Plik ma ${size} MB, a limit to 10 MB. Zmniejsz go lub podziel na części.`;
  }
  return null;
}

/** Zwraca tekst każdej strony osobno. Plik nie opuszcza przeglądarki. */
export async function readPdfText(
  file: File,
  onPage: (page: number, total: number) => void,
  signal: AbortSignal,
): Promise<string[]> {
  // pdf.js jest duży, więc pobieramy go dopiero przy pierwszym pliku.
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  const task = pdfjs.getDocument({ data: await file.arrayBuffer() });

  try {
    const pdf = await task.promise;
    const pages: string[] = [];
    for (let number = 1; number <= pdf.numPages; number++) {
      signal.throwIfAborted();
      onPage(number, pdf.numPages);
      const page = await pdf.getPage(number);
      const { items } = await page.getTextContent();
      pages.push(joinItems(items));
    }
    checkText(pages);
    return pages;
  } catch (error) {
    if (error instanceof AppError || signal.aborted) throw error;
    if (error instanceof Error && error.name === 'PasswordException') {
      throw new AppError('Ten PDF jest chroniony hasłem. Zapisz kopię bez hasła.', false);
    }
    throw new AppError('Nie udało się odczytać tego PDF-a. Plik może być uszkodzony.', false);
  } finally {
    await task.destroy();
  }
}

export function checkText(pages: string[]): void {
  const length = pages.reduce((sum, page) => sum + page.length, 0);
  if (length === 0) {
    throw new AppError(
      'Ten PDF to skan bez warstwy tekstowej, więc nie ma w nim tekstu do odczytania. Użyj wersji z tekstem, który da się zaznaczyć.',
      false,
    );
  }
  if (length > MAX_TEXT_CHARS) {
    throw new AppError(
      'Ten dokument ma za dużo tekstu (limit to 240 tys. znaków, około 100 stron). Podziel go na części.',
      false,
    );
  }
}
