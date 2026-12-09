// Worksheet names for the public pages, read without logging in and cached for 5 minutes.
// (Only the columns that supabase/public-worksheets.sql makes public.)
import { cacheLife, cacheTag } from "next/cache";
import { createClient } from "@supabase/supabase-js";

export const PUBLIC_COLUMNS = "id, grade_level, subject, term, title, file_name, file_size, mime_type, created_at";

export async function getPublicWorksheets() {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300, expire: 86400 });
  cacheTag("public-worksheets");
  try {
    const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    const { data, error } = await supabase.from("worksheets").select(PUBLIC_COLUMNS).order("title");
    return error ? [] : data ?? [];
  } catch {
    return []; // Supabase unreachable: show empty folders rather than an error page
  }
}
