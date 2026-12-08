// Gemini sometimes starts list items with its own "1." or "•".
// The app adds numbers and bullets itself, so these helpers remove the extra ones.

const NUMBER_MARKER = /^\s*(?:\(\d{1,3}\)|\d{1,3}[.)]|(?:item|no\.?)\s*\d{1,3}\s*[:.)-])\s+/i;
const BULLET_MARKER = /^\s*[•●▪◦‣*–-]\s+/;

// "1. Write 458 912 in words." → "Write 458 912 in words."
// Decimals such as "1.5 kg of rice" are left alone.
export function stripListMarker(text) {
  if (typeof text !== "string") return text;
  return text.replace(NUMBER_MARKER, "").replace(BULLET_MARKER, "");
}

const tidyList = (list) => (Array.isArray(list) ? list.map(stripListMarker) : list);

// Cleans a freshly generated result before it reaches the editor.
export function tidyContent(type, content) {
  if (!content || typeof content !== "object") return content;

  if (type === "lesson_plan") {
    if (content.intentions) {
      content.intentions.learningObjectives = tidyList(content.intentions.learningObjectives);
      content.intentions.materials = tidyList(content.intentions.materials);
    }
    if (content.assessingLearning) {
      content.assessingLearning.items = tidyList(content.assessingLearning.items);
    }
    content.localizedExamples = tidyList(content.localizedExamples);
  }

  if (type === "assessment") {
    for (const section of content.sections ?? []) {
      for (const question of section.questions ?? []) {
        question.question = stripListMarker(question.question);
      }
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
