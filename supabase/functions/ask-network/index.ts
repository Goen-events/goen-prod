// "Ask about my network": answers only from the caller's own notes (RLS + security invoker).
// Search uses Supabase's built-in gte-small embeddings; the answer is written by Claude. Secret: ANTHROPIC_API_KEY.
import { z } from 'npm:zod@^4';
import { claudeJson } from '../_shared/claude.ts';
import { embed } from '../_shared/embed.ts';
import type { SupabaseClient } from 'jsr:@supabase/supabase-js@2';
import { handler, json, limitUsage, requireUser } from '../_shared/http.ts';

/** Embed the caller's notes that have no embedding yet (new notes since last ask). */
async function backfill(sb: SupabaseClient) {
  const { data: pending } = await sb.from('notes').select('id, text').is('embedding', null).limit(100);
  if (!pending?.length) return;
  const vectors = await embed(pending.map((n) => n.text));
  await Promise.all(pending.map((n, i) => sb.from('notes').update({ embedding: JSON.stringify(vectors[i]) }).eq('id', n.id)));
}

handler(async (req) => {
  const { sb, user } = await requireUser(req);
  const { question } = await req.json().catch(() => ({}));
  if (!question || typeof question !== 'string') return json({ error: 'Ask a question' }, 400);
  if (question.length > 1000) return json({ error: 'Question is too long' }, 400);
  await limitUsage(user.id, 'claude-ask', 150);
  await backfill(sb);
  const [q] = await embed([question]);
  const { data: hits, error } = await sb.rpc('match_notes', { query_embedding: JSON.stringify(q), match_count: 12 });
  if (error) return json({ error: error.message }, 400);
  if (!hits?.length) return json({ answer: 'Nothing in your notes matches that yet. Try a company, a city or a skill.', people: [] });
  const ids = [...new Set((hits ?? []).map((h: any) => h.contact_id))];
  const { data: people } = await sb.from('contacts').select('id, display_name, headline, company').in('id', ids);
  const name = (id: string) => people?.find((p) => p.id === id)?.display_name ?? 'Someone';
  const facts = (hits ?? []).map((h: any) => `- ${h.contact_id} | ${name(h.contact_id)}: ${h.text} (${h.source}, ${h.captured_at.slice(0, 10)})`).join('\n');
  const Answer = z.object({
    answer: z.string().describe('2-4 sentences. Name people, say why each fits, and mention when the note was written'),
    contactIds: z.array(z.string()).describe('ids of the people the answer names, best first'),
  });
  const out = await claudeJson(
    'Answer the question using only these notes the user wrote about their own contacts. If the notes do not answer it, say so plainly and suggest what to search for instead. Never offer to message anyone for them.',
    `Notes (contact id, name, note, source, date):\n${facts || '(none)'}\n\nQuestion: ${question}`,
    Answer,
  );
  const answer = out.answer;
  const ranked = out.contactIds.map((id) => people?.find((p) => p.id === id)).filter(Boolean);
  return json({ answer, people: ranked });
});
