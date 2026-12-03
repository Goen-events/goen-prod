// Public: someone who scanned a card shares their details back (with consent).
// Creates a contact for the card owner. Never returns anything about the owner.
import { adminClient, handler, json } from '../_shared/http.ts';

handler(async (req) => {
  // Public endpoint: validate everything. Needs rate limiting (per IP + per card) before launch.
  const body = await req.json().catch(() => ({}));
  const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  const slug = str(body.slug, 60);
  const name = str(body.name, 120);
  const phone = str(body.phone, 40) || null;
  const email = str(body.email, 254) || null;
  const PLATFORMS = new Set(['linkedin', 'instagram', 'x', 'telegram', 'website', 'wechat']);
  const links = (Array.isArray(body.links) ? body.links : [])
    .slice(0, 8)
    .map((l: { platform?: unknown; value?: unknown }) => ({ platform: str(l?.platform, 20), value: str(l?.value, 200) }))
    .filter((l: { platform: string; value: string }) => PLATFORMS.has(l.platform) && l.value);
  if (body.consent !== true) return json({ error: 'Consent required' }, 400);
  if (phone && !/^\+?[\d\s().-]{6,}$/.test(phone)) return json({ error: 'Check the phone number' }, 400);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return json({ error: 'Check the email' }, 400);
  if (!name || (!phone && !email && !links.length)) return json({ error: 'Add a name and one way to reach you' }, 400);
  const sb = adminClient();
  const { data: card } = await sb.from('cards').select('id, owner_id').eq('slug', slug).eq('is_published', true).single();
  if (!card) return json({ error: 'Card not found' }, 404);
  const { data: contact, error } = await sb
    .from('contacts')
    .insert({ owner_id: card.owner_id, display_name: name, phone, source: 'swap_back', met_on: new Date().toISOString(), preferred: phone ? 'whatsapp' : null })
    .select('id')
    .single();
  if (error) return json({ error: error.message }, 400);
  const ids = [
    ...(email ? [{ platform: 'email', handle: email }] : []),
    ...links.map((l: { platform: string; value: string }) => ({ platform: l.platform, handle: l.value })),
  ].map((i) => ({ ...i, owner_id: card.owner_id, contact_id: contact.id, status: 'linked', source: 'swap_back', confirmed_at: new Date().toISOString() }));
  if (ids.length) await sb.from('contact_identities').insert(ids);
  await sb.from('swap_backs').insert({ card_id: card.id, owner_id: card.owner_id, name, phone, email, links, consent_at: new Date().toISOString(), contact_id: contact.id });
  // TODO: Expo push to the owner: "{name} shared their details back".
  return json({ ok: true });
});
