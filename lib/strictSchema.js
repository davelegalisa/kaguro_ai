// Shared by lib/groq.js and lib/openrouter.js.
// Strict JSON mode (Groq and OpenRouter) needs every object closed (additionalProperties: false)
// with every field required. Number and length limits such as "minimum" move into the description,
// because not every model accepts them.
export function strictSchema(schema) {
  if (Array.isArray(schema)) return schema.map(strictSchema);
  if (!schema || typeof schema !== "object") return schema;
  const out = {};
  const notes = [];
  for (const [key, value] of Object.entries(schema)) {
    if (["minimum", "maximum", "minItems", "maxItems", "minLength", "maxLength"].includes(key)) notes.push(`${key}: ${value}`);
    else if (key === "properties") out.properties = Object.fromEntries(Object.entries(value).map(([k, v]) => [k, strictSchema(v)]));
    else out[key] = strictSchema(value);
  }
  if (notes.length) out.description = [out.description, `(${notes.join(", ")})`].filter(Boolean).join(" ");
  if (out.type === "object") {
    out.additionalProperties = false;
    out.required = Object.keys(out.properties || {});
  }
  return out;
}
