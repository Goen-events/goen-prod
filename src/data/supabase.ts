/**
 * The one Supabase client. On web the session lives in localStorage (supabase-js default)
 * and sign-in links are read from the URL; on iOS/Android it lives in AsyncStorage.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';
import { config } from '@/config';

const isWeb = Platform.OS === 'web';
const isBrowser = typeof window !== 'undefined';

export const supabase = createClient(config.supabaseUrl, config.supabaseKey, {
  auth: {
    storage: isWeb ? (isBrowser ? window.localStorage : undefined) : AsyncStorage,
    persistSession: !isWeb || isBrowser,
    autoRefreshToken: !isWeb || isBrowser,
    detectSessionInUrl: isWeb && isBrowser,
  },
});

/** Call an edge function as the signed-in user. Throws with the function's own error text. */
export async function callFunction<T>(name: string, body?: unknown, method: 'POST' | 'GET' = 'POST'): Promise<T> {
  const { data, error } = await supabase.functions.invoke(name, { body: method === 'GET' ? undefined : (body as object), method });
  if (error) {
    let msg = error.message;
    try {
      const ctx = (error as { context?: Response }).context;
      const j = ctx ? await ctx.json() : null;
      if (j?.error) msg = j.error;
    } catch {
      /* keep the generic message */
    }
    throw new Error(msg);
  }
  return data as T;
}
