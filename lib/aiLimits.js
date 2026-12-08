// Server-only: remembers when an AI's free limit has run out, so the Generate form can grey it out.
// Uses the ai_limits table and set_ai_limit() function from supabase/schema.sql.
// If that SQL has not been run yet, everything here quietly does nothing.
import { createClient } from "@supabase/supabase-js";

const MIN_BLOCK_MS = 60 * 1000; // ignore per-minute limits; they clear by themselves

function publicClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

// { groq: "2026-12-09T08:00:00Z", ... } for every AI that is still out of free use.
export async function blockedEngines() {
  try {
    const { data, error } = await publicClient()
      .from("ai_limits")
      .select("engine, blocked_until")
      .gt("blocked_until", new Date().toISOString());
    if (error) return {};
    return Object.fromEntries((data ?? []).map((row) => [row.engine, row.blocked_until]));
  } catch {
    return {};
  }
}

// Records that `engine` is out of free use until `until` (a Date). `supabase` acts as the teacher.
export async function recordLimit(supabase, engine, until) {
  if (!process.env.AI_LIMITS_SECRET || !(until instanceof Date)) return;
  if (until.getTime() - Date.now() < MIN_BLOCK_MS) return;
  try {
    await supabase.rpc("set_ai_limit", {
      p_engine: engine,
      p_until: until.toISOString(),
      p_secret: process.env.AI_LIMITS_SECRET,
    });
  } catch {
    // Not fatal: the teacher still gets the "limit used up" message.
  }
}

// "4:00 PM" (or "tomorrow, 4:00 PM") in Philippine time.
export function manilaTime(iso) {
  const when = new Date(iso);
  const day = (d) => d.toLocaleDateString("en-PH", { timeZone: "Asia/Manila" });
  const time = when.toLocaleTimeString("en-PH", { timeZone: "Asia/Manila", hour: "numeric", minute: "2-digit" });
  return day(when) === day(new Date()) ? time : `tomorrow, ${time}`;
}

// Gemini's free daily quota resets at midnight Pacific time.
export function nextMidnightPacific(now = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Los_Angeles",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(now)
      .map((p) => [p.type, p.value])
  );
  const secondsIntoDay = Number(parts.hour) * 3600 + Number(parts.minute) * 60 + Number(parts.second);
  return new Date(now.getTime() + (86400 - secondsIntoDay) * 1000);
}

// "Please try again in 6m50.832s" → milliseconds
export function parseRetryText(message) {
  const match = String(message).match(/try again in\s+(?:(\d+)h)?(?:(\d+)m(?!s))?(?:([\d.]+)s)?/i);
  if (!match || !(match[1] || match[2] || match[3])) return null;
  return ((Number(match[1] || 0) * 60 + Number(match[2] || 0)) * 60 + Number(match[3] || 0)) * 1000;
}
