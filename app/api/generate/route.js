// POST /api/generate — the only place where the AI API key (Gemini or Groq) is used.
import { NextResponse } from "next/server";
import { supabaseForUser } from "@/lib/supabaseServer";
import {
  ENGINE_LABELS,
  ENGINE_NAMES,
  availableEngines,
  friendlyAiError,
  generateJson,
  limitUntil,
  resolveEngine,
} from "@/lib/ai";
import { blockedEngines, manilaTime, recordLimit } from "@/lib/aiLimits";
import { SYSTEM_INSTRUCTION, buildPrompt, cleanInput } from "@/lib/prompts";
import { schemaFor } from "@/lib/schemas";
import { tidyContent } from "@/lib/listText";
import { PLAN_LABELS, limitFor, startOfMonthManila } from "@/lib/plans";

export const maxDuration = 120; // seconds; long tests and lesson plans need time

const fail = (error, status) => NextResponse.json({ error }, { status });

export async function POST(request) {
  // 1. Identify the teacher from the access token sent by the browser.
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return fail("Please log in first.", 401);

  const supabase = supabaseForUser(token);
  const { data: userData, error: userError } = await supabase.auth.getUser(token);
  const user = userData?.user;
  if (userError || !user) return fail("Your session has expired. Please log in again.", 401);

  // 2. Check the form input.
  let input;
  try {
    input = cleanInput(await request.json());
  } catch (error) {
    return fail(error.message || "The form could not be read.", 400);
  }

  // 3. Enforce the subscription limit.
  const { data: profile } = await supabase.from("profiles").select("plan").eq("id", user.id).single();
  const plan = profile?.plan ?? "pending";
  const limit = limitFor(plan);

  if (plan === "pending") {
    return fail("Your account is waiting for private-beta approval. You'll be able to generate once it's approved.", 403);
  }

  const { count, error: countError } = await supabase
    .from("generations")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .gte("created_at", startOfMonthManila().toISOString());
  if (countError) return fail("Could not check your usage. Please try again.", 500);

  const used = count ?? 0;
  if (used >= limit) {
    return fail(
      `You've used all ${limit} generations on the ${PLAN_LABELS[plan]} plan this month. Your limit resets on the 1st.`,
      429
    );
  }

  // 4. Ask the AI the teacher chose, then log the generation so it counts toward the limit.
  const engine = resolveEngine(input.ai);
  const blocked = await blockedEngines();
  if (blocked[engine]) {
    const other = availableEngines().length > 1 ? " Choose another AI, or try again then." : " Please try again then.";
    return fail(`${ENGINE_NAMES[engine]} has used up its free limit until ${manilaTime(blocked[engine])}.${other}`, 429);
  }
  try {
    const raw = await generateJson(engine, {
      prompt: buildPrompt(input),
      schema: schemaFor(input.type),
      systemInstruction: SYSTEM_INSTRUCTION,
    });
    const content = tidyContent(input.type, raw, input);

    await supabase.from("generations").insert({ user_id: user.id, kind: input.type });

    // Remember which AI wrote it, for the AI-use declaration in exported files.
    return NextResponse.json({
      content,
      input: { ...input, ai: engine, engine: ENGINE_LABELS[engine] },
      usage: { used: used + 1, limit, plan },
    });
  } catch (error) {
    console.error("Generation failed:", error);
    // If the AI's free limit ran out, remember it so the Generate form greys that AI out for everyone.
    const until = limitUntil(engine, error);
    if (until && until.getTime() - Date.now() >= 60 * 1000) {
      await recordLimit(supabase, engine, until);
      const other = availableEngines().length > 1 ? " Choose another AI, or try again then." : " Please try again then.";
      return fail(`${ENGINE_NAMES[engine]} has used up its free limit until ${manilaTime(until)}.${other}`, 429);
    }
    return fail(friendlyAiError(engine, error), 502);
  }
}
