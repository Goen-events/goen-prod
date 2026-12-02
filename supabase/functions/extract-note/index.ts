// Splits a spoken/typed note into separate context and reminder. Never saves anything:
// the app shows the split for the user to edit, then saves.
import { claude, parseJson } from '../_shared/claude.ts';
import { handler, json, requireUser } from '../_shared/http.ts';

const SYSTEM = `You split a note someone wrote about a person they met into JSON:
{"personName": string|null, "context": string|null, "reminder": {"text": string, "why": string, "dueInDays": number}|null}
- context: facts about the person (what they do, what they need, how they met). Keep the user's words.
- reminder: only if the user says they want to do something. "why" is a short reason. Default dueInDays 1.
- Never invent facts. Reply with JSON only.`;

handler(async (req) => {
  const { sb } = await requireUser(req);
  const { text, audioUrl } = await req.json();
  let input = text as string | undefined;
  if (!input && audioUrl) {
    // TODO(phase 2): server-side speech-to-text fallback when on-device recognition is unavailable.
    return json({ error: 'Audio transcription not configured' }, 501);
  }
  if (!input) return json({ error: 'No text' }, 400);
  const { data: contacts } = await sb.from('contacts').select('id, display_name').limit(2000);
  const out = parseJson<{ personName: string | null; context: string | null; reminder: { text: string; why: string; dueInDays: number } | null }>(await claude(SYSTEM, input));
  const match = out.personName ? contacts?.find((c) => c.display_name.toLowerCase().startsWith(out.personName!.toLowerCase())) : undefined;
  return json({ ...out, contactId: match?.id ?? null, reminder: out.reminder ? { ...out.reminder, dueAt: new Date(Date.now() + out.reminder.dueInDays * 864e5).toISOString() } : null });
});
