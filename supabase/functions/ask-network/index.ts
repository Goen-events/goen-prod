// "Ask about my network": answers only from the caller's own notes (RLS + security invoker).
// Secrets: ANTHROPIC_API_KEY, ANTHROPIC_MODEL, EMBEDDINGS_API_KEY (Voyage).
import { claude } from '../_shared/claude.ts';
import { embed } from '../_shared/embed.ts';
import type { SupabaseClient } from 'jsr:@supabase/supabase-js@2';
import { handler, json, requireUser } from '../_shared/http.ts';

/** Embed the caller's notes that have no embedding yet (new notes since last ask). */
async function backfill(sb: SupabaseClient) {
  const { data: pending } = await sb.from('notes').select('id, text').is('embedding', null).limit(100);
  if (!pending?.length) return;
  const vectors = await embed(pending.map((n) => n.text));
  await Promise.all(pending.map((n, i) => sb.from('notes').update({ embedding: JSON.stringify(vectors[i]) }).eq('id', n.id)));
}

handler(async (req) => {
  const { sb } = await requireUser(req);
  const { question } = await req.json();
  if (!question || typeof question !== 'string') return json({ error: 'Ask a question' }, 400);
  await backfill(sb);
  const [q] = await embed([question], 'query');
  const { data: hits, error } = await sb.rpc('match_notes', { query_embedding: JSON.stringify(q), match_count: 12 });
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
