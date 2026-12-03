// Imports LinkedIn's Connections.csv (from the member's own data export).
// Each row becomes a `suggested` LinkedIn identity on a matching contact, or a new contact.
import { handler, json, requireUser } from '../_shared/http.ts';

function parseCsv(text: string) {
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((l) => l.startsWith('First Name'));
  if (start < 0) return [];
  const cols = lines[start].split(',');
  return lines.slice(start + 1).filter(Boolean).map((l) => {
    const cells = l.match(/("([^"]|"")*"|[^,]*)(,|$)/g)?.map((c) => c.replace(/,$/, '').replace(/^"|"$/g, '').replace(/""/g, '"')) ?? [];
    return Object.fromEntries(cols.map((c, i) => [c, cells[i] ?? '']));
  });
}

handler(async (req) => {
  const { sb, user } = await requireUser(req);
  const rows = parseCsv(await req.text());
  const { data: contacts } = await sb.from('contacts').select('id, display_name, source, external_ref');
  const byName = new Map((contacts ?? []).map((c) => [c.display_name.toLowerCase(), c.id]));
  // A re-import reuses contacts this importer created before (matched by profile URL).
  const byRef = new Map((contacts ?? []).filter((c) => c.source === 'linkedin_csv' && c.external_ref).map((c) => [c.external_ref as string, c.id]));
  let suggested = 0;
  for (const r of rows) {
    const name = `${r['First Name']} ${r['Last Name']}`.trim();
    if (!name || !r['URL']) continue;
    let contactId = byRef.get(r['URL']) ?? byName.get(name.toLowerCase());
    if (!contactId) {
      const { data } = await sb.from('contacts').insert({ owner_id: user.id, display_name: name, company: r['Company'] || null, headline: r['Position'] || null, source: 'linkedin_csv', external_ref: r['URL'] }).select('id').single();
      contactId = data?.id;
    }
    if (!contactId) continue;
    // Never overwrite a status the user already chose (linked / rejected).
    const { data: added } = await sb
      .from('contact_identities')
      .upsert({ owner_id: user.id, contact_id: contactId, platform: 'linkedin', handle: r['URL'], display_name: name, detail: [r['Position'], r['Company']].filter(Boolean).join(' @ '), status: 'suggested', source: 'linkedin_csv' }, { onConflict: 'contact_id,platform,handle', ignoreDuplicates: true })
      .select('id');
    if (added?.length) suggested++;
  }
  return json({ rows: rows.length, suggested });
});
