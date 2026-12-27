import type { z } from 'zod';
import {
  analysisSchema,
  fragmentFactsSchema,
  overviewSchema,
  type Analysis,
  type AnalyzeRequest,
} from '../../shared/schema';
import { factsChunkChars, OVERVIEW_CHUNK_CHARS, splitIntoChunks } from './chunk';
import { isAmountInText, isYearInText, mergeFacts } from './facts';
import { factsPrompt, mergePrompt, overviewPrompt, type Prompt } from './prompt';

/** Pyta model i zwraca surowy tekst odpowiedzi. W testach podstawiamy atrapę. */
export type RunModel = (prompt: Prompt, schema: z.ZodType) => Promise<string>;

export class InvalidAiResponseError extends Error {}

function parseAnswer<T>(raw: string, schema: z.ZodType<T>): T | null {
  try {
    const result = schema.safeParse(JSON.parse(raw));
    return result.success ? result.data : null;
  } catch {
    return null; // To nie był JSON.
  }
}

/** Po błędnej odpowiedzi próbuje dokładnie jeszcze raz, potem zgłasza błąd. */
async function askModel<T>(runModel: RunModel, prompt: Prompt, schema: z.ZodType<T>): Promise<T> {
  const first = parseAnswer(await runModel(prompt, schema), schema);
  if (first) return first;
  const second = parseAnswer(await runModel(prompt, schema), schema);
  if (second) return second;
  throw new InvalidAiResponseError();
}

export async function analyze(request: AnalyzeRequest, runModel: RunModel): Promise<Analysis> {
  const { pages, fileName } = request;

  // Opis i fakty to osobne pytania zadane naraz. Model pisze wolno, więc tak jest dużo szybciej.
  const [overviews, factParts] = await Promise.all([
    Promise.all(
      splitIntoChunks(pages, OVERVIEW_CHUNK_CHARS).map((chunk) =>
        askModel(runModel, overviewPrompt(chunk), overviewSchema),
      ),
    ),
    Promise.all(
      splitIntoChunks(pages, factsChunkChars(pages)).map((chunk) =>
        askModel(runModel, factsPrompt(chunk), fragmentFactsSchema),
      ),
    ),
  ]);

  // Krótki dokument ma gotowy opis. Przy długim model składa opisy fragmentów w jeden.
  const [first] = overviews;
  const overview =
    overviews.length === 1 && first
      ? first
      : await askModel(runModel, mergePrompt(overviews), overviewSchema);
  const facts = mergeFacts(factParts);
  const source = pages.join('\n');

  // Nazwę pliku i strony ustala kod. Model ich nie widzi, więc nie może ich pomylić.
  return analysisSchema.parse({
    document: {
      fileName,
      pages: pages.length,
      pagesWithoutText: pages.flatMap((page, index) => (page.trim() ? [] : [index + 1])),
      language: overview.language,
      type: overview.type,
      title: overview.title,
      date: overview.date && isYearInText(overview.date, source) ? overview.date : null,
    },
    summary: overview.summarySentences.join(' '),
    keyPoints: overview.keyPoints,
    entities: facts.entities,
    amounts: facts.amounts.filter((amount) => isAmountInText(amount.value, source)),
    dates: facts.dates
      .filter((item) => isYearInText(item.date, source))
      .toSorted((a, b) => a.date.localeCompare(b.date)),
    keywords: overview.keywords,
  });
}
