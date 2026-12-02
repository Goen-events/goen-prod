/**
 * Contact sync. Phone contacts are the main record for a person (rule 4).
 *
 * Phase 2:
 *  - Phone: expo-contacts (needs a development build), read-only, names + numbers.
 *  - Google Contacts: People API `contacts.readonly` via the `google-contacts-import` edge
 *    function (sensitive scope: Google OAuth verification required before public launch).
 *  - LinkedIn: the user uploads Connections.csv from LinkedIn's data export
 *    (`linkedin-csv-import`). LinkedIn's sign-in API does not give connections.
 *
 * Imports never merge people: they create contacts and *suggested* identities that the
 * user reviews on Match profiles.
 */
import type { Contact, ContactIdentity } from '@/data/types';

export type ImportSource = 'phone' | 'google' | 'linkedin_csv';

export interface ImportResult {
  contacts: Omit<Contact, 'id' | 'createdAt'>[];
  suggestions: (Omit<ContactIdentity, 'id' | 'createdAt' | 'contactId'> & { forName: string })[];
}

/** Phase 1 mock: a few extra people plus identity suggestions for existing contacts. */
export async function runImport(source: ImportSource): Promise<ImportResult> {
  await new Promise((r) => setTimeout(r, 700));
  if (source === 'phone') {
    return {
      contacts: [
        { name: 'Olivia Hart', phone: '+61 400 555 712', source: 'phone' },
        { name: 'Ben Ito', phone: '+61 400 555 391', source: 'phone' },
      ],
      suggestions: [],
    };
  }
  if (source === 'google') {
    return {
      contacts: [{ name: 'Hannah Moore', headline: 'Partner', company: 'Blackbird', source: 'google' }],
      suggestions: [{ forName: 'Priya Nair', platform: 'email', handle: 'priya@seedling.vc', status: 'suggested', source: 'google', displayName: 'Priya Nair', detail: 'Google Contacts' }],
    };
  }
  return {
    contacts: [],
    suggestions: [{ forName: 'Tom Lee', platform: 'linkedin', handle: '/in/tomlee-dev', status: 'suggested', source: 'linkedin', displayName: 'Tom Lee', detail: 'Freelance engineer · LinkedIn' }],
  };
}

/** Parse LinkedIn's Connections.csv (First Name, Last Name, URL, Email Address, Company, Position). */
export function parseLinkedInCsv(csv: string) {
  const lines = csv.split(/\r?\n/).filter(Boolean);
  const headerIdx = lines.findIndex((l) => /^First Name,/i.test(l));
  if (headerIdx < 0) return [];
  const cols = lines[headerIdx].split(',').map((c) => c.trim().toLowerCase());
  const idx = (n: string) => cols.indexOf(n);
  return lines.slice(headerIdx + 1).map((l) => {
    const cells = l.match(/("([^"]|"")*"|[^,]*)(,|$)/g)?.map((c) => c.replace(/,$/, '').replace(/^"|"$/g, '').replace(/""/g, '"')) ?? [];
    return {
      name: `${cells[idx('first name')] ?? ''} ${cells[idx('last name')] ?? ''}`.trim(),
      url: cells[idx('url')] ?? '',
      email: cells[idx('email address')] ?? '',
      company: cells[idx('company')] ?? '',
      position: cells[idx('position')] ?? '',
    };
  });
}
