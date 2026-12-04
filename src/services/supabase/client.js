import { CONFIG, USE_SUPABASE } from '../../constants/config';

let clientPromise = null;
/** Lazily create the Supabase client (so mock mode never downloads the SDK). Only the public anon key is used here. */
export function getSupabase() {
  if (!USE_SUPABASE) return Promise.resolve(null);
  if (!clientPromise) {
    clientPromise = import('@supabase/supabase-js').then(({ createClient }) =>
      createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }));
  }
  return clientPromise;
}
