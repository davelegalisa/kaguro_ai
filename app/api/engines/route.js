// GET /api/engines — which AIs the Generate form can offer (only those with an API key set),
// and whether any of them has used up its free limit for now.
import { NextResponse, connection } from "next/server";
import { ENGINE_LABELS, ENGINE_NOTES, availableEngines, defaultEngine } from "@/lib/ai";
import { blockedEngines, manilaTime } from "@/lib/aiLimits";

export async function GET() {
  await connection(); // read the settings on every request, not once at build time
  const blocked = await blockedEngines();
  return NextResponse.json({
    engines: availableEngines().map((id) => ({
      id,
      label: ENGINE_LABELS[id],
      note: ENGINE_NOTES[id],
      blockedUntil: blocked[id] ?? null,
      backAt: blocked[id] ? manilaTime(blocked[id]) : null,
    })),
    default: defaultEngine(),
  });
}
