// Makes an AI answer fit KaGuro's format (a JSON schema from lib/schemas.js), so the editors and
// Word files never meet a missing or wrongly typed field. Used for AIs that can't be forced to
// follow the format exactly (for example some free models on OpenRouter).
//   - missing fields get an empty value ("" / [] / 1), extra fields are dropped
//   - numbers written as text become numbers, single values become one-item lists
//   - choices such as Bloom's levels are matched loosely ("remember" → "Remembering")

const squash = (value) => String(value).toLowerCase().replace(/[^a-z0-9]/g, "");

function toText(value) {
  if (value == null) return "";
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map(toText).filter(Boolean).join("\n");
  if (typeof value === "object") {
    return Object.values(value)
      .filter((v) => typeof v === "string" || typeof v === "number")
      .join(" ");
  }
  return String(value);
}

// Common other words for KaGuro's choices.
const SYNONYMS = { hard: "difficult", medium: "average", moderate: "average", knowledges: "knowledge", skill: "skills", attitude: "attitudes", values: "attitudes" };

function matchEnum(options, value) {
  const raw = squash(toText(value));
  const wanted = SYNONYMS[raw] ?? raw;
  if (!wanted) return options[0];
  return (
    options.find((o) => squash(o) === wanted) ||
    options.find((o) => squash(o).startsWith(wanted) || wanted.startsWith(squash(o))) ||
    options.find((o) => squash(o).includes(wanted) || wanted.includes(squash(o))) ||
    options[0]
  );
}

export function conformToSchema(schema, value) {
  if (!schema || typeof schema !== "object") return value;

  if (schema.type === "object") {
    const source = value && typeof value === "object" && !Array.isArray(value) ? value : {};
    const out = {};
    for (const [key, child] of Object.entries(schema.properties || {})) {
      out[key] = conformToSchema(child, source[key]);
    }
    return out;
  }

  if (schema.type === "array") {
    let items = value;
    if (items == null || items === "") items = [];
    else if (typeof items === "string") items = schema.items?.type === "string" ? items.split(/\n+/).map((s) => s.trim()).filter(Boolean) : [];
    else if (!Array.isArray(items)) items = [items];
    return items.map((item) => conformToSchema(schema.items, item));
  }

  if (schema.enum) return matchEnum(schema.enum, value);

  if (schema.type === "integer" || schema.type === "number") {
    const n = typeof value === "number" ? value : Number.parseFloat(toText(value).match(/-?\d+(\.\d+)?/)?.[0]);
    const fallback = schema.minimum ?? (schema.type === "integer" ? 1 : 0);
    if (!Number.isFinite(n)) return fallback;
    const rounded = schema.type === "integer" ? Math.round(n) : n;
    return schema.minimum != null ? Math.max(schema.minimum, rounded) : rounded;
  }

  if (schema.type === "boolean") return typeof value === "boolean" ? value : /^(true|yes|1)$/i.test(toText(value));

  return toText(value); // strings
}

// Some models wrap the answer, e.g. { "lessonPlan": { ... } }. Unwrap it when the top level
// has none of the expected fields but holds a single object that does.
export function unwrapAnswer(schema, value) {
  const keys = Object.keys(schema.properties || {});
  if (!value || typeof value !== "object" || Array.isArray(value)) return value;
  if (keys.some((k) => k in value)) return value;
  const inner = Object.values(value).filter((v) => v && typeof v === "object" && !Array.isArray(v));
  return inner.length === 1 && keys.some((k) => k in inner[0]) ? inner[0] : value;
}

// True when the answer has at least one of the format's top-level fields (it isn't something else entirely).
export function looksLikeAnswer(schema, value) {
  return !!value && typeof value === "object" && Object.keys(schema.properties || {}).some((k) => k in value);
}
