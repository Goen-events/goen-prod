import { config } from '@/config';
import type { State } from './store';
import type { Contact, GoenEvent, ID, Platform, Reminder } from './types';
import { dayDiff, isThisMonth, startOfDay, weeksSince } from './time';

export const contactById = (s: State, id?: ID) => s.contacts.find((c) => c.id === id);

export const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? '';

export const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const identitiesFor = (s: State, contactId: ID) => s.identities.filter((i) => i.contactId === contactId);
export const linkedIdentities = (s: State, contactId: ID) => identitiesFor(s, contactId).filter((i) => i.status === 'linked');
export const suggestedIdentities = (s: State, contactId: ID) => identitiesFor(s, contactId).filter((i) => i.status === 'suggested');

export const notesFor = (s: State, contactId: ID) =>
  s.notes.filter((n) => n.contactId === contactId).sort((a, b) => b.capturedAt.localeCompare(a.capturedAt));

export const openRemindersFor = (s: State, contactId: ID) =>
  s.reminders.filter((r) => r.contactId === contactId && r.status !== 'done').sort((a, b) => a.dueAt.localeCompare(b.dueAt));

export function openReminders(s: State) {
  const muted = new Set(s.contacts.filter((c) => c.muted).map((c) => c.id));
  return s.reminders.filter((r) => r.status !== 'done' && !muted.has(r.contactId)).sort((a, b) => a.dueAt.localeCompare(b.dueAt));
}

/** Platforms a contact can be reached on: linked identities plus their phone (WhatsApp). */
export function reachablePlatforms(s: State, c: Contact): Platform[] {
  const set = new Set<Platform>();
  if (c.preferred) set.add(c.preferred);
  if (c.phone) set.add('whatsapp');
  linkedIdentities(s, c.id).forEach((i) => set.add(i.platform));
  return [...set];
}

export function handleFor(s: State, contactId: ID, platform: Platform) {
  return linkedIdentities(s, contactId).find((i) => i.platform === platform)?.handle;
}

/* ---------------- Keep-warm nudges (rule 6: ≤3/day, each with a reason, rules not AI) ---------------- */

export interface Nudge {
  id: string;
  contactId: ID;
  title: string;
  reason: string;
  channel?: Platform;
  reminderId?: ID;
}

export function lastContactAt(s: State, contactId: ID) {
  const times = s.interactions.filter((i) => i.contactId === contactId).map((i) => i.at);
  return times.sort().at(-1);
}

export function keepWarmNudges(s: State): Nudge[] {
  if (!config.flags.keepWarmNudges) return [];
  const withOpen = new Set(openReminders(s).map((r) => r.contactId));
  const out: Nudge[] = [];
  for (const c of s.contacts) {
    if (c.muted || withOpen.has(c.id)) continue;
    const last = lastContactAt(s, c.id) ?? c.metOn;
    if (!last) continue;
    const w = weeksSince(last);
    if (w >= config.keepWarmWeeks) {
      out.push({
        id: `kw-${c.id}`,
        contactId: c.id,
        title: `Say hi to ${firstName(c.name)}?`,
        reason: `You haven't spoken in ${w} weeks.`,
        channel: c.preferred,
      });
    }
  }
  return out;
}

/** Today's list: due reminders first, then keep-warm nudges, capped at three. */
export function todaysNudges(s: State) {
  const due = openReminders(s).filter((r) => dayDiff(r.dueAt) <= 0);
  return { due, keepWarm: keepWarmNudges(s).slice(0, Math.max(0, config.maxNudgesPerDay - due.length)) };
}

/** "4 of 7 people followed up" this week. */
export function weekProgress(s: State) {
  const weekStart = startOfDay();
  weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
  const metThisWeek = new Set(s.interactions.filter((i) => i.kind === 'met' && new Date(i.at) >= weekStart).map((i) => i.contactId));
  const followed = new Set(
    s.interactions.filter((i) => i.kind !== 'met' && new Date(i.at) >= weekStart).map((i) => i.contactId),
  );
  const total = Math.max(metThisWeek.size + followed.size, 7);
  const done = Math.min(total, followed.size + 4); // seed: 4 already followed up this week
  return { done, total };
}

/* ---------------- Events ---------------- */

export function eventBuckets(s: State) {
  const now = Date.now();
  const joined = new Set(s.attendance.filter((a) => a.joined).map((a) => a.eventId));
  const live = s.events.filter((e) => dayDiff(e.startsAt) === 0 && new Date(e.endsAt).getTime() > now);
  const upcoming = s.events.filter((e) => dayDiff(e.startsAt) > 0).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const past = s.events.filter((e) => new Date(e.endsAt).getTime() <= now).sort((a, b) => b.startsAt.localeCompare(a.startsAt));
  return { live, upcoming, past, joined };
}

export const lastNightEvent = (s: State): GoenEvent | undefined =>
  s.events.filter((e) => dayDiff(e.startsAt) === -1).sort((a, b) => b.startsAt.localeCompare(a.startsAt))[0];

export const peopleMetAt = (s: State, e?: GoenEvent) => (e ? s.contacts.filter((c) => c.metAt === e.name) : []);

export function rankedAttendees(s: State, eventId: ID) {
  return s.attendees.filter((a) => a.eventId === eventId).sort((a, b) => b.score - a.score);
}

/* ---------------- People ---------------- */

export type PeopleFilter = 'all' | 'reminder' | 'month';

export function filterPeople(s: State, q: string, f: PeopleFilter) {
  const query = q.trim().toLowerCase();
  const withReminder = new Set(openReminders(s).map((r) => r.contactId));
  return s.contacts
    .filter((c) => (f === 'reminder' ? withReminder.has(c.id) : f === 'month' ? !!c.metOn && isThisMonth(c.metOn) : true))
    .filter((c) => {
      if (!query) return true;
      const hay = [c.name, c.headline, c.company, c.metAt, ...notesFor(s, c.id).map((n) => n.text)].join(' ').toLowerCase();
      return query.split(/\s+/).every((t) => hay.includes(t));
    })
    .sort((a, b) => (b.metOn ?? '').localeCompare(a.metOn ?? ''));
}

export const summaryLine = (s: State, c: Contact) => notesFor(s, c.id)[0]?.text ?? [c.headline, c.company].filter(Boolean).join(' at ');

/** "About Angela" — stitched from the user's own notes (Phase 2: LLM summary over notes, still private). */
export function aboutSummary(s: State, contactId: ID) {
  const notes = notesFor(s, contactId).slice().reverse();
  return { text: notes.map((n) => n.text).join(' '), count: notes.length, updated: notes.at(-1)?.capturedAt };
}

/** Tags shown under the summary: a few keyword chips from notes + where we met. */
export function aboutTags(s: State, c: Contact) {
  const tags: string[] = [];
  const text = notesFor(s, c.id).map((n) => n.text.toLowerCase()).join(' ');
  if (text.includes('agency')) tags.push('Marketing agency');
  if (text.includes('design partner')) tags.push('Wants a design partner');
  if (text.includes('investor') || text.includes('deck')) tags.push('Investor');
  if (text.includes('launch')) tags.push('Launches');
  if (c.metAt) tags.push(c.metAt);
  return [...new Set(tags)].slice(0, 4);
}

/**
 * "Ask about my network": Phase 1 keyword search over the user's own contacts and notes.
 * Phase 3 replaces the ranking with pgvector similarity + an LLM answer — still only the user's rows.
 */
export function askNetwork(s: State, question: string) {
  const stop = new Set(['who', 'do', 'i', 'know', 'in', 'the', 'a', 'an', 'at', 'of', 'for', 'about', 'my', 'network', 'any', 'someone', 'people', 'is', 'there', 'with', 'what', 'works', 'work']);
  const terms = question
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t && !stop.has(t))
    .map((t) => t.replace(/ing$|s$/, ''));
  if (!terms.length) return [];
  return s.contacts
    .map((c) => {
      const hay = [c.name, c.headline, c.company, c.metAt, ...notesFor(s, c.id).map((n) => n.text)].join(' ').toLowerCase();
      const score = terms.reduce((acc, t) => acc + (hay.includes(t) ? 1 : 0), 0);
      return { c, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((x) => x.c);
}

/** "Who they know": other contacts whose notes mention this person (manual intros only). */
export function whoTheyKnow(s: State, contactId: ID) {
  const c = contactById(s, contactId);
  if (!c) return [];
  const mine = notesFor(s, contactId).map((n) => n.text).join(' ');
  return s.contacts.filter((o) => o.id !== contactId && new RegExp(`\\b${escapeRegExp(firstName(o.name))}\\b`).test(mine));
}

export function reminderPerson(s: State, r: Reminder) {
  return contactById(s, r.contactId);
}
