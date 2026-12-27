import { analyzeRequestSchema, MAX_TEXT_CHARS } from '../../shared/schema';
import { analyze, InvalidAiResponseError } from './analyze';
import { createModel } from './model';

export interface Env {
  AI: Ai;
  RATE_LIMITER: RateLimit;
  ALLOWED_ORIGIN: string;
}

// Znak w UTF-8 zajmuje do 3 bajtów, reszta to zapas na nazwę pliku i składnię JSON.
const MAX_BODY_BYTES = MAX_TEXT_CHARS * 3 + 50_000;

class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

/** Czyta treść po kawałku i przerywa po przekroczeniu limitu, więc nie ufa Content-Length. */
async function readBody(request: Request): Promise<unknown> {
  const decoder = new TextDecoder();
  let size = 0;
  let body = '';

  for await (const chunk of request.body ?? []) {
    size += chunk.byteLength;
    if (size > MAX_BODY_BYTES) {
      throw new HttpError(413, 'TOO_LARGE', 'Dokument ma za dużo tekstu do analizy.');
    }
    body += decoder.decode(chunk, { stream: true });
  }

  try {
    return JSON.parse(body + decoder.decode());
  } catch {
    throw new HttpError(400, 'BAD_REQUEST', 'Zapytanie nie jest poprawnym JSON-em.');
  }
}

async function handleAnalyze(request: Request, env: Env): Promise<Response> {
  const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown';
  const { success } = await env.RATE_LIMITER.limit({ key: ip });
  if (!success) {
    throw new HttpError(429, 'RATE_LIMITED', 'Za dużo analiz naraz. Spróbuj ponownie za minutę.');
  }

  const parsed = analyzeRequestSchema.safeParse(await readBody(request));
  if (!parsed.success) {
    throw new HttpError(400, 'BAD_REQUEST', 'Zapytanie ma niepoprawny format.');
  }

  const length = parsed.data.pages.reduce((sum, page) => sum + page.length, 0);
  if (length > MAX_TEXT_CHARS) {
    throw new HttpError(413, 'TOO_LARGE', 'Dokument ma za dużo tekstu do analizy.');
  }
  if (parsed.data.pages.every((page) => !page.trim())) {
    throw new HttpError(422, 'NO_TEXT', 'Dokument nie zawiera tekstu do analizy.');
  }

  return Response.json(await analyze(parsed.data, createModel(env.AI)));
}

/** Zamienia każdy błąd na bezpieczną odpowiedź. Szczegóły techniczne nie wychodzą na zewnątrz. */
function errorResponse(error: unknown): Response {
  let http = new HttpError(502, 'AI_UNAVAILABLE', 'Usługa AI chwilowo nie odpowiada.');

  if (error instanceof HttpError) {
    http = error;
  } else if (error instanceof InvalidAiResponseError) {
    http = new HttpError(502, 'AI_INVALID', 'AI dwa razy zwróciło niepoprawny wynik.');
  } else if (error instanceof Error && /4006|neurons/i.test(error.message)) {
    http = new HttpError(
      503,
      'DAILY_LIMIT',
      'Dzienny darmowy limit AI się wyczerpał. Odnowi się po północy czasu UTC.',
    );
  } else {
    console.error('Błąd Workers AI:', error);
  }

  return Response.json(
    { error: { code: http.code, message: http.message } },
    { status: http.status },
  );
}

export default {
  async fetch(request, env): Promise<Response> {
    if (request.headers.get('Origin') !== env.ALLOWED_ORIGIN) {
      return new Response('Forbidden', { status: 403 });
    }

    let response: Response;
    if (new URL(request.url).pathname !== '/analyze') {
      response = errorResponse(new HttpError(404, 'NOT_FOUND', 'Nie ma takiego adresu.'));
    } else if (request.method === 'OPTIONS') {
      response = new Response(null, { status: 204 });
    } else if (request.method !== 'POST') {
      response = errorResponse(new HttpError(405, 'METHOD_NOT_ALLOWED', 'Użyj metody POST.'));
    } else {
      response = await handleAnalyze(request, env).catch(errorResponse);
    }

    response.headers.set('Access-Control-Allow-Origin', env.ALLOWED_ORIGIN);
    response.headers.set('Access-Control-Allow-Methods', 'POST');
    response.headers.set('Access-Control-Allow-Headers', 'Content-Type');
    response.headers.set('Vary', 'Origin');
    return response;
  },
} satisfies ExportedHandler<Env>;
