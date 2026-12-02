/**
 * Phase 1 data store: in-memory state seeded with design data.
 *
 * Screens only talk to `useGoen()`. In Phase 2 the same action names are backed by
 * Supabase (see supabase/migrations) and this file becomes a thin cache over it.
 */
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import * as seed from './seed';
import type {
  Attendance,
  Attendee,
  Capture,
  Connector,
  Contact,
  ContactIdentity,
  GoenCard,
  GoenEvent,
  ID,
  IdentityStatus,
  Interaction,
  Note,
  Profile,
  Reminder,
  Session,
  Settings,
  TimeOptions,
} from './types';

export interface State {
  session: Session;
  profile: Profile;
  cards: GoenCard[];
  contacts: Contact[];
  identities: ContactIdentity[];
  notes: Note[];
  reminders: Reminder[];
  events: GoenEvent[];
  attendance: Attendance[];
  attendees: Attendee[];
  wantToMeet: ID[]; // private shortlist of attendee ids (nothing is sent)
  interactions: Interaction[];
  timeOptions: TimeOptions[];
  connectors: Connector[];
  addedApps: string[];
  captures: Capture[];
  settings: Settings;
}

const initialState: State = {
  session: seed.seedSession,
  profile: seed.seedProfile,
  cards: seed.seedCards,
  contacts: seed.seedContacts,
  identities: seed.seedIdentities,
  notes: seed.seedNotes,
  reminders: seed.seedReminders,
  events: seed.seedEvents,
  attendance: seed.seedAttendance,
  attendees: seed.seedAttendees,
  wantToMeet: [],
  interactions: seed.seedInteractions,
  timeOptions: seed.seedTimeOptions,
  connectors: seed.seedConnectors,
  addedApps: ['telegram'],
  captures: seed.seedCaptures,
  settings: seed.seedSettings,
};

let counter = 0;
export const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(counter++).toString(36)}`;
const now = () => new Date().toISOString();

function useActions(set: (fn: (s: State) => State) => void) {
  return useMemo(
    () => ({
      /* session */
      signIn: (method: Session['method']) => set((s) => ({ ...s, session: { ...s.session, signedIn: true, method } })),
      finishOnboarding: () => set((s) => ({ ...s, session: { ...s.session, signedIn: true, onboarded: true } })),
      signOut: () => set((s) => ({ ...s, session: { signedIn: false, onboarded: false } })),

      /* profile + cards */
      updateProfile: (patch: Partial<Profile>) => set((s) => ({ ...s, profile: { ...s.profile, ...patch } })),
      addCard: (card: Omit<GoenCard, 'id' | 'shares' | 'inWallet' | 'published' | 'slug'> & Partial<GoenCard>) => {
        const id = newId('card');
        set((s) => ({
          ...s,
          cards: [
            ...s.cards,
            { id, shares: 0, inWallet: false, published: false, slug: `${s.profile.handle}-${card.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, ...card },
          ],
        }));
        return id;
      },
      updateCard: (id: ID, patch: Partial<GoenCard>) => set((s) => ({ ...s, cards: s.cards.map((c) => (c.id === id ? { ...c, ...patch } : c)) })),
      moveCardToFront: (id: ID) =>
        set((s) => {
          const c = s.cards.find((x) => x.id === id);
          if (!c) return s;
          return { ...s, cards: [...s.cards.filter((x) => x.id !== id), c] };
        }),

      /* contacts */
      addContact: (c: Omit<Contact, 'id' | 'createdAt'>) => {
        const id = newId('p');
        set((s) => ({ ...s, contacts: [{ ...c, id, createdAt: now() }, ...s.contacts] }));
        return id;
      },
      updateContact: (id: ID, patch: Partial<Contact>) => set((s) => ({ ...s, contacts: s.contacts.map((c) => (c.id === id ? { ...c, ...patch } : c)) })),

      /* identities: suggestions are only ever linked by the user (rule 4) */
      setIdentityStatus: (id: ID, status: IdentityStatus) =>
        set((s) => ({ ...s, identities: s.identities.map((i) => (i.id === id ? { ...i, status } : i)) })),
      addIdentity: (i: Omit<ContactIdentity, 'id' | 'createdAt'>) =>
        set((s) => ({ ...s, identities: [...s.identities, { ...i, id: newId('i'), createdAt: now() }] })),

      /* notes (context) and reminders are separate (rule 3) */
      addNote: (n: Omit<Note, 'id' | 'capturedAt'> & { capturedAt?: string }) => {
        const id = newId('n');
        set((s) => ({ ...s, notes: [{ capturedAt: now(), ...n, id }, ...s.notes] }));
        return id;
      },
      addReminder: (r: Omit<Reminder, 'id' | 'createdAt' | 'status'> & { status?: Reminder['status'] }) => {
        const id = newId('r');
        set((s) => ({ ...s, reminders: [...s.reminders, { status: 'open', ...r, id, createdAt: now() }] }));
        return id;
      },
      updateReminder: (id: ID, patch: Partial<Reminder>) => set((s) => ({ ...s, reminders: s.reminders.map((r) => (r.id === id ? { ...r, ...patch } : r)) })),

      /* events */
      joinEvent: (a: Attendance) => set((s) => ({ ...s, attendance: [...s.attendance.filter((x) => x.eventId !== a.eventId), a] })),
      updateAttendance: (eventId: ID, patch: Partial<Attendance>) =>
        set((s) => ({ ...s, attendance: s.attendance.map((a) => (a.eventId === eventId ? { ...a, ...patch } : a)) })),
      addEvent: (e: Omit<GoenEvent, 'id'>) => {
        const id = newId('e');
        set((s) => ({ ...s, events: [...s.events, { ...e, id }] }));
        return id;
      },
      toggleWantToMeet: (attendeeId: ID) =>
        set((s) => ({ ...s, wantToMeet: s.wantToMeet.includes(attendeeId) ? s.wantToMeet.filter((x) => x !== attendeeId) : [...s.wantToMeet, attendeeId] })),

      /* interactions: logged when the user opens a chat from goen or ticks Done */
      logInteraction: (i: Omit<Interaction, 'id' | 'at'>) => set((s) => ({ ...s, interactions: [...s.interactions, { ...i, id: newId('x'), at: now() }] })),

      /* suggest times */
      saveTimeOptions: (t: Omit<TimeOptions, 'id' | 'createdAt'>) => {
        const id = newId('t');
        set((s) => ({ ...s, timeOptions: [...s.timeOptions, { ...t, id, createdAt: now() }] }));
        return id;
      },
      pickTime: (token: string, index: number) =>
        set((s) => ({ ...s, timeOptions: s.timeOptions.map((t) => (t.publicToken === token ? { ...t, pickedIndex: index } : t)) })),

      /* connectors */
      setConnector: (id: string, status: 'on' | 'off') =>
        set((s) => ({ ...s, connectors: s.connectors.map((c) => (c.id === id ? { ...c, status } : c)) })),
      toggleApp: (id: string) =>
        set((s) => ({ ...s, addedApps: s.addedApps.includes(id) ? s.addedApps.filter((x) => x !== id) : [...s.addedApps, id] })),

      /* assistant */
      addCapture: (c: Omit<Capture, 'id' | 'at'>) => set((s) => ({ ...s, captures: [{ ...c, id: newId('cap'), at: now() }, ...s.captures] })),

      /* settings */
      updateSettings: (patch: Partial<Settings>) => set((s) => ({ ...s, settings: { ...s.settings, ...patch } })),
    }),
    [set],
  );
}

export type Actions = ReturnType<typeof useActions>;
type Ctx = { state: State; actions: Actions };

const GoenContext = createContext<Ctx | null>(null);

export function GoenProvider({ children, initial }: { children: ReactNode; initial?: Partial<State> }) {
  const [state, setState] = useState<State>({ ...initialState, ...initial });
  const set = useCallback((fn: (s: State) => State) => setState(fn), []);
  const actions = useActions(set);
  const value = useMemo(() => ({ state, actions }), [state, actions]);
  return <GoenContext.Provider value={value}>{children}</GoenContext.Provider>;
}

export function useGoen() {
  const ctx = useContext(GoenContext);
  if (!ctx) throw new Error('useGoen must be used inside <GoenProvider>');
  return ctx;
}
