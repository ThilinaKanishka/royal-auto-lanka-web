import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { assertSupabaseConfigured, SUPABASE_ANON_KEY, SUPABASE_URL } from "./env";

/** Client acting as the logged-in admin (reads the session cookie). */
export async function createSessionClient() {
  assertSupabaseConfigured();
  const cookieStore = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) cookieStore.set(name, value, options);
        } catch {
          // Called from a Server Component: cookies are read-only there. The
          // proxy refreshes the session, so this can be ignored.
        }
      },
    },
  });
}
