import { describe, expect, it, vi } from 'vitest';
import { facts, overview } from '../../shared/fixtures';
import { analysisSchema, MAX_TEXT_CHARS } from '../../shared/schema';
import worker, { type Env } from './index';

const ORIGIN = 'https://demo.example';
const body = { fileName: 'umowa.pdf', pages: ['Wynagrodzenie: 12 500,00 zł'] };

function setup({
  allowed = true,
  ai = async (): Promise<unknown> => aiAnswer({ ...overview, ...facts }),
} = {}) {
  const run = vi.fn(ai);
  const env = {
    AI: { run },
    RATE_LIMITER: { limit: async () => ({ success: allowed }) },
    ALLOWED_ORIGIN: ORIGIN,
  } as unknown as Env;

  const send = (init: { method?: string; origin?: string; body?: unknown } = {}) => {
    const method = init.method ?? 'POST';
    return worker.fetch(
      new Request('https://api.example/analyze', {
        method,
        headers: { Origin: init.origin ?? ORIGIN },
        ...(method === 'POST' && { body: JSON.stringify(init.body ?? body) }),
      }) as Parameters<typeof worker.fetch>[0],
      env,
    );
  };
  return { run, send };
}

const aiAnswer = (output: unknown) => ({
  choices: [{ message: { content: JSON.stringify(output) } }],
});

describe('Worker', () => {
  it('zwraca wynik zgodny ze schematem', async () => {
    const response = await setup().send();
    expect(response.status).toBe(200);
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe(ORIGIN);
    expect(analysisSchema.safeParse(await response.json()).success).toBe(true);
  });

  it('odpowiada na zapytanie wstępne CORS', async () => {
    const response = await setup().send({ method: 'OPTIONS' });
    expect(response.status).toBe(204);
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe(ORIGIN);
  });

  it('odrzuca inne domeny i nie wywołuje AI', async () => {
    const { run, send } = setup();
    const response = await send({ origin: 'https://obca.example' });
    expect(response.status).toBe(403);
    expect(response.headers.get('Access-Control-Allow-Origin')).toBeNull();
    expect(run).not.toHaveBeenCalled();
  });

  it('pilnuje limitu żądań na IP', async () => {
    const { run, send } = setup({ allowed: false });
    expect((await send()).status).toBe(429);
    expect(run).not.toHaveBeenCalled();
  });

  it.each([
    ['za dużo znaków', 'a'.repeat(MAX_TEXT_CHARS + 1)],
    ['za duża treść w bajtach', 'ż'.repeat(MAX_TEXT_CHARS * 2)],
  ])('odrzuca zbyt długi dokument: %s', async (_name, page) => {
    const { run, send } = setup();
    expect((await send({ body: { ...body, pages: [page] } })).status).toBe(413);
    expect(run).not.toHaveBeenCalled();
  });

  it('odrzuca zły format i dokument bez tekstu', async () => {
    expect((await setup().send({ body: { pages: 'tekst' } })).status).toBe(400);
    expect((await setup().send({ body: { ...body, pages: ['', ' '] } })).status).toBe(422);
  });

  it('po dwóch złych odpowiedziach AI zwraca czytelny błąd', async () => {
    const { run, send } = setup({ ai: async () => aiAnswer({ type: 'umowa' }) });
    const response = await send();
    expect(response.status).toBe(502);
    expect(await response.json()).toMatchObject({ error: { code: 'AI_INVALID' } });
    expect(run).toHaveBeenCalledTimes(4); // dwa pytania, każde ponowione raz;
  });

  it('nie zdradza szczegółów awarii, ale rozpoznaje dzienny limit', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const fail = (message: string) =>
      setup({
        ai: async () => {
          throw new Error(message);
        },
      }).send();

    const crash = await fail('tajny szczegół');
    expect(crash.status).toBe(502);
    expect(await crash.text()).not.toContain('tajny');
    expect((await fail('4006: daily free allocation of 10,000 neurons')).status).toBe(503);
  });
});
