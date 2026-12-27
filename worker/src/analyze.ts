import type { z } from 'zod';
import {
  analysisSchema,
  factsSchema,
  overviewSchema,
  type Analysis,
  type AnalyzeRequest,
} from '../../shared/schema';
import { splitIntoChunks } from './chunk';
import { isAmountInText, mergeFacts } from './facts';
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
  const chunks = splitIntoChunks(request.pages);

  // Opis i fakty to osobne pytania zadane naraz. Model pisze wolno, więc tak jest dużo szybciej.
  const [overviews, factParts] = await Promise.all([
    Promise.all(chunks.map((chunk) => askModel(runModel, overviewPrompt(chunk), overviewSchema))),
    Promise.all(chunks.map((chunk) => askModel(runModel, factsPrompt(chunk), factsSchema))),
  ]);

  // Krótki dokument ma gotowy opis. Przy długim model składa opisy fragmentów w jeden.
  const [first] = overviews;
  const overview =
    overviews.length === 1 && first
      ? first
      : await askModel(runModel, mergePrompt(overviews), overviewSchema);
  const facts = mergeFacts(factParts);
  const source = request.pages.join('\n');

  // Nazwę pliku i strony ustala kod. Model ich nie widzi, więc nie może ich pomylić.
  return analysisSchema.parse({
    document: {
      fileName: request.fileName,
      pages: request.pages.length,
      pagesWithoutText: request.pages.flatMap((page, index) => (page.trim() ? [] : [index + 1])),
      language: overview.language,
      type: overview.type,
      title: overview.title,
      date: overview.date,
    },
    summary: overview.summarySentences.join(' '),
    keyPoints: overview.keyPoints,
    entities: facts.entities,
    amounts: facts.amounts.filter((amount) => isAmountInText(amount.value, source)),
    dates: facts.dates.toSorted((a, b) => a.date.localeCompare(b.date)),
    keywords: overview.keywords,
  });
}
