// "Ask about my network": answers only from the caller's own notes (RLS + security invoker).
// Secrets: ANTHROPIC_API_KEY, EMBEDDINGS_API_KEY (Voyage).
import { claude } from '../_shared/claude.ts';
import { env, handler, json, requireUser } from '../_shared/http.ts';

async function embed(text: string): Promise<number[]> {
  const r = await fetch('https://api.voyageai.com/v1/embeddings', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env('EMBEDDINGS_API_KEY')}`, 'content-type': 'application/json' },
    body: JSON.stringify({ model: 'voyage-3', input: [text] }),
  });
  if (!r.ok) throw new Error(`Embeddings ${r.status}`);
  return (await r.json()).data[0].embedding;
}

handler(async (req) => {
  const { sb } = await requireUser(req);
  const { question } = await req.json();
  const { data: hits, error } = await sb.rpc('match_notes', { query_embedding: await embed(question), match_count: 12 });
  if (error) return json({ error: error.message }, 400);
  const ids = [...new Set((hits ?? []).map((h: any) => h.contact_id))];
  const { data: people } = await sb.from('contacts').select('id, display_name, headline, company').in('id', ids);
  const name = (id: string) => people?.find((p) => p.id === id)?.display_name ?? 'Someone';
  const facts = (hits ?? []).map((h: any) => `- ${name(h.contact_id)}: ${h.text} (${h.source}, ${h.captured_at.slice(0, 10)})`).join('\n');
  const answer = await claude(
    'Answer the question using only these notes the user wrote about their own contacts. Name people, say why, and cite the note date. If the notes do not answer it, say so. Never suggest sending a message for them.',
    `Notes:\n${facts || '(none)'}\n\nQuestion: ${question}`,
  );
  return json({ answer, people: people ?? [] });
});
