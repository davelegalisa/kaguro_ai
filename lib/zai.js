// Server-only: talks to Z.ai (maker of the GLM models) with your secret key. Never import this from a "use client" file.
// Default model: GLM-4.7-Flash, free on Z.ai's API. Change it with ZAI_MODEL (GLM-4.5-Flash is free too).
// The free models answer one request at a time for the whole app, so two teachers generating at the same
// moment may see "busy, try again". Z.ai promises JSON but not KaGuro's exact format, so the format is
// written into the instructions and the answer is repaired to fit (lib/plainJson.js).
import { FormatError, plainJsonMessages, readPlainJson } from "./plainJson";

const BASE_URL = process.env.ZAI_BASE_URL || "https://api.z.ai/api/paas/v4";
export const MODEL = process.env.ZAI_MODEL || "glm-4.7-flash";
// The answer cap. A 50-item test needs about 13,000 tokens.
const MAX_TOKENS = Number.parseInt(process.env.ZAI_MAX_TOKENS || "16000", 10);
const BLOCKED_WAIT_MS = 60 * 60 * 1000; // account problems: grey out for an hour, then check again

class ZaiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = String(code ?? "");
  }
}
class CutOffError extends Error {}
class SafetyError extends Error {}

// "glm-4.7-flash" → "GLM-4.7-Flash"
export function modelName(model = MODEL) {
  return model.replace(/^glm/i, "GLM").replace(/-([a-z])/g, (_, c) => "-" + c.toUpperCase()).replace(/x$/, "X");
}
const isFree = /flash$/i.test(MODEL) && !/flashx$/i.test(MODEL);

// For the AI-use declaration, e.g. "GLM-4.7-Flash by Z.ai".
export const label = () => `${modelName()} by Z.ai`;
// For the button on the Generate form, e.g. "free GLM-4.7-Flash".
export const note = () => `${isFree ? "free " : ""}${modelName()}`;

// Sends a prompt and returns a JavaScript object that follows `schema`.
export async function generateJson({ prompt, schema, systemInstruction }) {
  if (!process.env.ZAI_API_KEY) {
    throw new Error("ZAI_API_KEY is missing. Add it to .env.local and restart the server.");
  }
  const response = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.ZAI_API_KEY}` },
    body: JSON.stringify({
      model: MODEL,
      messages: plainJsonMessages({ prompt, schema, systemInstruction }),
      response_format: { type: "json_object" },
      thinking: { type: "disabled" }, // answer directly: much faster, and enough for school materials
      max_tokens: MAX_TOKENS,
    }),
    signal: AbortSignal.timeout(110_000),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok || data?.error) {
    throw new ZaiError(response.ok ? 500 : response.status, data?.error?.code, data?.error?.message || `Z.ai error ${response.status}`);
  }
  const choice = data.choices?.[0];
  if (choice?.finish_reason === "length") throw new CutOffError();
  if (choice?.finish_reason === "sensitive") throw new SafetyError();
  const text = choice?.message?.content;
  if (!text) throw new Error("Z.ai returned an empty answer. Please try again.");
  return readPlainJson(schema, text);
}

const BUSY = ["1302", "1305"]; // one request at a time / temporarily overloaded: just try again
const WINDOW_LIMIT = ["1308", "1310", "1316", "1317", "1318", "1319", "1320", "1321"]; // used up until a reset time
const ACCOUNT = ["1113", "1309", "1311", "1313", "1314", "1315"]; // balance, plan, or fair-use problems

// "Your limit will reset at 2026-12-09 12:00:00" → a Date. Times without a zone are taken as UTC+8
// (Z.ai's home time zone, the same as Manila).
function resetTime(message) {
  const match = String(message).match(/reset at\s+([0-9T:\-\s.+Z]+)/i);
  if (!match) return null;
  const text = match[1].replace(/[.\s]+$/, "").trim().replace(" ", "T");
  const when = new Date(/Z|[+-]\d{2}:?\d{2}$/.test(text) ? text : `${text}+08:00`);
  return Number.isNaN(when.getTime()) ? null : when;
}

// When Z.ai can't be used for a while: until when (a Date). Otherwise null.
export function limitUntil(error) {
  if (WINDOW_LIMIT.includes(error?.code)) {
    const when = resetTime(error.message);
    return when && when > Date.now() ? when : new Date(Date.now() + BLOCKED_WAIT_MS);
  }
  if (ACCOUNT.includes(error?.code)) return new Date(Date.now() + BLOCKED_WAIT_MS);
  return null;
}

// The message when Z.ai is paused until `time` (Philippine time).
export function limitText(error, time) {
  if (ACCOUNT.includes(error?.code)) return `Z.ai is not accepting KaGuro's requests right now, so it is paused until ${time}.`;
  return `Z.ai has used up its free limit until ${time}.`;
}

// Turns technical errors into messages a teacher can act on.
export function friendlyError(error) {
  const status = error?.status;
  const code = error?.code;
  const message = String(error?.message ?? "");
  if (error instanceof CutOffError) return "This was too long for one answer. Try fewer items or slides, or choose another AI.";
  if (error instanceof SyntaxError || error instanceof FormatError) {
    return "Z.ai's answer didn't follow KaGuro's format. Try again, or choose another AI.";
  }
  if (error instanceof SafetyError || code === "1301") {
    return "Z.ai's safety check blocked this request. Check the competency and instructions, or choose another AI.";
  }
  if (BUSY.includes(code) || status === 429) {
    return "Z.ai's free model is busy right now (it answers one request at a time). Try again in a minute, or choose another AI.";
  }
  if (status === 401) return "The Z.ai API key is not valid. Check ZAI_API_KEY.";
  if (code === "1211" || code === "1221" || code === "1222") return `Z.ai doesn't recognize the model "${MODEL}". Check ZAI_MODEL in your environment variables.`;
  if (code === "1261") return "This request is too long for Z.ai. Try fewer competencies or items, or choose another AI.";
  if (code === "1220" || status === 403) return "This Z.ai key isn't allowed to use the API. Check your account at z.ai.";
  if (status === 400) return "Z.ai could not write this in KaGuro's format. Try again, or choose another AI.";
  if (error?.name === "TimeoutError") return "Z.ai took too long to answer. Try again, or choose another AI.";
  if (status >= 500) return "Z.ai is having problems right now. Try again later, or choose another AI.";
  if (message.includes("ZAI_API_KEY")) return message;
  return "Something went wrong while generating. Please try again.";
}
