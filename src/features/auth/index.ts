/**
 * Sign-up and log-in through Supabase Auth. Screens call these and route on the result;
 * the store (src/data/store.tsx) loads the user's data when the session appears.
 */
import { Platform } from 'react-native';
import { config } from '@/config';
import { supabase } from '@/data/supabase';

export type AuthResult = { ok: true; needsConfirm?: boolean } | { ok: false; error: string };

const friendly = (m: string) => {
  if (/already registered|already been registered/i.test(m)) return 'That email already has an account. Log in instead.';
  if (/invalid login credentials/i.test(m)) return 'That email and password don’t match.';
  if (/email not confirmed/i.test(m)) return 'Confirm your email first: use the code or link we sent.';
  if (/provider is not enabled|unsupported provider/i.test(m)) return 'This sign-in option isn’t switched on yet. Use email for now.';
  if (/rate limit/i.test(m)) return 'Too many tries. Wait a minute, then try again.';
  if (/email address .* is invalid|not authorized/i.test(m)) return 'We can’t send email to that address yet. goen is in private testing.';
  return m;
};

const redirectTo = () => (Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.origin : undefined);

export async function signUpWithEmail(email: string, password: string): Promise<AuthResult> {
  const { data, error } = await supabase.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: redirectTo() } });
  if (error) return { ok: false, error: friendly(error.message) };
  // An existing, confirmed address comes back with no identities and no session.
  if (data.user && !data.session && data.user.identities?.length === 0) return { ok: false, error: friendly('already registered') };
  return { ok: true, needsConfirm: !data.session };
}

export async function verifySignupCode(email: string, token: string): Promise<AuthResult> {
  const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token, type: 'signup' });
  return error ? { ok: false, error: friendly(error.message) } : { ok: true };
}

export async function resendSignupCode(email: string) {
  const { error } = await supabase.auth.resend({ type: 'signup', email: email.trim(), options: { emailRedirectTo: redirectTo() } });
  if (error) throw new Error(friendly(error.message));
}

export async function logInWithEmail(email: string, password: string): Promise<AuthResult> {
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  return error ? { ok: false, error: friendly(error.message) } : { ok: true };
}

export async function sendPasswordReset(email: string): Promise<AuthResult> {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: redirectTo() });
  return error ? { ok: false, error: friendly(error.message) } : { ok: true };
}

/** Google, LinkedIn (OpenID Connect) or Apple. On web this leaves the page and comes back signed in. */
export async function logInWithProvider(provider: 'google' | 'linkedin' | 'apple'): Promise<AuthResult> {
  const key = provider === 'linkedin' ? 'linkedin_oidc' : provider;
  // A provider that isn't switched on would only show a raw error page after the redirect.
  try {
    const res = await fetch(`${config.supabaseUrl}/auth/v1/settings`, { headers: { apikey: config.supabaseKey } });
    const settings = await res.json();
    if (!settings?.external?.[key]) return { ok: false, error: friendly('provider is not enabled') };
  } catch {
    /* if settings can't be read, try anyway */
  }
  const { error } = await supabase.auth.signInWithOAuth({
    provider: provider === 'linkedin' ? 'linkedin_oidc' : provider,
    options: { redirectTo: redirectTo() },
  });
  return error ? { ok: false, error: friendly(error.message) } : { ok: true };
}
