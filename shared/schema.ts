import { z } from 'zod';

// Jedno źródło prawdy o danych. Korzystają z niego Worker i przeglądarka.

export const MAX_PDF_BYTES = 10 * 1024 * 1024;
// Około 80 stron. Dłuższy tekst nie zmieściłby się w limicie czasu i darmowych pytań do AI.
export const MAX_TEXT_CHARS = 200_000;

const text = z.string().trim().min(1);
const isoDate = z.iso.date();

const currencies = new Set(Intl.supportedValuesOf('currency'));
const currency = z.string().refine((code) => currencies.has(code), 'Waluta spoza ISO 4217');

export const documentTypes = ['faktura', 'umowa', 'oferta', 'raport', 'inne'] as const;

const amountSchema = z.object({ value: z.number(), currency, context: text });
const dateSchema = z.object({ date: isoDate, context: text });

/** Fakty z całego dokumentu. */
export const factsSchema = z.object({
  entities: z.object({ organizations: z.array(text), people: z.array(text) }),
  amounts: z.array(amountSchema),
  dates: z.array(dateSchema),
});

const description = {
  language: z.string().regex(/^[a-z]{2}$/, 'Język musi być kodem ISO 639-1'),
  type: z.enum(documentTypes),
  title: text.nullable(),
  date: isoDate.nullable(),
};

/**
 * Pierwsze pytanie do modelu: fakty z jednego fragmentu. Limity pilnują czasu odpowiedzi,
 * bo prośbę "najwyżej 10" w samym prompcie model ignorował.
 */
export const fragmentFactsSchema = factsSchema.extend({
  amounts: z.array(amountSchema).max(10),
  dates: z.array(dateSchema).max(15),
});

/** Drugie pytanie do modelu: opis całości. Zdania są osobno, żeby schemat pilnował ich liczby (3-5). */
export const overviewSchema = z.object({
  ...description,
  summarySentences: z.array(text).min(3).max(5),
  keyPoints: z.array(text).min(3).max(7),
  keywords: z.array(text),
});

/** Końcowy wynik: format z briefu plus jedno dodane pole, pagesWithoutText. */
export const analysisSchema = z.object({
  document: z.object({
    fileName: text,
    pages: z.number().int().positive(),
    pagesWithoutText: z.array(z.number().int().positive()),
    ...description,
  }),
  summary: text,
  keyPoints: z.array(text).min(3).max(7),
  ...factsSchema.shape,
  keywords: z.array(text),
});

/** Zapytanie do Workera: tekst każdej strony osobno, w kolejności. */
export const analyzeRequestSchema = z.object({
  fileName: text.max(255),
  pages: z.array(z.string()).min(1).max(2000),
});

export const errorResponseSchema = z.object({
  error: z.object({ code: z.string(), message: z.string() }),
});

export type Overview = z.infer<typeof overviewSchema>;
export type Facts = z.infer<typeof factsSchema>;
export type Analysis = z.infer<typeof analysisSchema>;
export type AnalyzeRequest = z.infer<typeof analyzeRequestSchema>;
export type DocumentType = (typeof documentTypes)[number];
