// Server-only: talks to Groq (fast, free-tier AI that runs open models) with your secret key.
// Default model: OpenAI's open-weight GPT-OSS 120B. Never import this file from a "use client" component.
import { parseRetryText } from "./aiLimits";
import { strictSchema } from "./strictSchema";

const BASE_URL = process.env.GROQ_BASE_URL || "https://api.groq.com/openai/v1";
const MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-120b";
// Groq's free plan allows about 8,000 tokens per minute for this model, and that budget includes the prompt.
// Keep answers under this cap. Raise GROQ_MAX_TOKENS if you move to Groq's paid Developer plan.
const MAX_TOKENS = Number.parseInt(process.env.GROQ_MAX_TOKENS || "5000", 10);

class GroqError extends Error {
  constructor(status, message, retryAfter) {
    super(message);
    this.status = status;
    this.retryAfter = retryAfter;
  }
}
class CutOffError extends Error {}

// Sends a prompt and returns a JavaScript object that follows `schema`.
export async function generateJson({ prompt, schema, systemInstruction }) {
  if (!process.env.GROQ_API_KEY) {
    throw new Error("GROQ_API_KEY is missing. Add it to .env.local and restart the server.");
  }
  const response = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        { role: "system", content: systemInstruction },
        { role: "user", content: prompt },
      ],
      response_format: {
        type: "json_schema",
        json_schema: { name: "kaguro_resource", strict: true, schema: strictSchema(schema) },
      },
      reasoning_effort: "low", // think briefly, so more of the token budget goes to the answer
      max_completion_tokens: MAX_TOKENS,
    }),
    signal: AbortSignal.timeout(110_000),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new GroqError(
      response.status,
      data?.error?.message || `Groq error ${response.status}`,
      Number(response.headers.get("retry-after")) || null
    );
  }

  const choice = data.choices?.[0];
  if (choice?.finish_reason === "length") throw new CutOffError();
  const text = choice?.message?.content;
  if (!text) throw new Error("Groq returned an empty answer. Please try again.");
  return JSON.parse(text);
}

// When a 429 means the free limit ran out: until when (a Date). Otherwise null.
// Groq says how long to wait, e.g. "Please try again in 6m50.832s".
export function limitUntil(error) {
  if (error?.status !== 429) return null;
  const message = String(error?.message ?? "");
  const wait =
    parseRetryText(message) ??
    (error.retryAfter ? error.retryAfter * 1000 : null) ??
    (/per day/i.test(message) ? 10 * 60 * 1000 : 60 * 1000);
  return new Date(Date.now() + wait);
}

// Turns technical errors into messages a teacher can act on.
export function friendlyError(error) {
  const status = error?.status;
  const message = String(error?.message ?? "");
  if (error instanceof CutOffError || error instanceof SyntaxError || status === 413) {
    return "This is too long for Groq's free plan. Try fewer items or slides, or choose Gemini.";
  }
  if (status === 429) return "Groq's free limit is used up for now. Try again later, or choose Gemini.";
  if (status === 401) return "The Groq API key is not valid. Check GROQ_API_KEY.";
  if (status === 404) return `The model "${MODEL}" was not found. Check GROQ_MODEL in your environment variables.`;
  if (status === 400) return "Groq could not write this in KaGuro's format. Try again, or choose Gemini.";
  if (status >= 500) return "Groq is having problems right now. Try again later, or choose Gemini.";
  if (message.includes("GROQ_API_KEY")) return message;
  return "Something went wrong while generating. Please try again.";
}
