import { z } from 'zod';
import type { RunModel } from './analyze';

export const MODEL = '@cf/google/gemma-4-26b-a4b-it';

const completionSchema = z.object({
  choices: z.array(z.object({ message: z.object({ content: z.string().nullable() }) })).min(1),
});

/** Schemat dla modelu. Workers AI nie przyjmuje naraz `format` i `pattern`, zostaje `pattern`. */
function toModelSchema(schema: z.ZodType) {
  return z.toJSONSchema(schema, {
    override: ({ jsonSchema }) => {
      delete jsonSchema.format;
    },
  });
}

/** Łączy analizę z Workers AI. Wymusza JSON zgodny ze schematem i wyłącza "głośne myślenie". */
export function createModel(ai: Ai): RunModel {
  return async (prompt, schema) => {
    const response = await ai.run(MODEL, {
      messages: [
        { role: 'system', content: prompt.system },
        { role: 'user', content: prompt.user },
      ],
      response_format: {
        type: 'json_schema',
        json_schema: { name: 'analysis', schema: toModelSchema(schema), strict: true },
      },
      chat_template_kwargs: { enable_thinking: false },
      // Zwykła odpowiedź ma poniżej 1500 tokenów. Limit ucina odpowiedź, która się zapętliła.
      max_completion_tokens: 2500,
      temperature: 0,
    });
    return completionSchema.parse(response).choices[0]?.message.content ?? '';
  };
}
