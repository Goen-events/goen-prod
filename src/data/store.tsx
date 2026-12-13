/**
 * App store. Screens only talk to `useGoen()`.
 *
 * Signed in: state is loaded from Supabase (src/data/db.ts) and every action updates the
 * screen at once, then saves in the background. A failed save says so and reloads.
 * Demo: "Look around with sample data" loads src/data/seed.ts and saves nothing.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import * as Crypto from 'expo-crypto';
import { router } from 'expo-router';
import * as db from './db';
import * as seed from './seed';
import { supabase } from './supabase';
import { notify } from '@/features/dialog';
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
  /** False until the saved session (if any) has been checked and loaded. */
  ready: boolean;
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

const signedOutState: State = {
  ready: false,
  session: { signedIn: false, onboarded: false },
  profile: db.emptyProfile(),
  cards: [],
  contacts: [],
  identities: [],
  notes: [],
  reminders: [],
  events: [],
  attendance: [],
  attendees: [],
  wantToMeet: [],
  interactions: [],
  timeOptions: [],
  connectors: seed.seedConnectors.map((c) => ({ ...c, status: 'off' as const })),
  addedApps: [],
  captures: [],
  settings: db.defaultSettings,
};

const demoState = (): State => ({
  ready: true,
  session: { signedIn: true, onboarded: true, demo: true },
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
});

/** Database ids are UUIDs, made here so the screen and the database agree from the start. */
export const newId = (_prefix?: string) => Crypto.randomUUID();
const now = () => new Date().toISOString();

type Get = () => State;
type Set = (fn: (s: State) => State) => void;

function useActions(get: Get, set: Set, reload: () => Promise<void>) {
  return useMemo(() => {
    /**
     * Save in the background when signed in for real; demo saves nothing. Saves run one after
     * another in the order the user made them, so a note never arrives before its person.
     */
    const queue: { last: Promise<unknown> } = { last: Promise.resolve() };
    const save = (op: (uid: string) => Promise<unknown>) => {
      const { session } = get();
      if (session.demo || !session.userId) return;
      const uid = session.userId;
      queue.last = queue.last
        .then(() => op(uid))
        .catch((e: Error) => {
          notify('Couldn’t save that', `${e.message}\n\nYour latest saved data has been reloaded.`);
          return reload();
        });
    };

    return {
      /* session */
      signIn: (method: Session['method']) => set((s) => ({ ...s, session: { ...s.session, signedIn: true, method } })),
      finishOnboarding: () => {
        set((s) => ({ ...s, session: { ...s.session, signedIn: true, onboarded: true } }));
        save((uid) => db.updateSettings(uid, { onboarded: true }));
      },
      startDemo: () => set(() => demoState()),
      signOut: async () => {
        const demo = get().session.demo;
        set(() => ({ ...signedOutState, ready: true }));
        if (!demo) await supabase.auth.signOut();
      },
      reload,

      /* profile + cards */
      updateProfile: (patch: Partial<Profile>) => {
        set((s) => ({ ...s, profile: { ...s.profile, ...patch } }));
        save((uid) => db.updateProfile(uid, patch));
      },
      /** Gives the profile a free goen.me/<handle> from the name, once. */
      ensureHandle: async (): Promise<string> => {
        const { profile, session } = get();
        if (profile.handle) return profile.handle;
        const handle = session.demo || !session.userId ? db.slugify(profile.firstName) || 'me' : await db.pickHandle(profile.firstName, profile.lastName);
        set((s) => ({ ...s, profile: { ...s.profile, handle } }));
        save((uid) => db.updateProfile(uid, { handle }));
        return handle;
      },
      addCard: (card: Omit<GoenCard, 'id' | 'shares' | 'inWallet' | 'published' | 'slug'> & Partial<GoenCard>) => {
        const id = newId();
        const s0 = get();
        const slug = card.slug || `${s0.profile.handle || 'me'}-${db.slugify(card.name) || 'card'}-${id.slice(0, 4)}`;
        const full: GoenCard = { id, shares: 0, inWallet: false, published: false, ...card, slug };
        set((s) => ({ ...s, cards: [...s.cards, full] }));
        save((uid) => db.insertCard(uid, full, get().cards.length - 1));
        return id;
      },
      updateCard: (id: ID, patch: Partial<GoenCard>) => {
        set((s) => ({ ...s, cards: s.cards.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));
        save((uid) => db.updateCard(uid, id, patch));
      },
      moveCardToFront: (id: ID) => {
        set((s) => {
          const c = s.cards.find((x) => x.id === id);
          if (!c) return s;
          return { ...s, cards: [...s.cards.filter((x) => x.id !== id), c] };
        });
        save(() => db.sortCards(get().cards.map((c) => c.id)));
      },

      /* contacts */
      addContact: (c: Omit<Contact, 'id' | 'createdAt'>) => {
        const full: Contact = { ...c, id: newId(), createdAt: now() };
        set((s) => ({ ...s, contacts: [full, ...s.contacts] }));
        save((uid) => db.insertContact(uid, full));
        return full.id;
      },
      updateContact: (id: ID, patch: Partial<Contact>) => {
        set((s) => ({ ...s, contacts: s.contacts.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));
        save(() => db.updateContact(id, patch));
      },

      /* identities: suggestions are only ever linked by the user (rule 4) */
      setIdentityStatus: (id: ID, status: IdentityStatus) => {
        set((s) => ({ ...s, identities: s.identities.map((i) => (i.id === id ? { ...i, status } : i)) }));
        save(() => db.setIdentityStatus(id, status));
      },
      addIdentity: (i: Omit<ContactIdentity, 'id' | 'createdAt'>) => {
        const full: ContactIdentity = { ...i, id: newId(), createdAt: now() };
        set((s) => ({ ...s, identities: [...s.identities, full] }));
        save((uid) => db.insertIdentity(uid, full));
      },

      /* notes (context) and reminders are separate (rule 3) */
      addNote: (n: Omit<Note, 'id' | 'capturedAt'> & { capturedAt?: string }) => {
        const full: Note = { capturedAt: now(), ...n, id: newId() };
        set((s) => ({ ...s, notes: [full, ...s.notes] }));
        save((uid) => db.insertNote(uid, full));
        return full.id;
      },
      addReminder: (r: Omit<Reminder, 'id' | 'createdAt' | 'status'> & { status?: Reminder['status'] }) => {
        const full: Reminder = { status: 'open', ...r, id: newId(), createdAt: now() };
        set((s) => ({ ...s, reminders: [...s.reminders, full] }));
        save((uid) => db.insertReminder(uid, full));
        return full.id;
      },
      updateReminder: (id: ID, patch: Partial<Reminder>) => {
        set((s) => ({ ...s, reminders: s.reminders.map((r) => (r.id === id ? { ...r, ...patch } : r)) }));
        save(() => db.updateReminder(id, patch));
      },

      /* events */
      joinEvent: (a: Attendance) => {
        set((s) => ({ ...s, attendance: [...s.attendance.filter((x) => x.eventId !== a.eventId), a] }));
        save((uid) => db.upsertAttendance(uid, a));
      },
      updateAttendance: (eventId: ID, patch: Partial<Attendance>) => {
        set((s) => ({ ...s, attendance: s.attendance.map((a) => (a.eventId === eventId ? { ...a, ...patch } : a)) }));
        const a = get().attendance.find((x) => x.eventId === eventId);
        if (a) save((uid) => db.upsertAttendance(uid, a));
      },
      addEvent: (e: Omit<GoenEvent, 'id'>) => {
        const full: GoenEvent = { ...e, id: newId() };
        set((s) => ({ ...s, events: [...s.events, full] }));
        save((uid) => db.insertEvent(uid, full));
        return full.id;
      },
      /** Private shortlist. Attendee lists only exist in the demo for now, so this isn't saved. */
      toggleWantToMeet: (attendeeId: ID) =>
        set((s) => ({ ...s, wantToMeet: s.wantToMeet.includes(attendeeId) ? s.wantToMeet.filter((x) => x !== attendeeId) : [...s.wantToMeet, attendeeId] })),

      /* interactions: logged when the user opens a chat from goen or ticks Done */
      logInteraction: (i: Omit<Interaction, 'id' | 'at'>) => {
        const full: Interaction = { ...i, id: newId(), at: now() };
        set((s) => ({ ...s, interactions: [...s.interactions, full] }));
        save((uid) => db.insertInteraction(uid, full));
      },

      /* suggest times */
      saveTimeOptions: (t: Omit<TimeOptions, 'id' | 'createdAt'>) => {
        const full: TimeOptions = { ...t, id: newId(), createdAt: now() };
        set((s) => ({ ...s, timeOptions: [...s.timeOptions, full] }));
        save((uid) => db.insertTimeOptions(uid, full));
        return full.id;
      },
      /** Demo only: real picks happen on the public page through the pick-time function. */
      pickTime: (token: string, index: number) =>
        set((s) => ({ ...s, timeOptions: s.timeOptions.map((t) => (t.publicToken === token ? { ...t, pickedIndex: index } : t)) })),

      /* connectors */
      setConnector: (id: string, status: 'on' | 'off') => {
        set((s) => ({ ...s, connectors: s.connectors.map((c) => (c.id === id ? { ...c, status } : c)) }));
        save((uid) => db.setConnector(uid, id, status));
      },
      toggleApp: (id: string) => {
        const on = !get().addedApps.includes(id);
        set((s) => ({ ...s, addedApps: on ? [...s.addedApps, id] : s.addedApps.filter((x) => x !== id) }));
        save((uid) => db.setConnector(uid, id, on ? 'on' : 'off'));
      },

      /* assistant */
      addCapture: (c: Omit<Capture, 'id' | 'at'>) => {
        const full: Capture = { ...c, id: newId(), at: now() };
        set((s) => ({ ...s, captures: [full, ...s.captures] }));
        save((uid) => db.insertCapture(uid, full));
      },

      /* settings */
      updateSettings: (patch: Partial<Settings>) => {
        set((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
        save((uid) => db.updateSettings(uid, patch));
      },
    };
  }, [get, set, reload]);
}

export type Actions = ReturnType<typeof useActions>;
type Ctx = { state: State; actions: Actions };

const GoenContext = createContext<Ctx | null>(null);

export function GoenProvider({ children, initial }: { children: ReactNode; initial?: Partial<State> }) {
  const [state, setState] = useState<State>({ ...signedOutState, ...initial });
  // The ref is the source of truth so actions can read the state they just wrote.
  const ref = useRef(state);
  const get = useCallback(() => ref.current, []);
  const set = useCallback<Set>((fn) => {
    ref.current = fn(ref.current);
    setState(ref.current);
  }, []);

  const load = useCallback(
    async (userId: string, email?: string) => {
      try {
        const data = await db.loadAll(userId, email);
        const { onboarded, ...rest } = data;
        set((s) => ({ ...s, ...rest, attendees: [], ready: true, session: { signedIn: true, onboarded, userId, email, method: s.session.method } }));
      } catch (e) {
        notify('Couldn’t load your goen', (e as Error).message);
        set((s) => ({ ...s, ready: true }));
      }
    },
    [set],
  );

  const reload = useCallback(async () => {
    const { userId, email } = get().session;
    if (userId) await load(userId, email);
  }, [get, load]);

  useEffect(() => {
    if (initial) return; // tests / previews pass their own state
    let alive = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!alive) return;
      const u = data.session?.user;
      if (u) load(u.id, u.email ?? undefined);
      else set((s) => ({ ...s, ready: true }));
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      const u = session?.user;
      if (event === 'SIGNED_IN' && u && get().session.userId !== u.id) {
        set((s) => ({ ...s, ready: false }));
        // Never await Supabase calls inside this callback (supabase-js can deadlock); run after it.
        setTimeout(() => load(u.id, u.email ?? undefined), 0);
      }
      // The reset-password email link signs the user in; send them to choose a new password.
      if (event === 'PASSWORD_RECOVERY') setTimeout(() => router.replace('/new-password'), 0);
      if (event === 'SIGNED_OUT' && !get().session.demo) set(() => ({ ...signedOutState, ready: true }));
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, [initial, load, get, set]);

  const actions = useActions(get, set, reload);
  const value = useMemo(() => ({ state, actions }), [state, actions]);
  return <GoenContext.Provider value={value}>{children}</GoenContext.Provider>;
}

export function useGoen() {
  const ctx = useContext(GoenContext);
  if (!ctx) throw new Error('useGoen must be used inside <GoenProvider>');
  return ctx;
}

/** True when signed in for real (not the sample-data demo). */
export const isLive = (s: State) => !!s.session.userId && !s.session.demo;
