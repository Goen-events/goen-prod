import { env } from './http.ts';

/** Voyage embeddings (1024 dims, matches notes.embedding). Secret: EMBEDDINGS_API_KEY. */
export async function embed(texts: string[], inputType: 'query' | 'document' = 'document'): Promise<number[][]> {
  const r = await fetch('https://api.voyageai.com/v1/embeddings', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env('EMBEDDINGS_API_KEY')}`, 'content-type': 'application/json' },
    body: JSON.stringify({ model: 'voyage-3', input: texts, input_type: inputType }),
  });
  if (!r.ok) throw new Error(`Embeddings ${r.status}`);
  return (await r.json()).data.map((d: { embedding: number[] }) => d.embedding);
}
