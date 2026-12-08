// Server-only: talks to the Gemini API with your secret key.
// Never import this file from a "use client" component.
import { GoogleGenAI } from "@google/genai";
import { nextMidnightPacific } from "./aiLimits";

const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash";
let client;

function getClient() {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is missing. Add it to .env.local and restart the server.");
  }
  if (!client) client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  return client;
}

// Sends a prompt and returns a JavaScript object that follows `schema`.
export async function generateJson({ prompt, schema, systemInstruction }) {
  const response = await getClient().models.generateContent({
    model: MODEL,
    contents: prompt,
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      responseJsonSchema: schema,
    },
  });

  const text = response.text;
  if (!text) throw new Error("Gemini returned an empty answer. Please try again.");
  return JSON.parse(text);
}

// Turns technical errors into messages a teacher can act on.
export function friendlyError(error) {
  const status = error?.status;
  const message = String(error?.message ?? "");
  if (status === 429) return "The AI is busy or the Gemini quota is used up. Wait a minute, then try again.";
  if (status === 404) return `The model "${MODEL}" was not found. Check GEMINI_MODEL in your environment variables.`;
  if (status === 400 && /api key/i.test(message)) return "The Gemini API key is not valid. Check GEMINI_API_KEY.";
  if (status === 403) return "The Gemini API key is not allowed to use this model. Check your key in Google AI Studio.";
  if (message.includes("GEMINI_API_KEY")) return message;
  if (error instanceof SyntaxError) return "The AI answer was cut off. Try fewer items or slides.";
  return "Something went wrong while generating. Please try again.";
}

// When a 429 means the free quota ran out: until when (a Date). Otherwise null.
export function limitUntil(error) {
  if (error?.status !== 429) return null;
  const message = String(error?.message ?? "");
  if (/PerDay/i.test(message)) return nextMidnightPacific(); // daily free quota resets at midnight Pacific
  const seconds = message.match(/retryDelay"?\s*:\s*"([\d.]+)s"/)?.[1] || message.match(/retry in ([\d.]+)s/i)?.[1];
  return new Date(Date.now() + (seconds ? Number(seconds) * 1000 : 60 * 1000));
}

// Older name, kept so nothing else breaks.
export const friendlyGeminiError = friendlyError;
