// Helpers shared by the assessment editor and the Word export,
// so the test paper, answer key, and TOS always agree.
import { COGNITIVE_GROUPS } from "./options";

export const LETTERS = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M", "N", "O", "P"];
export const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];

export function blankQuestion(type, competencyNumber = 1) {
  return {
    question: "",
    choices: type === "multiple_choice" ? ["", "", "", ""] : [],
    answer: type === "multiple_choice" ? "A" : "",
    explanation: "",
    bloomLevel: "Remembering",
    difficulty: "Easy",
    competencyNumber,
  };
}

// Column B of a matching section: every answer once, in alphabetical order.
export function matchingChoices(section) {
  const answers = section.questions.map((q) => q.answer.trim()).filter(Boolean);
  return [...new Set(answers)].sort((a, b) => a.localeCompare(b));
}

// Every item with its continuous number across all sections (1, 2, 3 …).
export function numberedItems(content) {
  let number = 0;
  return (content.sections ?? []).flatMap((section, sectionIndex) =>
    section.questions.map((question, questionIndex) => ({
      number: ++number,
      section,
      sectionIndex,
      question,
      questionIndex,
    }))
  );
}

// What the answer key shows for one item.
export function answerKeyText(section, question) {
  if (section.type === "multiple_choice") {
    const index = LETTERS.indexOf(question.answer.trim().toUpperCase());
    const choice = question.choices[index];
    return choice ? `${LETTERS[index]}. ${choice}` : question.answer;
  }
  if (section.type === "matching") {
    const index = matchingChoices(section).indexOf(question.answer.trim());
    return index >= 0 ? `${LETTERS[index]}. ${question.answer}` : question.answer;
  }
  return question.answer;
}

// ---------- Table of Specifications ----------

// The competencies a test covers. Older saved tests have only one.
export function competencyList(input = {}) {
  if (Array.isArray(input.competencies) && input.competencies.length) return input.competencies;
  return [input.competency || ""];
}

// Which competency an item measures (1 when the test has only one).
export function competencyOf(question, competencyCount) {
  const n = Number.parseInt(question.competencyNumber, 10);
  return Number.isFinite(n) ? Math.min(competencyCount, Math.max(1, n)) : 1;
}

// 40 items over 7 competencies → [6, 6, 6, 6, 6, 5, 5]
export function splitEvenly(total, parts) {
  const base = Math.floor(total / parts);
  return Array.from({ length: parts }, (_, i) => base + (i < total % parts ? 1 : 0));
}

// "60-30-10" → [60, 30, 10]
export function difficultyPercents(mix = "60-30-10") {
  const parts = String(mix).split("-").map(Number);
  return parts.length === 3 && parts.every(Number.isFinite) ? parts : [60, 30, 10];
}

// 40 items at 60-30-10 → [24, 12, 4]
export function cognitiveTargets(total, mix) {
  const [easy, average] = difficultyPercents(mix);
  const a = Math.round((total * easy) / 100);
  const b = Math.min(total - a, Math.round((total * average) / 100));
  return [a, b, total - a - b];
}

const DASH = "\u2013"; // en dash

// [1, 2, 3, 4, 5, 9] → "1 – 5, 9"
export function itemRanges(numbers) {
  const sorted = [...numbers].sort((a, b) => a - b);
  const parts = [];
  for (let i = 0; i < sorted.length; i++) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1] === sorted[j] + 1) j++;
    parts.push(j > i ? `${sorted[i]} ${DASH} ${sorted[j]}` : String(sorted[i]));
    i = j;
  }
  return parts.join(", ");
}

// Item numbers for a TOS cell: "(6, 7, 8, 9)"; long runs are shortened: "(1 – 24)".
export function itemList(numbers) {
  const sorted = [...numbers].sort((a, b) => a - b);
  const parts = [];
  for (let i = 0; i < sorted.length; i++) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1] === sorted[j] + 1) j++;
    if (j - i >= 4) parts.push(`${sorted[i]} ${DASH} ${sorted[j]}`);
    else for (let k = i; k <= j; k++) parts.push(String(sorted[k]));
    i = j;
  }
  return `(${parts.join(", ")})`;
}

const oneDecimal = (part, total) => (total ? Math.round((part / total) * 1000) / 10 : 0);

// Table of Specifications in the DepEd layout: one row per competency,
// with the items split into Remembering & Understanding, Applying & Analyzing, and Evaluating & Creating.
export function tableOfSpecifications(content, input = {}) {
  const items = numberedItems(content);
  const total = items.length;
  const competencies = competencyList(input);
  const targets = difficultyPercents(input.difficultyMix);

  const rows = competencies.map((competency, index) => {
    const mine = items.filter((i) => competencyOf(i.question, competencies.length) === index + 1);
    return {
      number: index + 1,
      competency,
      count: mine.length,
      weight: `${oneDecimal(mine.length, total).toFixed(1)}%`,
      groups: COGNITIVE_GROUPS.map((g) => mine.filter((i) => g.levels.includes(i.question.bloomLevel)).map((i) => i.number)),
      placement: itemRanges(mine.map((i) => i.number)),
    };
  });

  const totals = COGNITIVE_GROUPS.map((group, g) => {
    const count = rows.reduce((sum, row) => sum + row.groups[g].length, 0);
    return { count, percent: `${oneDecimal(count, total)}%` };
  });

  return {
    rows,
    total,
    totals,
    headers: COGNITIVE_GROUPS.map((group, g) => ({ label: group.label, target: `${targets[g]}%` })),
    placement: itemRanges(items.map((i) => i.number)),
  };
}

// "MATHEMATICS 4 — FIRST TERM / PERIODICAL EXAMINATION"
export function tosSubtitle(content, input = {}) {
  const grade = String(input.gradeLevel || "").replace(/^Grade\s+/i, "");
  const testName = input.testType || content.title || "";
  let text = `${input.subject || ""} ${grade}`.trim();
  if (input.term) text += ` \u2014 ${input.term}`;
  if (testName) text += input.term ? ` / ${testName}` : ` \u2014 ${testName}`;
  return text.toUpperCase();
}
