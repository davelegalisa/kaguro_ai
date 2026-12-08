// For AIs that can only promise "some JSON", not KaGuro's exact format (free models on OpenRouter, Z.ai):
// the format is spelled out in the instructions, and the answer is repaired to fit it afterwards.
import { strictSchema } from "./strictSchema";
import { conformToSchema, looksLikeAnswer, unwrapAnswer } from "./conformToSchema";

// The answer was JSON, but not a KaGuro resource at all.
export class FormatError extends Error {}

// Some models wrap their JSON in ```json fences or add a sentence around it; take the JSON out.
export function parseJson(text) {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = fenced ? fenced[1] : text;
  try {
    return JSON.parse(body);
  } catch (error) {
    const start = body.indexOf("{");
    const end = body.lastIndexOf("}");
    if (start >= 0 && end > start) return JSON.parse(body.slice(start, end + 1));
    throw error;
  }
}

// The messages to send: KaGuro's instructions, plus the format written out in full.
export function plainJsonMessages({ prompt, schema, systemInstruction }) {
  return [
    { role: "system", content: `${systemInstruction}\n\nReply with one JSON object only: no markdown, no text before or after it.` },
    {
      role: "user",
      content: `${prompt}\n\nYour reply must be a JSON object that follows this JSON Schema exactly (same field names, every field present):\n${JSON.stringify(strictSchema(schema))}`,
    },
  ];
}

// Turns the AI's reply into an object that fits `schema`, or throws FormatError / SyntaxError.
export function readPlainJson(schema, text) {
  const answer = unwrapAnswer(schema, parseJson(text));
  if (!looksLikeAnswer(schema, answer)) throw new FormatError();
  return conformToSchema(schema, answer);
}
