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
  const { index } = await req.json();
  if (!t.slots[index]?.selected) return json({ error: 'Not an offered time' }, 400);
  await sb.from('time_options').update({ picked_index: index }).eq('id', t.id);
  // TODO: push the proposer "Picked: {slot}" with an "Add to calendar" action.
  return json({ ok: true });
});
