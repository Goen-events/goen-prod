/**
 * Local seed data that matches the canvas designs. Dates are relative to "now" so the
 * demo always reads as: Founders after dark was last night, Startup Sydney day 2 is live tonight.
 */
import { at } from './time';
import type {
  Attendance,
  Attendee,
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
  Session,
  Settings,
  TimeOptions,
} from './types';

export const images = {
  welcome: require('../../assets/images/welcome.png'),
  mia: require('../../assets/images/mia.jpg'),
  maya: require('../../assets/images/maya.jpg'),
  logo: require('../../assets/images/logo.png'),
};

export const seedProfile: Profile = {
  id: 'me',
  firstName: 'Mia',
  lastName: 'Casey',
  headline: 'Founder, Goen',
  bio: '',
  city: 'Melbourne',
  cityRegion: 'Victoria, Australia',
  photo: null,
  useInitials: true,
  links: [
    { platform: 'whatsapp', value: '+61 400 000 000' },
    { platform: 'linkedin', value: 'linkedin.com/in/miacasey' },
    { platform: 'instagram', value: '@mia.goen' },
    { platform: 'email', value: 'hello@goen.me' },
  ],
  handle: 'mia',
  sharePolicy: { freeBusy: false, introsWithConsent: false },
};

export const seedCards: GoenCard[] = [
  { id: 'c-close', name: 'Close friends', links: ['instagram', 'phone'], published: true, slug: 'mia-close', inWallet: false, shares: 2, tone: 'bright' },
  { id: 'c-casual', name: 'Casual social', links: ['instagram'], published: true, slug: 'mia-social', inWallet: false, shares: 3, tone: 'red' },
  { id: 'c-net', name: 'Networking', links: ['linkedin', 'email'], published: true, slug: 'mia', inWallet: false, shares: 2, tone: 'blush' },
  { id: 'c-pro', name: 'Professional', links: ['linkedin', 'email', 'website'], published: true, slug: 'mia-pro', inWallet: true, shares: 24, tone: 'deep' },
];

export const seedEvents: GoenEvent[] = [
  { id: 'e-ss1', name: 'Startup Sydney, day 1', subtitle: 'ICC Sydney', city: 'Sydney', startsAt: at(-1, 9), endsAt: at(-1, 17), attending: 180, onGoen: 31 },
  { id: 'e-fad', name: 'Founders after dark', subtitle: 'Startup Sydney side event', city: 'Sydney', startsAt: at(-1, 18), endsAt: at(-1, 21), attending: 60, onGoen: 42, url: 'lu.ma/founders-after-dark' },
  { id: 'e-ss2', name: 'Startup Sydney, day 2', subtitle: 'ICC Sydney · evening mixer', city: 'Sydney', startsAt: at(0, 18), endsAt: at(0, 21), attending: 180, onGoen: 31, url: 'lu.ma/startup-sydney-d2' },
  { id: 'e-w100', name: 'W100 network dinner', subtitle: 'Members dinner', city: 'Melbourne', startsAt: at(2, 19), endsAt: at(2, 22), attending: 24, onGoen: 12 },
];

export const seedAttendance: Attendance[] = [
  { eventId: 'e-ss1', joined: true, findable: true, goal: 'A marketing partner for launches', checkedIn: true },
  { eventId: 'e-fad', joined: true, findable: true, goal: 'A marketing partner for launches', checkedIn: false },
  { eventId: 'e-ss2', joined: true, findable: true, goal: 'A marketing partner for launches' },
];

export const seedAttendees: Attendee[] = [
  { id: 'a1', eventId: 'e-ss2', name: 'Sam Ortiz', headline: 'Head of Growth @ Tandem', reason: 'Ran launches for three consumer apps. Looking for a design studio.', score: 0.92 },
  { id: 'a2', eventId: 'e-ss2', name: 'Nina Patel', headline: 'Founder @ Brightside', reason: 'Runs a performance marketing agency. Wants studios to refer work to.', score: 0.87 },
  { id: 'a3', eventId: 'e-ss2', name: 'Leo Park', headline: 'Brand strategist', reason: 'Freelances on launch messaging. Asked to meet product designers.', score: 0.8 },
  { id: 'a4', eventId: 'e-ss2', name: 'Grace Huang', headline: 'Partner @ Seedling', reason: 'Backs early consumer tools. Here to meet founders.', score: 0.61 },
  { id: 'a5', eventId: 'e-fad', name: 'Jess Wong', headline: 'Growth lead @ Loop', reason: 'Ran launches for three consumer apps. Looking for a design studio.', score: 0.9, contactId: 'p-jess' },
  { id: 'a6', eventId: 'e-fad', name: 'Rafi Khan', headline: 'Founder @ Northbound', reason: 'Runs a performance marketing agency. Wants studios to refer work to.', score: 0.86, contactId: 'p-rafi' },
  { id: 'a7', eventId: 'e-fad', name: 'Ella Lim', headline: 'Brand strategist', reason: 'Freelances on launch messaging. Asked to meet product designers.', score: 0.8, contactId: 'p-ella' },
];

export const seedContacts: Contact[] = [
  { id: 'p-angela', name: 'Angela Jones-Smith', headline: 'Founder', company: 'Studio Field', phone: '+61 412 555 381', source: 'phone', metAt: 'Startup Sydney', metOn: at(-1, 14), preferred: 'whatsapp', createdAt: at(-120) },
  { id: 'p-jess', name: 'Jess Wong', headline: 'Growth lead', company: 'Loop', phone: '+61 433 555 902', source: 'phone', metAt: 'Founders after dark', metOn: at(-1, 19), preferred: 'instagram', createdAt: at(-200) },
  { id: 'p-rafi', name: 'Rafi Khan', headline: 'Founder', company: 'Northbound', phone: '+61 401 555 224', source: 'scan', metAt: 'Founders after dark', metOn: at(-1, 20), preferred: 'linkedin', createdAt: at(-1, 20) },
  { id: 'p-ella', name: 'Ella Lim', headline: 'Brand strategist', phone: '+61 422 555 118', source: 'scan', metAt: 'Founders after dark', metOn: at(-1, 20, 30), preferred: 'wechat', createdAt: at(-1, 20, 30) },
  { id: 'p-maya', name: 'Maya Chen', headline: 'Product Lead', company: 'Goen', phone: '+61 412 555 019', photo: images.maya, source: 'scan', goenUserId: 'u-maya', metAt: 'Founders after dark', metOn: at(-1, 21, 12), preferred: 'instagram', createdAt: at(-1, 21, 12) },
  { id: 'p-priya', name: 'Priya Nair', headline: 'Investor', company: 'Seedling', phone: '+61 455 555 640', source: 'phone', metAt: 'Coffee in Richmond', metOn: at(-8, 10), preferred: 'linkedin', createdAt: at(-300) },
  { id: 'p-tom', name: 'Tom Lee', headline: 'Freelance engineer', phone: '+61 477 555 302', source: 'phone', metAt: 'W100 dinner', metOn: at(-50, 19), preferred: 'instagram', createdAt: at(-400) },
  { id: 'p-daniel', name: 'Daniel Cam', headline: 'Co-founder', company: 'Vibe', phone: '+61 466 555 870', source: 'phone', metAt: 'Design Week', metOn: at(-72, 15), preferred: 'linkedin', createdAt: at(-500) },
];

export const seedIdentities: ContactIdentity[] = [
  { id: 'i1', contactId: 'p-angela', platform: 'linkedin', handle: '/in/angelajs', displayName: 'Angela Jones-Smith', detail: 'Founder @ Studio Field', status: 'linked', source: 'linkedin', createdAt: at(-3) },
  { id: 'i2', contactId: 'p-angela', platform: 'instagram', handle: '@a.n.g', displayName: 'Angela', detail: 'Sydney', status: 'suggested', source: 'instagram', createdAt: at(-1) },
  { id: 'i3', contactId: 'p-angela', platform: 'whatsapp', handle: '+61 412 555 381', status: 'linked', source: 'phone', createdAt: at(-120) },
  { id: 'i4', contactId: 'p-jess', platform: 'linkedin', handle: '/in/jessicawong', displayName: 'Jessica Wong', detail: 'Growth lead @ Loop', status: 'suggested', source: 'linkedin', createdAt: at(-1) },
  { id: 'i5', contactId: 'p-jess', platform: 'instagram', handle: '@jesswong', status: 'linked', source: 'scan', createdAt: at(-1) },
  { id: 'i6', contactId: 'p-rafi', platform: 'linkedin', handle: '/in/rafikhan', status: 'linked', source: 'scan', createdAt: at(-1) },
  { id: 'i7', contactId: 'p-ella', platform: 'wechat', handle: 'ellalim', status: 'linked', source: 'scan', createdAt: at(-1) },
  { id: 'i8', contactId: 'p-maya', platform: 'linkedin', handle: '/in/mayachen', status: 'linked', source: 'scan', createdAt: at(-1) },
  { id: 'i9', contactId: 'p-maya', platform: 'instagram', handle: '@maya.creates', status: 'linked', source: 'scan', createdAt: at(-1) },
  { id: 'i10', contactId: 'p-priya', platform: 'linkedin', handle: '/in/priyanair', status: 'linked', source: 'linkedin', createdAt: at(-8) },
  { id: 'i11', contactId: 'p-tom', platform: 'instagram', handle: '@tomlee.dev', status: 'linked', source: 'instagram', createdAt: at(-50) },
  { id: 'i12', contactId: 'p-daniel', platform: 'linkedin', handle: '/in/danielcam', displayName: 'Daniel Cam', detail: 'Co-founder @ Vibe', status: 'suggested', source: 'linkedin', createdAt: at(-1) },
  { id: 'i13', contactId: 'p-daniel', platform: 'linkedin', handle: '/in/dcampbell', displayName: 'Daniel Campbell', detail: 'Engineer @ Atlassian', status: 'suggested', source: 'linkedin', createdAt: at(-1) },
];

export const seedNotes: Note[] = [
  { id: 'n1', contactId: 'p-angela', text: 'Founder of Studio Field, a 6-person marketing agency.', source: 'voice', capturedAt: at(-1, 18, 30), eventId: 'e-ss1' },
  { id: 'n2', contactId: 'p-angela', text: 'Looking for a design partner for product launches early next year.', source: 'voice', capturedAt: at(-1, 18, 30), eventId: 'e-ss1' },
  { id: 'n3', contactId: 'p-angela', text: 'Best reached on WhatsApp, slow on email. Knows Rafi from Northbound.', source: 'typed', capturedAt: at(0, 8, 40) },
  { id: 'n4', contactId: 'p-jess', text: 'Wants a quote for a launch site in Feb.', source: 'voice', capturedAt: at(-1, 20, 5), eventId: 'e-fad' },
  { id: 'n5', contactId: 'p-rafi', text: 'Runs a 12-person performance marketing agency.', source: 'voice', capturedAt: at(-1, 20, 5), eventId: 'e-fad' },
  { id: 'n6', contactId: 'p-maya', text: 'Product lead, keen to test with W100 scholars.', source: 'scan', capturedAt: at(-1, 21, 12), eventId: 'e-fad' },
  { id: 'n7', contactId: 'p-priya', text: 'Investor at Seedling. Asked for the deck.', source: 'typed', capturedAt: at(-8, 11) },
  { id: 'n8', contactId: 'p-ella', text: 'Brand strategist, ex-agency, now freelance.', source: 'voice', capturedAt: at(-1, 20, 40), eventId: 'e-fad' },
  { id: 'n9', contactId: 'p-tom', text: 'Freelance engineer, wants a dev partner intro.', source: 'typed', capturedAt: at(-50, 21) },
  { id: 'n10', contactId: 'p-daniel', text: 'Co-founder at Vibe, building a social app. Works in climate tech on the side.', source: 'typed', capturedAt: at(-72, 16) },
];

export const seedReminders: Reminder[] = [
  { id: 'r1', contactId: 'p-angela', text: 'Message Angela', why: 'About the coffee you promised', dueAt: at(0, 9), status: 'open', source: 'voice', channel: 'whatsapp', kind: 'followup', createdAt: at(-1, 18, 30) },
  { id: 'r2', contactId: 'p-priya', text: 'Message Priya', why: 'Send the deck', dueAt: at(1, 9), status: 'open', source: 'typed', channel: 'linkedin', kind: 'followup', createdAt: at(-8, 11) },
  { id: 'r3', contactId: 'p-tom', text: 'Message Tom', why: 'Dev partner intro', dueAt: at(3, 9), status: 'open', source: 'typed', channel: 'instagram', kind: 'intro', createdAt: at(-50, 21) },
  { id: 'r4', contactId: 'p-jess', text: 'Message Jess', why: 'Send her the quote', dueAt: at(1, 9), status: 'open', source: 'voice', channel: 'instagram', kind: 'followup', createdAt: at(-1, 20, 5) },
];

export const seedInteractions: Interaction[] = [
  { id: 'x1', contactId: 'p-angela', kind: 'met', at: at(-1, 14) },
  { id: 'x2', contactId: 'p-jess', kind: 'met', at: at(-1, 19) },
  { id: 'x3', contactId: 'p-rafi', kind: 'met', at: at(-1, 20) },
  { id: 'x4', contactId: 'p-maya', kind: 'met', at: at(-1, 21) },
  { id: 'x5', contactId: 'p-priya', kind: 'met', at: at(-8, 10) },
  { id: 'x6', contactId: 'p-tom', kind: 'met', at: at(-50, 19) },
  { id: 'x7', contactId: 'p-daniel', kind: 'met', at: at(-72, 15) },
];

export const seedConnectors: Connector[] = [
  { id: 'whatsapp', name: 'WhatsApp', blurb: 'Open chats from goen. Save numbers to people.', category: 'messaging', status: 'on' },
  { id: 'email', name: 'Email', blurb: 'Gmail or Outlook. Spot replies and event invites.', category: 'messaging', status: 'off' },
  { id: 'wechat', name: 'WeChat', blurb: 'Save IDs and open chats. Messages stay private.', category: 'messaging', status: 'off' },
  { id: 'linkedin', name: 'LinkedIn', blurb: 'Fill in roles and companies for people you save.', category: 'social', status: 'off' },
  { id: 'instagram', name: 'Instagram', blurb: 'Link handles to people. Open DMs from goen.', category: 'social', status: 'on' },
  { id: 'gcal', name: 'Google Calendar', blurb: 'Find events you’re going to. Suggest free times.', category: 'calendar', status: 'on' },
  { id: 'claude', name: 'Claude', blurb: 'Ask Claude about your people and reminders.', category: 'ai', status: 'off' },
  { id: 'mcp', name: 'Other assistants', blurb: 'Any assistant that supports MCP.', category: 'ai', status: 'off' },
];

/** Catalogue for "Add an app" (ConnectorsMore). */
export const connectorCatalogue: Connector[] = [
  { id: 'telegram', name: 'Telegram', blurb: 'Open chats by username.', category: 'messaging', status: 'on', initial: 'T' },
  { id: 'signal', name: 'Signal', blurb: 'Save numbers, open chats.', category: 'messaging', status: 'off', initial: 'S' },
  { id: 'imessage', name: 'iMessage', blurb: 'Open a text from a reminder.', category: 'messaging', status: 'off', initial: 'i' },
  { id: 'line', name: 'LINE', blurb: 'Common in Japan, Taiwan and Thailand.', category: 'messaging', status: 'off', initial: 'L' },
  { id: 'kakao', name: 'KakaoTalk', blurb: 'Common in Korea.', category: 'messaging', status: 'off', initial: 'K' },
  { id: 'x', name: 'X', blurb: 'Link handles to people.', category: 'social', status: 'off', initial: 'X' },
  { id: 'tiktok', name: 'TikTok', blurb: 'Link creator handles.', category: 'social', status: 'off', initial: 'T' },
  { id: 'facebook', name: 'Facebook', blurb: 'Profiles and Messenger.', category: 'social', status: 'off', initial: 'F' },
  { id: 'threads', name: 'Threads', blurb: 'Link handles to people.', category: 'social', status: 'off', initial: 'T' },
  { id: 'xhs', name: 'Xiaohongshu', blurb: 'Link RED profiles.', category: 'social', status: 'off', initial: 'X' },
  { id: 'slack', name: 'Slack', blurb: 'Open DMs in shared workspaces.', category: 'work', status: 'off', initial: 'S' },
  { id: 'discord', name: 'Discord', blurb: 'Open DMs and community servers.', category: 'work', status: 'off', initial: 'D' },
  { id: 'github', name: 'GitHub', blurb: 'Show repos on engineer cards.', category: 'work', status: 'off', initial: 'G' },
  { id: 'notion', name: 'Notion', blurb: 'Send notes about people to a page.', category: 'work', status: 'off', initial: 'N' },
  { id: 'hubspot', name: 'HubSpot', blurb: 'Sync people to your CRM.', category: 'work', status: 'off', initial: 'H' },
  { id: 'outlookcal', name: 'Outlook Calendar', blurb: 'Find events and free times.', category: 'calendar', status: 'off', initial: 'O' },
  { id: 'calendly', name: 'Calendly', blurb: 'Share your booking link.', category: 'calendar', status: 'off', initial: 'C' },
  { id: 'luma', name: 'Luma', blurb: 'Pull in events you RSVP to.', category: 'events', status: 'off', initial: 'L' },
  { id: 'eventbrite', name: 'Eventbrite', blurb: 'Pull in tickets you hold.', category: 'events', status: 'off', initial: 'E' },
  { id: 'meetup', name: 'Meetup', blurb: 'Pull in groups you join.', category: 'events', status: 'off', initial: 'M' },
];

export const seedCaptures: Capture[] = [
  { id: 'cap1', title: 'Morning check-in', quote: 'Coffee with Angela next week, ask Jess about the quote.', at: at(0, 8, 40), source: 'voice', noteIds: ['n3'], reminderIds: ['r1', 'r4'] },
  { id: 'cap2', title: 'Saved Maya Chen', quote: 'Product lead, keen to test with W100 scholars.', at: at(-1, 21, 12), eventId: 'e-fad', source: 'scan', noteIds: ['n6'], reminderIds: [] },
  { id: 'cap3', title: 'Jess Wong and Rafi Khan', quote: 'Jess wants a launch site quote. Rafi runs a 12-person agency.', at: at(-1, 20, 5), eventId: 'e-fad', source: 'voice', noteIds: ['n4', 'n5'], reminderIds: ['r4'] },
  { id: 'cap4', title: 'Angela Jones-Smith', quote: 'Runs a marketing agency, wants a launch partner.', at: at(-1, 18, 30), eventId: 'e-ss1', source: 'voice', noteIds: ['n1', 'n2'], reminderIds: ['r1'] },
];

export const seedTimeOptions: TimeOptions[] = [];

export const seedSettings: Settings = {
  morningReminders: true,
  morningTime: { h: 8, m: 0, pm: false },
  assistantChannel: 'app',
  visibleAtEvents: 'ask',
  contactsSynced: false,
  googleContactsSynced: false,
};

export const seedSession: Session = { signedIn: false, onboarded: false };

/** Mock phone address book size shown on the Sync contacts screen. */
export const PHONE_CONTACT_COUNT = 412;
