/**
 * Domain types used by every screen. src/data/db.ts maps them to and from the
 * Supabase tables (supabase/migrations), so screens never see column names.
 *
 * Rule 3: context (Note) and Reminder are separate types and stored separately.
 * Rule 7: every fact keeps its source and date.
 */

export type ID = string;
export type ISODate = string;

export type Platform =
  | 'whatsapp'
  | 'linkedin'
  | 'instagram'
  | 'email'
  | 'phone'
  | 'website'
  | 'x'
  | 'telegram'
  | 'wechat'
  | 'tiktok'
  | 'calendar'
  | 'other';

export type FactSource = 'voice' | 'typed' | 'scan' | 'linkedin' | 'instagram' | 'phone' | 'google' | 'swap_back' | 'manual' | 'checkin' | 'assistant';

export interface ProfileLink {
  platform: Platform;
  value: string; // number, handle or URL as the user typed it
  hidden?: boolean;
}

/** What may be shared about me with other users' agents later (brief §10). Not exposed in UI yet. */
export interface SharePolicy {
  freeBusy: boolean;
  introsWithConsent: boolean;
}

export interface Profile {
  id: ID;
  firstName: string;
  lastName: string;
  headline: string;
  bio: string;
  city: string;
  cityRegion?: string;
  placeId?: string;
  photo?: number | string | null;
  useInitials?: boolean;
  links: ProfileLink[];
  handle: string; // goen.me/<handle>
  sharePolicy: SharePolicy;
  email?: string;
  phone?: string;
}

export interface GoenCard {
  id: ID;
  name: string; // Professional, Close friends…
  links: Platform[]; // which profile links this card shows (card_links)
  published: boolean;
  slug: string;
  inWallet: boolean;
  shares: number;
  tone: 'deep' | 'red' | 'bright' | 'blush';
}

export type ContactSource = 'phone' | 'google' | 'scan' | 'swap_back' | 'manual' | 'linkedin_csv';

export interface Contact {
  id: ID;
  name: string;
  headline?: string;
  company?: string;
  phone?: string;
  photo?: number | string | null;
  source: ContactSource;
  goenUserId?: ID | null;
  muted?: boolean;
  metAt?: string; // short "where we met" label
  metOn?: ISODate;
  preferred?: Platform; // best place to reach them
  createdAt: ISODate;
}

export type IdentityStatus = 'suggested' | 'linked' | 'rejected';

/** A LinkedIn/Instagram/email… identity attached to a phone contact. Never linked without the user. */
export interface ContactIdentity {
  id: ID;
  contactId: ID;
  platform: Platform;
  handle: string;
  displayName?: string;
  detail?: string; // "Founder @ Studio Field"
  status: IdentityStatus;
  source: FactSource;
  createdAt: ISODate;
}

export interface Note {
  id: ID;
  contactId: ID;
  text: string;
  source: FactSource;
  capturedAt: ISODate;
  eventId?: ID;
}

export type ReminderStatus = 'open' | 'done' | 'snoozed';

export interface Reminder {
  id: ID;
  contactId: ID;
  text: string; // "Message Angela"
  why?: string; // "About the coffee you promised"
  dueAt: ISODate;
  status: ReminderStatus;
  source: FactSource;
  channel?: Platform; // where the deep link opens
  kind?: 'followup' | 'keepwarm' | 'intro';
  createdAt: ISODate;
}

export interface GoenEvent {
  id: ID;
  name: string;
  subtitle?: string;
  city: string;
  startsAt: ISODate;
  endsAt: ISODate;
  attending: number;
  onGoen: number;
  url?: string;
}

export interface Attendance {
  eventId: ID;
  joined: boolean;
  findable: boolean;
  goal?: string; // "A marketing partner for launches" — never shown on the card
  checkedIn?: boolean;
}

/** An attendee shown in "Who to meet". */
export interface Attendee {
  id: ID;
  eventId: ID;
  name: string;
  headline: string;
  reason: string;
  score: number;
  contactId?: ID;
}

export interface Interaction {
  id: ID;
  contactId: ID;
  kind: 'met' | 'opened_chat' | 'reminder_done' | 'sent_times';
  channel?: Platform;
  at: ISODate;
}

export interface TimeSlot {
  start: ISODate;
  end: ISODate;
  label?: string;
  selected: boolean;
}

/** Shaped so a second confirming party (their agent) can be added later. */
export interface TimeOptions {
  id: ID;
  contactId: ID;
  title: string;
  slots: TimeSlot[];
  place?: string;
  note?: string;
  publicToken: string;
  pickedIndex?: number | null;
  parties: { role: 'proposer' | 'invitee'; contactId?: ID; confirmedAt?: ISODate | null }[];
  createdAt: ISODate;
}

export type ConnectorCategory = 'messaging' | 'social' | 'work' | 'calendar' | 'events' | 'ai';

export interface Connector {
  id: string; // provider key
  name: string;
  blurb: string;
  category: ConnectorCategory;
  status: 'on' | 'off';
  initial?: string;
}

/** One entry in Assistant history: something the user told goen. */
export interface Capture {
  id: ID;
  title: string;
  quote: string;
  at: ISODate;
  eventId?: ID;
  source: FactSource;
  noteIds: ID[];
  reminderIds: ID[];
}

export interface Settings {
  morningReminders: boolean;
  morningTime: { h: number; m: number; pm: boolean };
  assistantChannel: 'app' | 'whatsapp';
  visibleAtEvents: 'ask' | 'always' | 'never';
  contactsSynced: boolean;
  googleContactsSynced: boolean;
}

export interface Session {
  signedIn: boolean;
  onboarded: boolean;
  method?: 'email' | 'phone' | 'google' | 'linkedin' | 'apple';
  /** Supabase user id when signed in for real. */
  userId?: string;
  email?: string;
  /** Sample-data mode: nothing is saved. */
  demo?: boolean;
}
