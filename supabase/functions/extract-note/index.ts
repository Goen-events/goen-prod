// Splits a spoken/typed note into separate context and a reminder (rule 3). Never saves:
// the app shows the split for the user to check and edit, then saves.
import { z } from 'npm:zod@^4';
import { claudeJson } from '../_shared/claude.ts';
import { handler, json, requireUser } from '../_shared/http.ts';

const Split = z.object({
  personName: z.string().nullable().describe('Full name of the person the note is about, as written, or null'),
  contactId: z.string().nullable().describe('id from the contact list if the person clearly matches one, else null'),
  context: z.string().nullable().describe('What the user knows about the person, in their own words, tidied into short sentences'),
  reminder: z
    .object({
      text: z.string().describe('Short action, e.g. "Message Angela"'),
      why: z.string().describe('The reason, e.g. "About the coffee you promised"'),
      dueDate: z.string().describe('YYYY-MM-DD in the user timezone'),
      dueHour: z.number().int().describe('0-23, default 9'),
    })
    .nullable()
    .describe('Only when the user says they want to do something'),
});

const SYSTEM = `You help someone remember people they met. Split their note into:
- context: facts about the person (what they do, what they need, how they met). Keep their words; never invent facts.
- reminder: only if they say they want to do something (remind me, follow up, send, ask, promised…). Otherwise null.
Resolve relative dates ("tomorrow", "Thursday", "next week") from today's date. If no date is given, use tomorrow at 9.
Pick contactId only when the name clearly matches one contact; two possible matches means null.
goen never sends messages, so the reminder is for the user to act on.`;

handler(async (req) => {
  const { sb } = await requireUser(req);
  const { text, timezone = 'Australia/Sydney' } = await req.json().catch(() => ({}));
  if (typeof text !== 'string' || !text.trim()) return json({ error: 'No text' }, 400);
  if (text.length > 4000) return json({ error: 'Note is too long' }, 400);

  const { data: contacts } = await sb.from('contacts').select('id, display_name, company').order('updated_at', { ascending: false }).limit(500);
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, weekday: 'long', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const list = (contacts ?? []).map((c) => `${c.id}\t${c.display_name}${c.company ? ` (${c.company})` : ''}`).join('\n');

  const out = await claudeJson(SYSTEM, `Today: ${today} (${timezone})\n\nContacts:\n${list || '(none yet)'}\n\nNote:\n${text}`, Split);
  const contactId = out.contactId && contacts?.some((c) => c.id === out.contactId) ? out.contactId : null;
  const reminder = out.reminder
    ? { text: out.reminder.text, why: out.reminder.why, dueAt: localToIso(out.reminder.dueDate, out.reminder.dueHour, timezone) }
    : null;
  return json({ personName: out.personName, contactId, context: out.context, reminder });
});

/** YYYY-MM-DD + hour in an IANA zone → ISO instant. */
function localToIso(date: string, hour: number, tz: string) {
  const guess = new Date(`${date}T${String(Math.min(23, Math.max(0, hour))).padStart(2, '0')}:00:00Z`);
  const asLocal = new Date(guess.toLocaleString('en-US', { timeZone: tz }));
  const asUtc = new Date(guess.toLocaleString('en-US', { timeZone: 'UTC' }));
  return new Date(guess.getTime() - (asLocal.getTime() - asUtc.getTime())).toISOString();
}
