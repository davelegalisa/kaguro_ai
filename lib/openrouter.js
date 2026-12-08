// Server-only: talks to OpenRouter (one key for hundreds of AI models) with your secret key.
// Never import this file from a "use client" component.
// Default model: Google's Gemma 4 26B, free on OpenRouter. Change it with OPENROUTER_MODEL.
// Free models allow 20 requests a minute and 50 a day for the whole app (1,000 a day once
// the OpenRouter account has bought at least $10 of credit). The daily count resets at midnight UTC (8 AM in Manila).
import { strictSchema } from "./strictSchema";

const BASE_URL = process.env.OPENROUTER_BASE_URL || "https://openrouter.ai/api/v1";
export const MODEL = process.env.OPENROUTER_MODEL || "google/gemma-4-26b-a4b-it:free";
// The answer cap. Gemma's free version can write up to 32,768 tokens; a 50-item test needs about 13,000.
const MAX_TOKENS = Number.parseInt(process.env.OPENROUTER_MAX_TOKENS || "16000", 10);
const NO_CREDIT_WAIT_MS = 60 * 60 * 1000; // paid models only: check again every hour

class OpenRouterError extends Error {
  constructor(status, message, metadata, retryAfter) {
    super(message);
    this.status = status;
    this.metadata = metadata || {};
    this.retryAfter = retryAfter;
  }
}
class CutOffError extends Error {}

// "google/gemma-4-26b-a4b-it:free" → "Gemma 4 26B A4B"
export function modelName(model = MODEL) {
  if (model === "openrouter/free") return "a free model";
  const words = model.split("/").pop().replace(/:.*$/, "").split("-").filter((w) => !["it", "instruct"].includes(w));
  const ACRONYMS = ["gpt", "oss", "glm", "lfm", "vl"];
  return words
    .map((w) =>
      /^[a-z]?\d+(\.\d+)?[bkm]?$/i.test(w) || ACRONYMS.includes(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)
    )
    .join(" ")
    .replace(/^GPT (\d)/, "GPT-$1");
}
const isFree = MODEL.endsWith(":free") || MODEL === "openrouter/free";

// For the AI-use declaration, e.g. "Gemma 4 26B A4B via OpenRouter".
export const label = () => `${modelName()} via OpenRouter`;
// For the button on the Generate form, e.g. "free Gemma 4 26B A4B".
export const note = () => (MODEL === "openrouter/free" ? "random free models" : `${isFree ? "free " : ""}${modelName()}`);

// Some models wrap their JSON in ```json fences; take the JSON out.
function parseJson(text) {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  return JSON.parse(fenced ? fenced[1] : text);
}

// Sends a prompt and returns a JavaScript object that follows `schema`.
export async function generateJson({ prompt, schema, systemInstruction }) {
  if (!process.env.OPENROUTER_API_KEY) {
    throw new Error("OPENROUTER_API_KEY is missing. Add it to .env.local and restart the server.");
  }
  const response = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      "X-Title": "KaGuro AI", // shows the app's name in your OpenRouter activity
    },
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
      // Only use providers that can follow KaGuro's format exactly.
      provider: { require_parameters: true },
      max_tokens: MAX_TOKENS,
    }),
    signal: AbortSignal.timeout(110_000),
  });

  const data = await response.json().catch(() => ({}));
  // OpenRouter can also report a failure inside a normal-looking answer.
  const failure = !response.ok ? data?.error : data?.error || data?.choices?.[0]?.error;
  if (!response.ok || failure) {
    const status = !response.ok ? response.status : Number(failure?.code) || 502;
    throw new OpenRouterError(
      status,
      failure?.message || `OpenRouter error ${status}`,
      failure?.metadata,
      Number(response.headers.get("retry-after")) || null
    );
  }

  const choice = data.choices?.[0];
  if (choice?.finish_reason === "length") throw new CutOffError();
  const text = choice?.message?.content;
  if (!text) throw new Error("OpenRouter returned an empty answer. Please try again.");
  return parseJson(text);
}

const source = (error) => String(error?.metadata?.limit_source ?? "");
const isDaily = (error) => /daily|per_day/.test(source(error)) || /per-day|per day/i.test(String(error?.message ?? ""));
const noCredit = (error) => error?.status === 402 && source(error) !== "openrouter_in_flight_budget";

function nextMidnightUtc(now = new Date()) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));
}

// When OpenRouter can't be used for a while: until when (a Date). Otherwise null.
export function limitUntil(error) {
  if (noCredit(error)) return new Date(Date.now() + NO_CREDIT_WAIT_MS);
  if (error?.status !== 429) return null;
  const reset = Number(error.metadata?.headers?.["X-RateLimit-Reset"]);
  if (reset > Date.now()) return new Date(reset); // milliseconds since 1970
  if (isDaily(error)) return nextMidnightUtc();
  if (error.retryAfter) return new Date(Date.now() + error.retryAfter * 1000);
  return null; // a short per-minute or upstream limit: just try again
}

// The message when OpenRouter is paused until `time` (Philippine time).
export function limitText(error, time) {
  if (noCredit(error)) return `OpenRouter's credit for KaGuro has run out, so it is paused until ${time}.`;
  if (isDaily(error)) return `OpenRouter has used up today's free requests until ${time}.`;
  return `OpenRouter has reached its limit until ${time}.`;
}

// Turns technical errors into messages a teacher can act on.
export function friendlyError(error) {
  const status = error?.status;
  const message = String(error?.message ?? "");
  if (error instanceof CutOffError) return "This was too long for one answer. Try fewer items or slides, or choose another AI.";
  if (error instanceof SyntaxError) return "OpenRouter's answer came back incomplete. Try again, or choose another AI.";
  if (noCredit(error)) return "OpenRouter's credit for KaGuro has run out. Choose another AI for now.";
  if (status === 429 || status === 402) return "OpenRouter's free model is busy right now. Try again in a minute, or choose another AI.";
  if (status === 401) return "The OpenRouter API key is not valid. Check OPENROUTER_API_KEY.";
  if (status === 403) return "OpenRouter's safety check blocked this request. Check the competency and instructions, or choose another AI.";
  if (status === 404 || status === 503) {
    return `No OpenRouter provider can run "${MODEL}" in KaGuro's format right now. Try again later, or check OPENROUTER_MODEL.`;
  }
  if (status === 400) return "OpenRouter could not write this in KaGuro's format. Try again, or choose another AI.";
  if (status === 408 || error?.name === "TimeoutError") return "OpenRouter took too long to answer. Try again, or choose another AI.";
  if (status >= 500) return "OpenRouter's model is having problems right now. Try again later, or choose another AI.";
  if (message.includes("OPENROUTER_API_KEY")) return message;
  return "Something went wrong while generating. Please try again.";
}
