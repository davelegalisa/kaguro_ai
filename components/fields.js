"use client";
// Small form fields used by all three editors.

export function TextField({ label, value, onChange, rows = 2 }) {
  return (
    <label className="block">
      {label && <span className="label">{label}</span>}
      <textarea className="input" rows={rows} value={value ?? ""} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

// Edits a list of strings as "one item per line".
export function LinesField({ label, value, onChange, rows = 4 }) {
  return (
    <label className="block">
      {label && <span className="label">{label} <span className="font-normal text-tinta/50">(one per line)</span></span>}
      <textarea
        className="input"
        rows={rows}
        value={(value ?? []).join("\n")}
        onChange={(e) => onChange(e.target.value.split("\n"))}
        onBlur={(e) => onChange(e.target.value.split("\n").map((s) => s.trim()).filter(Boolean))}
      />
    </label>
  );
}

export function SmallSelect({ value, options, onChange }) {
  return (
    <select className="input py-1.5 text-xs" value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
  );
}

// Applies a change to a deep copy, so React sees a new object.
export function edit(content, onChange, mutate) {
  const next = structuredClone(content);
  mutate(next);
  onChange(next);
}

export function move(array, from, to) {
  if (to < 0 || to >= array.length) return;
  const [item] = array.splice(from, 1);
  array.splice(to, 0, item);
}
