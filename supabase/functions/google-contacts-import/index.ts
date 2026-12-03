// Imports Google Contacts (People API, contacts.readonly) into contacts + suggested identities.
// Needs Google OAuth verification for the sensitive scope. Secrets: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET.
// Nothing is merged automatically: matches against existing contacts become `suggested`.
import { adminClient, env, handler, json, requireUser } from '../_shared/http.ts';

handler(async (req) => {
  const { sb, user } = await requireUser(req);
  const { data: conn } = await sb.from('connectors').select('id').eq('provider', 'google_contacts').single();
  if (!conn) return json({ error: 'Connect Google first' }, 400);
  const admin = adminClient();
  const { data: secret } = await admin.from('connector_secrets').select('access_token, refresh_token').eq('connector_id', conn.id).single();
  if (!secret?.access_token) return json({ error: 'Google token missing' }, 400);
  let token = secret.access_token as string;
  const refresh = async () => {
    if (!secret.refresh_token) return false;
    const r = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ client_id: env('GOOGLE_CLIENT_ID'), client_secret: env('GOOGLE_CLIENT_SECRET'), refresh_token: secret.refresh_token, grant_type: 'refresh_token' }),
    });
    if (!r.ok) return false;
    const t = await r.json();
    token = t.access_token;
    await admin.from('connector_secrets').update({ access_token: token, expires_at: new Date(Date.now() + t.expires_in * 1000).toISOString() }).eq('connector_id', conn.id);
    return true;
  };
  let pageToken = '';
  let imported = 0;
  do {
    const url = `https://people.googleapis.com/v1/people/me/connections?personFields=names,phoneNumbers,emailAddresses,organizations&pageSize=500${pageToken ? `&pageToken=${pageToken}` : ''}`;
    let r = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (r.status === 401 && (await refresh())) r = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (r.status === 401) return json({ error: 'Reconnect Google' }, 401);
    if (!r.ok) return json({ error: `Google ${r.status}` }, 502);
    const body = await r.json();
    const rows = (body.connections ?? [])
      .filter((p: any) => p.names?.[0]?.displayName)
      .map((p: any) => ({ owner_id: user.id, display_name: p.names[0].displayName, phone: p.phoneNumbers?.[0]?.value ?? null, company: p.organizations?.[0]?.name ?? null, headline: p.organizations?.[0]?.title ?? null, source: 'google', external_ref: p.resourceName }));
    if (rows.length) {
      const { error } = await sb.from('contacts').upsert(rows, { onConflict: 'owner_id,source,external_ref', ignoreDuplicates: true });
      if (error) return json({ error: error.message }, 400);
      imported += rows.length;
    }
    pageToken = body.nextPageToken ?? '';
  } while (pageToken);
  return json({ imported });
});
