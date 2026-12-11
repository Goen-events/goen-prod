import { callFunction, supabase } from '@/data/supabase';

/**
 * City typeahead. Phase 2 calls the `places` edge function, which proxies Google Places
 * Autocomplete (types=(cities)) so the API key stays server-side. Phase 1 uses a small
 * built-in list so "Mel" suggests Melbourne VIC, Melton, Melbourne FL, Melaka.
 */
export interface Place {
  id: string;
  name: string;
  region: string;
}

const CITIES: Place[] = [
  { id: 'mel-au', name: 'Melbourne', region: 'Victoria, Australia' },
  { id: 'melton-au', name: 'Melton', region: 'Victoria, Australia' },
  { id: 'mel-fl', name: 'Melbourne', region: 'Florida, United States' },
  { id: 'melaka-my', name: 'Melaka', region: 'Malaysia' },
  { id: 'syd-au', name: 'Sydney', region: 'New South Wales, Australia' },
  { id: 'bne-au', name: 'Brisbane', region: 'Queensland, Australia' },
  { id: 'per-au', name: 'Perth', region: 'Western Australia, Australia' },
  { id: 'adl-au', name: 'Adelaide', region: 'South Australia, Australia' },
  { id: 'cbr-au', name: 'Canberra', region: 'ACT, Australia' },
  { id: 'akl-nz', name: 'Auckland', region: 'New Zealand' },
  { id: 'sg', name: 'Singapore', region: 'Singapore' },
  { id: 'ldn-uk', name: 'London', region: 'United Kingdom' },
  { id: 'nyc-us', name: 'New York', region: 'New York, United States' },
  { id: 'sf-us', name: 'San Francisco', region: 'California, United States' },
];

/** Google Places through the `places` function when signed in; the short local list otherwise. */
export async function searchCities(q: string): Promise<Place[]> {
  const query = q.trim().toLowerCase();
  if (query.length < 2) return [];
  try {
    const { data } = await supabase.auth.getSession();
    if (data.session) {
      const res = await callFunction<{ places: Place[] }>(`places?q=${encodeURIComponent(q.trim())}`, undefined, 'GET');
      if (res.places?.length) return res.places.slice(0, 5);
    }
  } catch {
    /* fall back to the local list */
  }
  return CITIES.filter((c) => c.name.toLowerCase().startsWith(query)).slice(0, 4);
}
