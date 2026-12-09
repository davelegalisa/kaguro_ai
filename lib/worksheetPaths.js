// Addresses of the public worksheet pages, e.g. /worksheets/grade-4/science/first-term.
import { WORKSHEET_GRADES, WORKSHEET_TERMS, slug, subjectsFor } from "./worksheetFolders";

export const gradeFromSlug = (s) => WORKSHEET_GRADES.find((g) => slug(g) === s) ?? null;
export const subjectFromSlug = (grade, s) => (grade ? subjectsFor(grade).find((x) => slug(x) === s) ?? null : null);
export const termFromSlug = (s) => WORKSHEET_TERMS.find((t) => slug(t) === s) ?? null;

const UUID = /([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;
export const worksheetSlug = (ws) => {
  const words = slug(ws.title).slice(0, 70).replace(/-+$/, "");
  return words ? `${words}-${ws.id}` : ws.id;
};
export const idFromWorksheetSlug = (s) => String(s ?? "").match(UUID)?.[1]?.toLowerCase() ?? null;

export function publicPath(grade, subject, term, ws) {
  const parts = ["/worksheets"];
  if (grade) parts.push(slug(grade));
  if (grade && subject) parts.push(slug(subject));
  if (grade && subject && term) parts.push(slug(term));
  if (grade && subject && term && ws) parts.push(worksheetSlug(ws));
  return parts.join("/");
}

// Only addresses inside this site are allowed after logging in (blocks "//evil.com").
export function safeNext(next) {
  const s = String(next ?? "");
  return s.startsWith("/") && !s.startsWith("//") && !s.startsWith("/\\") ? s : null;
}
