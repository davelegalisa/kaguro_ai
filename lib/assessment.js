// Helpers shared by the assessment editor and the Word export,
// so the test paper, answer key, and TOS always agree.
import { BLOOM_LEVELS } from "./options";

export const LETTERS = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M", "N", "O", "P"];
export const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];

export function blankQuestion(type) {
  return {
    question: "",
    choices: type === "multiple_choice" ? ["", "", "", ""] : [],
    answer: type === "multiple_choice" ? "A" : "",
    explanation: "",
    bloomLevel: "Remembering",
    difficulty: "Easy",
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

// Table of Specifications: which item numbers fall under each Bloom's level.
export function tableOfSpecifications(content) {
  const items = numberedItems(content);
  const total = items.length || 1;
  const rows = BLOOM_LEVELS.map((level) => {
    const numbers = items.filter((i) => i.question.bloomLevel === level).map((i) => i.number);
    return { level, numbers, count: numbers.length, percent: Math.round((numbers.length / total) * 1000) / 10 };
  }).filter((row) => row.count > 0);
  return { rows, total: items.length };
}
