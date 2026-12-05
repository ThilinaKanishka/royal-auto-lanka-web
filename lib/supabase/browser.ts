"use client";
import { createBrowserClient } from "@supabase/ssr";

/** Browser client for the admin panel (uploads go straight to Supabase Storage). */
export function createBrowserSupabase() {
  return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
}
