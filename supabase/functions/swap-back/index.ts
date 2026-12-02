// Public: someone who scanned a card shares their details back (with consent).
// Creates a contact for the card owner. Never returns anything about the owner.
import { adminClient, handler, json } from '../_shared/http.ts';

handler(async (req) => {
  const { slug, name, phone, email, links = [], consent } = await req.json();
  if (!consent) return json({ error: 'Consent required' }, 400);
  if (!name || (!phone && !email && !links.length)) return json({ error: 'Add a name and one way to reach you' }, 400);
  const sb = adminClient();
  const { data: card } = await sb.from('cards').select('id, owner_id').eq('slug', slug).eq('is_published', true).single();
  if (!card) return json({ error: 'Card not found' }, 404);
  const { data: contact, error } = await sb
    .from('contacts')
    .insert({ owner_id: card.owner_id, display_name: String(name).slice(0, 120), phone, source: 'swap_back', met_on: new Date().toISOString(), preferred: phone ? 'whatsapp' : null })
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
