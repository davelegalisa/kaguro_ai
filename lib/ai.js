// Picks which AI writes a resource: Google Gemini, Groq, OpenRouter, or Z.ai.
// Teachers choose on the Generate form. Only AIs whose API key is set are offered.
// AI_PROVIDER (gemini, groq, openrouter, or zai) sets which one is selected first; if unset, Gemini is.
import * as gemini from "./gemini";
import * as groq from "./groq";
import * as openrouter from "./openrouter";
import * as zai from "./zai";

const PROVIDERS = { gemini, groq, openrouter, zai };

// Printed in the AI-use declaration of lesson plans.
export const ENGINE_LABELS = { gemini: "Google Gemini", groq: "GPT-OSS on Groq", openrouter: openrouter.label(), zai: zai.label() };

// The short note on each button of the Generate form.
export const ENGINE_NOTES = { gemini: "Google's AI", groq: "fast, free open models", openrouter: openrouter.note(), zai: zai.note() };

// Short names for messages to teachers.
export const ENGINE_NAMES = { gemini: "Gemini", groq: "Groq", openrouter: "OpenRouter", zai: "Z.ai" };

export function availableEngines() {
  return [
    process.env.GEMINI_API_KEY && "gemini",
    process.env.GROQ_API_KEY && "groq",
    process.env.OPENROUTER_API_KEY && "openrouter",
    process.env.ZAI_API_KEY && "zai",
  ].filter(Boolean);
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

// A Date if the error means the AI's free limit ran out, otherwise null.
export const limitUntil = (engine, error) => PROVIDERS[engine].limitUntil?.(error) ?? null;

// The message shown when an AI can't be used until `time`, e.g. "Groq has used up its free limit until 4:00 PM."
export const limitMessage = (engine, error, time) =>
  PROVIDERS[engine].limitText?.(error, time) ?? `${ENGINE_NAMES[engine]} has used up its free limit until ${time}.`;
