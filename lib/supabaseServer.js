// Server-side Supabase client that acts as the logged-in teacher.
// Because it carries the teacher's own access token, Row Level Security still applies:
// the API route can only read and write that teacher's rows.
import { createClient } from "@supabase/supabase-js";

export function supabaseForUser(accessToken) {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      global: { headers: { Authorization: `Bearer ${accessToken}` } },
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    }
  );
}
