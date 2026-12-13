// Shared helpers for goen edge functions (Deno).
import { createClient, type SupabaseClient } from 'jsr:@supabase/supabase-js@2';

export const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

export const env = (k: string) => {
  const v = Deno.env.get(k);
  if (!v) throw new Error(`Missing secret ${k}`);
  return v;
};

/** Client acting as the signed-in caller (RLS applies). */
export function userClient(req: Request): SupabaseClient {
  return createClient(env('SUPABASE_URL'), env('SUPABASE_ANON_KEY'), { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } });
}

/** Service-role client. Only for writes a user may not make directly (swap-backs, secrets). */
export function adminClient(): SupabaseClient {
  return createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'));
}

export async function requireUser(req: Request) {
  const sb = userClient(req);
  const { data, error } = await sb.auth.getUser();
  if (error || !data.user) throw new Response('Unauthorized', { status: 401, headers: cors });
  return { sb, user: data.user };
}

/** Counts one use of `kind` for this user today; refuses with 429 past `limit`. Protects paid APIs. */
export async function limitUsage(userId: string, kind: string, limit: number) {
  const { data, error } = await adminClient().rpc('bump_usage', { p_owner: userId, p_kind: kind, p_limit: limit });
  if (error) throw new Error(error.message);
  if (data === false) throw new Response(JSON.stringify({ error: 'Daily limit reached. Try again tomorrow.' }), { status: 429, headers: { ...cors, 'Content-Type': 'application/json' } });
}

/** One-way hash of the caller's IP, for rate limits without storing the address. */
export async function ipHash(req: Request) {
  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'unknown';
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`goen:${ip}`));
  return Array.from(new Uint8Array(bytes).slice(0, 16), (b) => b.toString(16).padStart(2, '0')).join('');
}

export function handler(fn: (req: Request) => Promise<Response>) {
  return Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
    try {
      return await fn(req);
    } catch (e) {
      if (e instanceof Response) return e;
      console.error(e);
      return json({ error: e instanceof Error ? e.message : 'error' }, 500);
    }
  });
}
