import * as Crypto from 'expo-crypto';
import { at } from '@/data/time';

export type Block = { start: string; end: string; title: string };

/**
 * Mock free/busy for the next week. Phase 3 replaces this with Google / Outlook / Apple
 * free-busy (expo-calendar on device, edge function for Google/Outlook). Titles stay on device.
 */
export function busyBlocks(): Block[] {
  const out: Block[] = [];
  for (let d = 0; d < 8; d++) {
    out.push({ start: at(d, 9, 30), end: at(d, 10, 30), title: 'Team stand-up' });
    if (d % 2 === 0) out.push({ start: at(d, 13), end: at(d, 14, 30), title: 'Client review' });
    if (d % 3 === 1) out.push({ start: at(d, 15), end: at(d, 16), title: 'Focus time' });
  }
  return out;
}

const overlaps = (s: string, e: string, b: Block) => new Date(s) < new Date(b.end) && new Date(e) > new Date(b.start);

/** Three free 1-hour slots on different days, from tomorrow, inside working hours. */
export function threeFreeSlots(lengthMins = 60): { start: string; end: string }[] {
  const busy = busyBlocks();
  const slots: { start: string; end: string }[] = [];
  const hours = [11, 14, 16, 10];
  for (let d = 1; d < 10 && slots.length < 3; d++) {
    const day = new Date(at(d, 12)).getDay();
    if (day === 0 || day === 6) continue;
    for (const h of hours) {
      const start = at(d, h);
      const end = new Date(new Date(start).getTime() + lengthMins * 60000).toISOString();
      if (!busy.some((b) => overlaps(start, end, b))) {
        slots.push({ start, end });
        break;
      }
    }
  }
  return slots;
}

/** Unguessable link code for the public pick-a-time page. */
export function randomToken() {
  return Crypto.randomUUID().replace(/-/g, '').slice(0, 24);
}
