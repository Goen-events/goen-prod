// Publishes a card: reserves a slug and marks it public. Returns the share URL.
import { handler, json, requireUser } from '../_shared/http.ts';

handler(async (req) => {
  const { sb, user } = await requireUser(req);
  const { cardId, slug } = await req.json();
  const clean = String(slug ?? '').toLowerCase().replace(/[^a-z0-9_.-]/g, '').slice(0, 30);
  if (clean.length < 2) return json({ error: 'Slug too short' }, 400);
  const { error } = await sb.from('cards').update({ slug: clean, is_published: true }).eq('id', cardId).eq('owner_id', user.id);
  if (error) return json({ error: error.code === '23505' ? 'That link is taken' : error.message }, 400);
  return json({ url: `https://${Deno.env.get('CARD_HOST') ?? 'goen.me'}/${clean}` });
});
