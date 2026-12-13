// City typeahead proxy: keeps the Google Places key server-side. Secret: GOOGLE_PLACES_KEY.
import { env, handler, json, limitUsage, requireUser } from '../_shared/http.ts';

handler(async (req) => {
  const { user } = await requireUser(req);
  const q = (new URL(req.url).searchParams.get('q') ?? '').slice(0, 80);
  if (q.length < 2) return json({ places: [] });
  await limitUsage(user.id, 'places', 1000);
  const r = await fetch('https://places.googleapis.com/v1/places:autocomplete', {
    method: 'POST',
    headers: { 'X-Goog-Api-Key': env('GOOGLE_PLACES_KEY'), 'content-type': 'application/json' },
    body: JSON.stringify({ input: q, includedPrimaryTypes: ['(cities)'] }),
  });
  if (!r.ok) return json({ error: `Places ${r.status}` }, 502);
  const body = await r.json();
  const places = (body.suggestions ?? []).map((s: any) => ({ id: s.placePrediction.placeId, name: s.placePrediction.structuredFormat.mainText.text, region: s.placePrediction.structuredFormat.secondaryText?.text ?? '' }));
  return json({ places });
});
