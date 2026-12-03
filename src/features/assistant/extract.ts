/**
 * Split what the user said into CONTEXT (what you know) and a REMINDER (what to do).
 *
 * Phase 2: `extractNote()` posts to the `extract-note` edge function (speech-to-text +
 * Claude, JSON out). Phase 1 and offline: a local rule-based splitter with the same output.
 * Either way nothing is saved until the user taps Save.
 */
import type { Contact } from '@/data/types';
import { escapeRegExp } from '@/data/selectors';
import { at } from '@/data/time';

export interface Extraction {
  personName?: string;
  contactId?: string;
  context?: string;
  reminder?: { text: string; why?: string; dueAt: string };
}

const REMIND = /(?:remind me to|reminder to|don'?t forget to|need to|follow up (?:with|on)|i promised to)\s+([^.]+)\.?/i;

export function localExtract(raw: string, contacts: Contact[]): Extraction {
  const text = raw.trim().replace(/^["“]|["”]$/g, '');
  if (!text) return {};

  // Who is it about? Prefer an existing contact's first name, else "Met <Name>".
  let contact: Contact | undefined;
  for (const c of contacts) {
    const first = c.name.trim().split(/\s+/)[0];
    if (first && new RegExp(`\\b${escapeRegExp(first)}\\b`, 'i').test(text)) {
      contact = c;
      break;
    }
  }
  const metMatch = text.match(/\bmet\s+([A-Z][a-z]+(?:\s[A-Z][a-z-]+)?)/);
  const personName = contact?.name ?? metMatch?.[1];

  // Reminder part.
  const rm = text.match(REMIND);
  let reminder: Extraction['reminder'];
  if (rm) {
    const action = rm[1].trim().replace(/\s+/g, ' ');
    const first = personName?.split(' ')[0];
    const why = action
      .replace(/^(message|text|email|call|ping|send)\s+(her|him|them|[A-Z][a-z]+)\s*/i, '')
      .replace(/^about\s+/i, 'About ');
    reminder = {
      text: first ? `Message ${first}` : capitalise(action),
      why: capitalise(why || action),
      dueAt: guessWhen(text),
    };
  }

  // Context: everything else, tidied into short sentences.
  let context = text.replace(REMIND, '').trim();
  context = context
    .replace(/^met\s+[A-Z][a-z]+(?:\s[A-Z][a-z-]+)?[,.]?\s*/i, '')
    .split(/,\s*|\.\s*/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => capitalise(s.replace(/^(she|he|they)\s+/i, '')))
    .join('. ');
  if (context && !/[.!?]$/.test(context)) context += '.';

  return { personName, contactId: contact?.id, context: context || undefined, reminder };
}

function guessWhen(text: string) {
  const t = text.toLowerCase();
  if (t.includes('tomorrow')) return at(1, 9);
  if (t.includes('next week')) return at(7, 9);
  const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const idx = days.findIndex((d) => t.includes(d));
  if (idx >= 0) {
    const diff = (idx - new Date().getDay() + 7) % 7 || 7;
    return at(diff, 9);
  }
  return at(2, 9);
}

function capitalise(s: string) {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

/** Phase 2 entry point. Falls back to the local splitter when no endpoint is configured. */
export async function extractNote(text: string, contacts: Contact[], endpoint?: string, token?: string): Promise<Extraction> {
  if (!endpoint) return localExtract(text, contacts);
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ text, people: contacts.map((c) => ({ id: c.id, name: c.name })) }),
    });
    if (!res.ok) throw new Error(String(res.status));
    return (await res.json()) as Extraction;
  } catch {
    return localExtract(text, contacts);
  }
}
