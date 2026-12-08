// GET /api/engines — which AIs the Generate form can offer (only those with an API key set).
import { NextResponse, connection } from "next/server";
import { ENGINE_LABELS, availableEngines, defaultEngine } from "@/lib/ai";

export async function GET() {
  await connection(); // read the settings on every request, not once at build time
  return NextResponse.json({
    engines: availableEngines().map((id) => ({ id, label: ENGINE_LABELS[id] })),
    default: defaultEngine(),
  });
}
