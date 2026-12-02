// Cron (e.g. every 15 min): for users whose morning time has arrived, push a digest of
// at most 3 reminders/nudges, each with its reason. Muted people are skipped.
// Schedule with pg_cron + pg_net or Supabase scheduled functions. Secrets: CRON_SECRET (sent as x-cron-secret), EXPO_ACCESS_TOKEN (optional).
import { adminClient, env, handler, json } from '../_shared/http.ts';

const MAX = 3;

handler(async (req) => {
  if (req.headers.get('x-cron-secret') !== env('CRON_SECRET')) return json({ error: 'Forbidden' }, 403);
  const sb = adminClient();
  const { data: users } = await sb.from('settings').select('owner_id, morning_time, timezone, push_token').eq('morning_reminders', true).not('push_token', 'is', null);
  let sent = 0;
  for (const u of users ?? []) {
    const local = new Date(new Date().toLocaleString('en-US', { timeZone: u.timezone }));
    const [h, m] = String(u.morning_time).split(':').map(Number);
    const mins = local.getHours() * 60 + local.getMinutes() - (h * 60 + m);
    if (mins < 0 || mins >= 15) continue;
    const { data: due } = await sb
      .from('reminders')
      .select('text, why, contacts!inner(display_name, muted)')
      .eq('owner_id', u.owner_id)
      .eq('status', 'open')
      .eq('contacts.muted', false)
      .lte('due_at', new Date(Date.now() + 864e5).toISOString())
      .order('due_at')
      .limit(MAX);
    if (!due?.length) continue;
    const body = due.map((r: any) => `${r.contacts.display_name}: ${r.why ?? r.text}`).join('\n');
    await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(Deno.env.get('EXPO_ACCESS_TOKEN') ? { Authorization: `Bearer ${Deno.env.get('EXPO_ACCESS_TOKEN')}` } : {}) },
      body: JSON.stringify({ to: u.push_token, title: `${due.length} to follow up today`, body, data: { url: 'goen://today' } }),
    });
    sent++;
  }
  return json({ sent });
});
