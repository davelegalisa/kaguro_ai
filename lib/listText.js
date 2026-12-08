// Gemini sometimes starts list items with its own "1." or "•".
// The app adds numbers and bullets itself, so these helpers remove the extra ones.

import { COGNITIVE_GROUPS } from "./options";

const NUMBER_MARKER = /^\s*(?:\(\d{1,3}\)|\d{1,3}[.)]|(?:item|no\.?)\s*\d{1,3}\s*[:.)-])\s+/i;
const BULLET_MARKER = /^\s*[•●▪◦‣*–-]\s+/;

// "1. Write 458 912 in words." → "Write 458 912 in words."
// Decimals such as "1.5 kg of rice" are left alone.
export function stripListMarker(text) {
  if (typeof text !== "string") return text;
  return text.replace(NUMBER_MARKER, "").replace(BULLET_MARKER, "");
}

// Splits the competency box into a list: one competency per line.
// A line that starts with a small letter or a plain number (like "1 000 000.") continues the line before it,
// so a competency that wrapped when it was pasted from a PDF stays whole.
export function splitCompetencies(text) {
  const competencies = [];
  for (const rawLine of String(text ?? "").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const startsNew = NUMBER_MARKER.test(line) || BULLET_MARKER.test(line) || /^\p{Lu}/u.test(line);
    if (startsNew || competencies.length === 0) competencies.push(stripListMarker(line));
    else competencies[competencies.length - 1] += ` ${line}`;
  }
  return competencies.filter(Boolean).slice(0, 15);
}

const groupOf = (bloomLevel) => {
  const index = COGNITIVE_GROUPS.findIndex((g) => g.levels.includes(bloomLevel));
  return index < 0 ? 0 : index;
};

const tidyList = (list) => (Array.isArray(list) ? list.map(stripListMarker) : list);

const LETTERS = ["A", "B", "C", "D"];

// Some AIs write "A. 70 000" even though the app adds the letters. Remove a letter only when it is the
// right one for that position (A for the first choice, B for the second...), so real text is never cut.
export function stripChoiceLetters(choices) {
  if (!Array.isArray(choices)) return choices;
  return choices.map((choice, i) => {
    if (typeof choice !== "string") return choice;
    const match = choice.match(/^\s*\(?([A-Da-d])\s*[.):]\s+/);
    return match && match[1].toUpperCase() === LETTERS[i] ? choice.slice(match[0].length) : choice;
  });
}

// Multiple choice answers should be a single letter: "a", "(A)", "A. 70 000" or "70 000" all become "A".
export function choiceLetter(answer, choices) {
  const text = String(answer ?? "").trim();
  const letter = text.match(/^\(?([A-Da-d])(?:\s*[.):]|\s|$)/)?.[1];
  if (letter) return letter.toUpperCase();
  const index = (choices ?? []).findIndex((c) => String(c).trim().toLowerCase() === text.toLowerCase());
  return index >= 0 && index < 4 ? LETTERS[index] : text;
}

// Cleans a freshly generated result before it reaches the editor.
export function tidyContent(type, content, input = {}) {
  if (!content || typeof content !== "object") return content;

  if (type === "lesson_plan") {
    if (content.intentions) {
      content.intentions.learningObjectives = tidyList(content.intentions.learningObjectives);
      content.intentions.keyPoints = tidyList(content.intentions.keyPoints);
      content.intentions.materials = tidyList(content.intentions.materials);
    }
    for (const step of content.learningExperiences ?? []) {
      step.phase = stripListMarker(step.phase);
      step.teacherActivities = tidyList(step.teacherActivities);
      step.learnerActivities = tidyList(step.learnerActivities);
    }
    if (content.assessingLearning) {
      content.assessingLearning.items = tidyList(content.assessingLearning.items);
      content.assessingLearning.answerKey = tidyList(content.assessingLearning.answerKey);
    }
    if (content.waysForward) {
      content.waysForward.reflectionQuestions = tidyList(content.waysForward.reflectionQuestions);
    }
  }

  if (type === "assessment") {
    const competencyCount = Math.max(1, input.competencies?.length ?? 1);
    for (const section of content.sections ?? []) {
      for (const question of section.questions ?? []) {
        question.question = stripListMarker(question.question);
        if (section.type === "multiple_choice") {
          question.choices = stripChoiceLetters(question.choices);
          question.answer = choiceLetter(question.answer, question.choices);
        }
        const n = Number.parseInt(question.competencyNumber, 10);
        question.competencyNumber = Number.isFinite(n) ? Math.min(competencyCount, Math.max(1, n)) : 1;
      }
      // Within each test part, keep each competency's items together, easiest first (like a TOS).
      section.questions = (section.questions ?? [])
        .map((question, order) => ({ question, order }))
        .sort((a, b) =>
          a.question.competencyNumber - b.question.competencyNumber ||
          groupOf(a.question.bloomLevel) - groupOf(b.question.bloomLevel) ||
          a.order - b.order
        )
        .map((x) => x.question);
    }
  }

  if (type === "unpacking") {
    content.knowledge = tidyList(content.knowledge);
    content.skills = tidyList(content.skills);
    content.attitudes = tidyList(content.attitudes);
  }

  if (type === "slides") {
    for (const slide of content.slides ?? []) slide.bullets = tidyList(slide.bullets);
  }

  return content;
}
