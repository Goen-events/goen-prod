// Claude via the official Anthropic SDK. Secret: ANTHROPIC_API_KEY.
// ANTHROPIC_MODEL can override the model (e.g. to compare cost/quality while testing).
import Anthropic from 'npm:@anthropic-ai/sdk@^0';
import { zodOutputFormat } from 'npm:@anthropic-ai/sdk@^0/helpers/zod';
import type { z } from 'npm:zod@^4';
import { env } from './http.ts';

let client: Anthropic | null = null;
const anthropic = () => (client ??= new Anthropic({ apiKey: env('ANTHROPIC_API_KEY') }));
const model = () => Deno.env.get('ANTHROPIC_MODEL') ?? 'claude-opus-5-5';

/**
 * One structured call: Claude's reply is validated against `schema`.
 * Effort is low: these are short notes, and the reply should be fast.
 * Server-side fallback re-runs a declined request on another model inside the same call.
 */
export async function claudeJson<T extends z.ZodType>(system: string, user: string, schema: T, maxTokens = 4000): Promise<z.infer<T>> {
  const res = await anthropic().beta.messages.parse({
    model: model(),
    max_tokens: maxTokens,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    system,
    messages: [{ role: 'user', content: user }],
    output_config: { effort: 'low', format: zodOutputFormat(schema) },
  });
  if (res.stop_reason === 'refusal') throw new Error('Claude declined this request');
  if (!res.parsed_output) throw new Error(`No structured output (stop_reason ${res.stop_reason})`);
  return res.parsed_output;
}
