// Public pick-a-time page backend. GET returns only the offered slots/place/note; POST records a pick.
// Nothing is booked: the proposer adds it to their own calendar.
import { adminClient, handler, json } from '../_shared/http.ts';

handler(async (req) => {
  const sb = adminClient();
  const url = new URL(req.url);
  const token = url.searchParams.get('token');
  const { data: t } = await sb.from('time_options').select('id, owner_id, title, slots, place, note, picked_index').eq('public_token', token).single();
  if (!t) return json({ error: 'Expired' }, 404);
  const { data: p } = await sb.from('profiles').select('first_name').eq('owner_id', t.owner_id).single();
  if (req.method === 'GET') {
    return json({ title: t.title, place: t.place, note: t.note, from: p?.first_name, picked: t.picked_index, slots: t.slots.map((s: any, i: number) => ({ ...s, i })).filter((s: any) => s.selected) });
  }
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  const { index } = await req.json().catch(() => ({}));
  if (!Number.isInteger(index) || !t.slots[index]?.selected) return json({ error: 'Not an offered time' }, 400);
  if (t.picked_index != null) return json({ error: 'A time was already picked' }, 409);
  // Conditional update so two people picking at once can't both win.
  const { data: won } = await sb.from('time_options').update({ picked_index: index }).eq('id', t.id).is('picked_index', null).select('id');
  if (!won?.length) return json({ error: 'A time was already picked' }, 409);
  // TODO: push the proposer "Picked: {slot}" with an "Add to calendar" action.
  return json({ ok: true });
});
