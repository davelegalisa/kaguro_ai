// Browser-side Supabase client: login, sign-up, and reading/saving the teacher's own data.
// The publishable key is safe to expose; Row Level Security protects each teacher's rows.
import { createClient } from "@supabase/supabase-js";

let client;

export function getSupabase() {
  if (!client) {
    client = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
    );
  }
  return client;
}
