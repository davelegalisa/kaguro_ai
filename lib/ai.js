// Picks which AI writes a resource: Google Gemini or Groq.
// Teachers choose on the Generate form. Only AIs whose API key is set are offered.
// AI_PROVIDER (gemini or groq) sets which one is selected first; if unset, Gemini is.
import * as gemini from "./gemini";
import * as groq from "./groq";

const PROVIDERS = { gemini, groq };

// Printed in the AI-use declaration of lesson plans.
export const ENGINE_LABELS = { gemini: "Google Gemini", groq: "GPT-OSS on Groq" };

export function availableEngines() {
  return [process.env.GEMINI_API_KEY && "gemini", process.env.GROQ_API_KEY && "groq"].filter(Boolean);
}

export function defaultEngine() {
  const preferred = String(process.env.AI_PROVIDER || "gemini").toLowerCase();
  const available = availableEngines();
  return available.includes(preferred) ? preferred : available[0] || "gemini";
}

// The teacher's choice if it is set up, otherwise the default.
export function resolveEngine(requested) {
  return availableEngines().includes(requested) ? requested : defaultEngine();
}

export const generateJson = (engine, args) => PROVIDERS[engine].generateJson(args);
export const friendlyAiError = (engine, error) => PROVIDERS[engine].friendlyError(error);
