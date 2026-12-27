import {
  analysisSchema,
  errorResponseSchema,
  type Analysis,
  type AnalyzeRequest,
} from '../../shared/schema';
import { AppError } from '../lib/errors';

const API_URL = import.meta.env.VITE_API_URL;
const TIMEOUT_MS = 90_000;

/** Wysyła tekst do Workera i sprawdza odpowiedź schematem, zanim cokolwiek pokażemy. */
export async function requestAnalysis(
  request: AnalyzeRequest,
  signal: AbortSignal,
): Promise<Analysis> {
  if (!API_URL) throw new AppError('Aplikacja nie ma ustawionego adresu API.', false);

  let status: number;
  let body: unknown;
  try {
    const response = await fetch(`${API_URL}/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
    });
    status = response.status;
    body = await response.json();
  } catch (error) {
    if (signal.aborted) throw error;
    if (error instanceof DOMException && error.name === 'TimeoutError') {
      throw new AppError('Analiza trwa zbyt długo. Spróbuj ponownie.', true);
    }
    throw new AppError('Brak połączenia z usługą analizy. Sprawdź internet.', true);
  }

  if (status !== 200) {
    const parsed = errorResponseSchema.safeParse(body);
    throw new AppError(
      parsed.success ? parsed.data.error.message : 'Usługa analizy zwróciła błąd.',
      true,
    );
  }

  const result = analysisSchema.safeParse(body);
  if (!result.success) throw new AppError('Wynik analizy ma niepoprawny format.', true);
  return result.data;
}
