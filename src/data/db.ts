/**
 * Supabase ↔ app mapping. Every read and write of user data goes through here, so screens
 * keep using the app's own types (src/data/types.ts) and never see column names.
 * RLS on every table limits each query to the signed-in user's rows.
 */
import { seedConnectors } from './seed';
import { supabase } from './supabase';
import type {
  Attendance,
  Capture,
  Connector,
  Contact,
  ContactIdentity,
  GoenCard,
  GoenEvent,
  Interaction,
  Note,
  Profile,
  Reminder,
  Settings,
  TimeOptions,
} from './types';

type Row = Record<string, any>;

const opt = <T,>(v: T | null | undefined) => (v === null ? undefined : v);
const orNull = <T,>(v: T | undefined) => (v === undefined ? null : v);

async function must<T>(p: PromiseLike<{ data: T; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await p;
  if (error) throw new Error(error.message);
  return data;
}

/* ---------------- profile ---------------- */

export const emptyProfile = (id = '', email?: string): Profile => ({
  id,
  firstName: '',
  lastName: '',
  headline: '',
  bio: '',
  city: '',
  photo: null,
  useInitials: true,
  links: [],
  handle: '',
  sharePolicy: { freeBusy: false, introsWithConsent: false },
  email,
});

const toProfile = (r: Row, email?: string): Profile => ({
  id: r.owner_id,
  firstName: r.first_name,
  lastName: r.last_name,
  headline: r.headline,
  bio: r.bio,
  city: r.city,
  cityRegion: opt(r.city_region),
  placeId: opt(r.place_id),
  photo: r.photo_url ?? null,
  useInitials: r.use_initials,
  links: r.links ?? [],
  handle: r.handle ?? '',
  sharePolicy: r.share_policy,
  email,
});

function profileRow(p: Partial<Profile>): Row {
  const r: Row = {};
  if (p.firstName !== undefined) r.first_name = p.firstName;
  if (p.lastName !== undefined) r.last_name = p.lastName;
  if (p.headline !== undefined) r.headline = p.headline;
  if (p.bio !== undefined) r.bio = p.bio.slice(0, 160);
  if (p.city !== undefined) r.city = p.city;
  if (p.cityRegion !== undefined) r.city_region = p.cityRegion;
  if (p.placeId !== undefined) r.place_id = p.placeId;
  if (p.photo !== undefined) r.photo_url = typeof p.photo === 'string' ? p.photo : null;
  if (p.useInitials !== undefined) r.use_initials = p.useInitials;
  if (p.links !== undefined) r.links = p.links;
  if (p.handle !== undefined) r.handle = p.handle || null;
  if (p.sharePolicy !== undefined) r.share_policy = p.sharePolicy;
  return r;
}

export async function updateProfile(uid: string, p: Partial<Profile>) {
  const row = profileRow(p);
  if (Object.keys(row).length) await must(supabase.from('profiles').update(row).eq('owner_id', uid));
}

/** Lowercase, a–z 0–9 . _ -, 2–30 chars: the same rule as the database check. */
export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 24);

/** First free handle from the name: mia, miacasey, miacasey2 … */
export async function pickHandle(first: string, last: string): Promise<string> {
  const base = slugify(first) || 'me';
  const tries = [base, slugify(first + last), ...Array.from({ length: 20 }, (_, i) => `${slugify(first + last) || base}${i + 2}`)];
  for (const h of tries) {
    if (h.length < 2) continue;
    const free = await must(supabase.rpc('handle_available', { p_handle: h }));
    if (free) return h;
  }
  return `${base}${Math.floor(Math.random() * 9000 + 1000)}`;
}

/* ---------------- cards ---------------- */

const toCard = (r: Row, links: Row[]): GoenCard => ({
  id: r.id,
  name: r.name,
  links: links.filter((l) => l.card_id === r.id).sort((a, b) => a.sort - b.sort).map((l) => l.link_key),
  published: r.is_published,
  slug: r.slug,
  inWallet: r.in_wallet,
  shares: r.share_count,
  tone: r.tone,
});

function cardRow(c: Partial<GoenCard>): Row {
  const r: Row = {};
  if (c.name !== undefined) r.name = c.name;
  if (c.slug !== undefined) r.slug = c.slug;
  if (c.tone !== undefined) r.tone = c.tone;
  if (c.published !== undefined) r.is_published = c.published;
  if (c.inWallet !== undefined) r.in_wallet = c.inWallet;
  if (c.shares !== undefined) r.share_count = c.shares;
  return r;
}

async function setCardLinks(uid: string, cardId: string, links: string[]) {
  await must(supabase.from('card_links').delete().eq('card_id', cardId));
  if (links.length) await must(supabase.from('card_links').insert(links.map((k, i) => ({ owner_id: uid, card_id: cardId, link_key: k, sort: i }))));
}

export async function insertCard(uid: string, c: GoenCard, sort: number) {
  await must(supabase.from('cards').insert({ ...cardRow(c), id: c.id, owner_id: uid, sort }));
  await setCardLinks(uid, c.id, c.links);
}

export async function updateCard(uid: string, id: string, patch: Partial<GoenCard>) {
  const row = cardRow(patch);
  if (Object.keys(row).length) await must(supabase.from('cards').update(row).eq('id', id));
  if (patch.links) await setCardLinks(uid, id, patch.links);
}

/** The card stack is ordered by `sort`; the last card is the one in front. */
export async function sortCards(ids: string[]) {
  await Promise.all(ids.map((id, i) => must(supabase.from('cards').update({ sort: i }).eq('id', id))));
}

/* ---------------- contacts + identities ---------------- */

const toContact = (r: Row): Contact => ({
  id: r.id,
  name: r.display_name,
  headline: opt(r.headline),
  company: opt(r.company),
  phone: opt(r.phone),
  photo: r.photo_url ?? null,
  source: r.source,
  goenUserId: r.goen_user_id,
  muted: r.muted,
  metAt: opt(r.met_at),
  metOn: opt(r.met_on),
  preferred: opt(r.preferred),
  createdAt: r.created_at,
});

function contactRow(c: Partial<Contact>): Row {
  const r: Row = {};
  if (c.name !== undefined) r.display_name = c.name;
  if ('headline' in c) r.headline = orNull(c.headline);
  if ('company' in c) r.company = orNull(c.company);
  if ('phone' in c) r.phone = orNull(c.phone);
  if ('photo' in c) r.photo_url = typeof c.photo === 'string' ? c.photo : null;
  if (c.source !== undefined) r.source = c.source;
  if (c.muted !== undefined) r.muted = c.muted;
  if ('metAt' in c) r.met_at = orNull(c.metAt);
  if ('metOn' in c) r.met_on = orNull(c.metOn);
  if ('preferred' in c) r.preferred = orNull(c.preferred);
  return r;
}

export const insertContact = (uid: string, c: Contact) => must(supabase.from('contacts').insert({ ...contactRow(c), id: c.id, owner_id: uid }));
export const updateContact = (id: string, patch: Partial<Contact>) => must(supabase.from('contacts').update(contactRow(patch)).eq('id', id));

const toIdentity = (r: Row): ContactIdentity => ({
  id: r.id,
  contactId: r.contact_id,
  platform: r.platform,
  handle: r.handle,
  displayName: opt(r.display_name),
  detail: opt(r.detail),
  status: r.status,
  source: r.source,
  createdAt: r.created_at,
});

export const insertIdentity = (uid: string, i: ContactIdentity) =>
  must(
    supabase.from('contact_identities').insert({
      id: i.id,
      owner_id: uid,
      contact_id: i.contactId,
      platform: i.platform,
      handle: i.handle,
      display_name: orNull(i.displayName),
      detail: orNull(i.detail),
      status: i.status,
      source: i.source,
      confirmed_at: i.status === 'linked' ? new Date().toISOString() : null,
    }),
  );

export const setIdentityStatus = (id: string, status: ContactIdentity['status']) =>
  must(supabase.from('contact_identities').update({ status, confirmed_at: status === 'linked' ? new Date().toISOString() : null }).eq('id', id));

/* ---------------- notes + reminders ---------------- */

const toNote = (r: Row): Note => ({ id: r.id, contactId: r.contact_id, text: r.text, source: r.source, capturedAt: r.captured_at, eventId: opt(r.event_id) });

export const insertNote = (uid: string, n: Note) =>
  must(supabase.from('notes').insert({ id: n.id, owner_id: uid, contact_id: n.contactId, text: n.text, source: n.source, captured_at: n.capturedAt, event_id: orNull(n.eventId) }));

const toReminder = (r: Row): Reminder => ({
  id: r.id,
  contactId: r.contact_id,
  text: r.text,
  why: opt(r.why),
  dueAt: r.due_at,
  status: r.status,
  source: r.source,
  channel: opt(r.channel),
  kind: r.kind,
  createdAt: r.created_at,
});

function reminderRow(r: Partial<Reminder>): Row {
  const o: Row = {};
  if (r.text !== undefined) o.text = r.text;
  if ('why' in r) o.why = orNull(r.why);
  if (r.dueAt !== undefined) o.due_at = r.dueAt;
  if (r.status !== undefined) o.status = r.status;
  if (r.source !== undefined) o.source = r.source;
  if ('channel' in r) o.channel = orNull(r.channel);
  if (r.kind !== undefined) o.kind = r.kind;
  return o;
}

export const insertReminder = (uid: string, r: Reminder) => must(supabase.from('reminders').insert({ ...reminderRow(r), id: r.id, owner_id: uid, contact_id: r.contactId }));
export const updateReminder = (id: string, patch: Partial<Reminder>) => must(supabase.from('reminders').update(reminderRow(patch)).eq('id', id));

/* ---------------- events ---------------- */

const toEvent = (r: Row): GoenEvent => ({
  id: r.id,
  name: r.name,
  subtitle: opt(r.subtitle ?? r.venue),
  city: r.city ?? '',
  startsAt: r.starts_at,
  endsAt: r.ends_at ?? new Date(new Date(r.starts_at).getTime() + 3 * 36e5).toISOString(),
  attending: 0,
  onGoen: 0,
  url: opt(r.url),
});

export const insertEvent = (uid: string, e: GoenEvent) =>
  must(
    supabase.from('events').insert({ id: e.id, owner_id: uid, name: e.name, subtitle: orNull(e.subtitle), venue: orNull(e.subtitle), city: e.city || null, url: orNull(e.url), starts_at: e.startsAt, ends_at: e.endsAt }),
  );

const toAttendance = (r: Row): Attendance => ({ eventId: r.event_id, joined: true, findable: r.findable, goal: opt(r.goal), checkedIn: r.checked_in });

export const upsertAttendance = (uid: string, a: Attendance) =>
  must(
    supabase
      .from('event_attendance')
      .upsert({ owner_id: uid, event_id: a.eventId, findable: a.findable, goal: orNull(a.goal), checked_in: !!a.checkedIn }, { onConflict: 'owner_id,event_id' }),
  );

/* ---------------- interactions, captures, time options ---------------- */

export const insertInteraction = (uid: string, i: Interaction) =>
  must(supabase.from('interactions').insert({ id: i.id, owner_id: uid, contact_id: i.contactId, kind: i.kind, channel: orNull(i.channel), at: i.at }));

const toCapture = (r: Row): Capture => ({ id: r.id, title: r.title, quote: r.quote, at: r.at, eventId: opt(r.event_id), source: r.source, noteIds: r.note_ids, reminderIds: r.reminder_ids });

export const insertCapture = (uid: string, c: Capture) =>
  must(
    supabase.from('captures').insert({ id: c.id, owner_id: uid, title: c.title, quote: c.quote, at: c.at, event_id: orNull(c.eventId), source: c.source, note_ids: c.noteIds, reminder_ids: c.reminderIds }),
  );

const toTimeOptions = (r: Row): TimeOptions => ({
  id: r.id,
  contactId: r.contact_id,
  title: r.title,
  slots: r.slots,
  place: opt(r.place),
  note: opt(r.note),
  publicToken: r.public_token,
  pickedIndex: r.picked_index,
  parties: r.parties,
  createdAt: r.created_at,
});

export const insertTimeOptions = (uid: string, t: TimeOptions) =>
  must(
    supabase.from('time_options').insert({
      id: t.id,
      owner_id: uid,
      contact_id: t.contactId,
      title: t.title,
      slots: t.slots,
      place: orNull(t.place),
      note: orNull(t.note),
      public_token: t.publicToken,
      picked_index: null,
      parties: t.parties,
    }),
  );

/* ---------------- connectors + settings ---------------- */

export const setConnector = (uid: string, provider: string, status: 'on' | 'off') =>
  must(supabase.from('connectors').upsert({ owner_id: uid, provider, status }, { onConflict: 'owner_id,provider' }));

const toMorning = (t: string): Settings['morningTime'] => {
  const [h24, m] = t.split(':').map(Number);
  return { h: h24 % 12 || 12, m: m || 0, pm: h24 >= 12 };
};
const fromMorning = ({ h, m, pm }: Settings['morningTime']) => `${String((h % 12) + (pm ? 12 : 0)).padStart(2, '0')}:${String(m).padStart(2, '0')}`;

export const defaultSettings: Settings = {
  morningReminders: true,
  morningTime: { h: 8, m: 0, pm: false },
  assistantChannel: 'app',
  visibleAtEvents: 'ask',
  contactsSynced: false,
  googleContactsSynced: false,
};

const toSettings = (r: Row | null): Settings =>
  r
    ? {
        morningReminders: r.morning_reminders,
        morningTime: toMorning(r.morning_time),
        assistantChannel: r.assistant_channel,
        visibleAtEvents: r.visible_at_events,
        contactsSynced: r.contacts_synced,
        googleContactsSynced: r.google_contacts_synced,
      }
    : defaultSettings;

export async function updateSettings(uid: string, s: Partial<Settings> & { onboarded?: boolean }) {
  const r: Row = {};
  if (s.morningReminders !== undefined) r.morning_reminders = s.morningReminders;
  if (s.morningTime !== undefined) r.morning_time = fromMorning(s.morningTime);
  if (s.assistantChannel !== undefined) r.assistant_channel = s.assistantChannel;
  if (s.visibleAtEvents !== undefined) r.visible_at_events = s.visibleAtEvents;
  if (s.contactsSynced !== undefined) r.contacts_synced = s.contactsSynced;
  if (s.googleContactsSynced !== undefined) r.google_contacts_synced = s.googleContactsSynced;
  if (s.onboarded) r.onboarded_at = new Date().toISOString();
  if (Object.keys(r).length) await must(supabase.from('settings').upsert({ owner_id: uid, ...r }, { onConflict: 'owner_id' }));
}

/* ---------------- load everything for one user ---------------- */

export async function loadAll(uid: string, email?: string) {
  const q = (t: string) => must(supabase.from(t).select('*'));
  const [profile, cards, cardLinks, contacts, identities, notes, reminders, events, attendance, interactions, timeOptions, connectors, captures, settings] = await Promise.all([
    must(supabase.from('profiles').select('*').eq('owner_id', uid).maybeSingle()),
    must(supabase.from('cards').select('*').order('sort')),
    q('card_links'),
    q('contacts'),
    q('contact_identities'),
    must(supabase.from('notes').select('id, contact_id, text, source, captured_at, event_id')),
    q('reminders'),
    q('events'),
    q('event_attendance'),
    q('interactions'),
    q('time_options'),
    q('connectors'),
    must(supabase.from('captures').select('*').order('at', { ascending: false })),
    must(supabase.from('settings').select('*').eq('owner_id', uid).maybeSingle()),
  ]);
  const conRows = connectors as Row[];
  const statusOf = (id: string) => conRows.find((c) => c.provider === id)?.status as 'on' | 'off' | undefined;
  const baseIds = new Set(seedConnectors.map((c) => c.id));
  const attendanceRows = attendance as Row[];
  return {
    profile: profile ? toProfile(profile, email) : emptyProfile(uid, email),
    cards: (cards as Row[]).map((c) => toCard(c, cardLinks as Row[])),
    contacts: (contacts as Row[]).map(toContact),
    identities: (identities as Row[]).map(toIdentity),
    notes: (notes as Row[]).map(toNote),
    reminders: (reminders as Row[]).map(toReminder),
    events: (events as Row[]).map(toEvent),
    attendance: attendanceRows.map(toAttendance),
    wantToMeet: attendanceRows.flatMap((a) => a.want_to_meet ?? []),
    interactions: (interactions as Row[]).map((r) => ({ id: r.id, contactId: r.contact_id, kind: r.kind, channel: opt(r.channel), at: r.at }) as Interaction),
    timeOptions: (timeOptions as Row[]).map(toTimeOptions),
    connectors: seedConnectors.map((c): Connector => ({ ...c, status: statusOf(c.id) ?? 'off' })),
    addedApps: conRows.filter((c) => !baseIds.has(c.provider) && c.status === 'on').map((c) => c.provider as string),
    captures: (captures as Row[]).map(toCapture),
    settings: toSettings(settings as Row | null),
    onboarded: !!(settings as Row | null)?.onboarded_at,
  };
}
