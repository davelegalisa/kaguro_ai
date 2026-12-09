// Search helpers: cleaning what the teacher types, and the app's own sections as shortcuts.

// Characters that would break the database filter are dropped; at most 5 words are used.
export function searchWords(text) {
  return String(text ?? "")
    .replace(/[,()*%\\"'`:;]/g, " ")
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 1)
    .slice(0, 5);
}

export const MIN_QUERY = 2;
export const queryReady = (text) => searchWords(text).join(" ").length >= MIN_QUERY;

// Every word must appear somewhere in the text (case-insensitive).
export function matchesAll(words, ...fields) {
  const hay = fields.filter(Boolean).join(" ").toLocaleLowerCase("en");
  return words.every((w) => hay.includes(w.toLocaleLowerCase("en")));
}

// Splits text into [{ text, hit }] parts for highlighting the searched words.
export function highlightParts(text, words) {
  const s = String(text ?? "");
  if (!words.length || !s) return [{ text: s, hit: false }];
  const escaped = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).sort((a, b) => b.length - a.length);
  const split = new RegExp(`(${escaped.join("|")})`, "gi");
  const whole = new RegExp(`^(?:${escaped.join("|")})$`, "i");
  return s.split(split).filter(Boolean).map((part) => ({ text: part, hit: whole.test(part) }));
}

// Places in the app that a search can jump to.
export const SECTIONS = [
  { label: "Make a quiz or test", href: "/dashboard/generate?type=assessment", words: "quiz test exam assessment summative periodical tos table of specifications answer key pagsusulit" },
  { label: "Make a lesson plan (ILAW)", href: "/dashboard/generate?type=lesson_plan", words: "lesson plan ilaw dll dlp banghay aralin" },
  { label: "Make PowerPoint slides", href: "/dashboard/generate?type=slides", words: "slides powerpoint ppt presentation" },
  { label: "Unpack a competency", href: "/dashboard/generate?type=unpacking", words: "unpack unpacked competency ksa knowledge skills attitudes objectives" },
  { label: "My Library", href: "/dashboard/library", words: "library saved my work files" },
  { label: "My Classes", href: "/dashboard/classes", words: "classes class list learners students pupils section adviser" },
  { label: "Class records", href: "/dashboard/classes", words: "class record ecr e-class grades scores written works performance tasks transmutation" },
  { label: "Attendance (SF2)", href: "/dashboard/classes", words: "attendance sf2 school form 2 absent tardy present" },
  { label: "Report cards (SF9)", href: "/dashboard/classes", words: "report card sf9 school form 9 card grades general average core values" },
  { label: "Worksheets", href: "/dashboard/worksheets", words: "worksheets activity sheets download printables" },
  { label: "Item Analysis & MPS", href: "/dashboard/item-analysis", words: "item analysis mps mean percentage score mastery level difficulty index least learned" },
  { label: "Account", href: "/dashboard/account", words: "account profile plan password email" },
  { label: "Privacy policy", href: "/privacy", words: "privacy data policy" },
];

export function matchSections(words) {
  return SECTIONS.filter((s) => matchesAll(words, s.label, s.words));
}

// A short piece of longer text around the first searched word: "…effects of heat on the…".
export function snippet(text, words, size = 90) {
  const s = String(text ?? "").replace(/\s+/g, " ").trim();
  if (!s) return "";
  const lower = s.toLocaleLowerCase("en");
  const at = Math.min(...words.map((w) => lower.indexOf(w.toLocaleLowerCase("en"))).filter((i) => i >= 0));
  if (!Number.isFinite(at)) return "";
  const start = Math.max(0, at - Math.floor(size / 3));
  const end = Math.min(s.length, start + size);
  return `${start > 0 ? "…" : ""}${s.slice(start, end).trim()}${end < s.length ? "…" : ""}`;
}
