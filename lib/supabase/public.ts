import "server-only";
import { createClient } from "@supabase/supabase-js";
import { assertSupabaseConfigured, SUPABASE_ANON_KEY, SUPABASE_URL } from "./env";

/**
 * Anonymous client for public pages. It never carries a login, so it only sees
 * what Row Level Security allows the public to see (published content), and its
 * results can safely be cached and shared between visitors.
 */
export function createPublicClient() {
  assertSupabaseConfigured();
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
