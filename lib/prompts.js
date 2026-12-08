// Everything KaGuro AI tells the AI (Gemini, Groq, OpenRouter, or Z.ai) lives in this file.
// Improve the app's output by improving these instructions.
import {
  DIFFICULTY_MIX,
  GRADE_LEVELS,
  LANGUAGES,
  QUESTION_TYPES,
  RESOURCE_TYPES,
  SUBJECTS,
  TERMS,
  TEST_TYPES,
} from "./options";
import { cognitiveTargets, splitEvenly } from "./assessment";
import { splitCompetencies } from "./listText";

export const SYSTEM_INSTRUCTION = `You are KaGuro AI, a teaching assistant for public school teachers in the Philippines.
- Align everything with the DepEd MATATAG Curriculum and the exact learning competency the teacher gives.
- Never invent competency codes. Reuse the code the teacher gives, or leave it out.
- Write only in the requested output language.
- Use localized, culturally relevant examples: Filipino names, places, food, livelihoods, festivals, and the teacher's local context when given.
- Keep content accurate, age-appropriate, inclusive, and free of stereotypes.
- Never include personal information about real learners.
- Never start list items or questions with your own numbers or bullet symbols. The app numbers them.
- Follow the JSON schema exactly.`;

// ---------- Input checking (never trust what the browser sends) ----------
const pick = (value, allowed, fallback) => (allowed.includes(value) ? value : fallback);
const clip = (value, max) => String(value ?? "").trim().slice(0, max);
const clamp = (value, min, max, fallback) => {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

export function cleanInput(raw = {}) {
  const input = {
    type: pick(raw.type, RESOURCE_TYPES.map((t) => t.id), null),
    gradeLevel: pick(raw.gradeLevel, GRADE_LEVELS, "Grade 4"),
    subject: pick(raw.subject, SUBJECTS, "Science"),
    term: pick(raw.term, TERMS, "First Term"),
    week: clip(raw.week, 10),
    competency: clip(raw.competency, 3000),
    competencyCode: clip(raw.competencyCode, 60),
    language: pick(raw.language, LANGUAGES.map((l) => l.id), "English"),
    localContext: clip(raw.localContext, 200),
    extraInstructions: clip(raw.extraInstructions, 1000),
    // assessment options
    itemCount: clamp(raw.itemCount, 5, 50, 20),
    questionTypes: (Array.isArray(raw.questionTypes) ? raw.questionTypes : []).filter((q) =>
      QUESTION_TYPES.some((t) => t.id === q)
    ),
    difficultyMix: pick(raw.difficultyMix, DIFFICULTY_MIX.map((d) => d.id), "60-30-10"),
    testType: pick(raw.testType, TEST_TYPES, "Summative Test"),
    // which AI the teacher chose (checked again against the API keys in /api/generate)
    ai: pick(raw.ai, ["gemini", "groq", "openrouter", "zai"], ""),
    // lesson plan options
    minutes: clamp(raw.minutes, 20, 240, 50),
    // slides options
    slideCount: clamp(raw.slideCount, 5, 20, 10),
    // unpacking options
    days: clamp(raw.days, 1, 10, 5),
  };

  if (!input.type) throw new Error("Choose what to generate.");
  if (input.competency.length < 10) throw new Error("Type the learning competency (at least 10 characters).");
  if (input.type === "assessment") {
    if (input.questionTypes.length === 0) input.questionTypes = ["multiple_choice"];
    // One competency per line, e.g. all the competencies of a periodical exam.
    input.competencies = splitCompetencies(input.competency);
    if (input.competencies.length === 0) input.competencies = [input.competency];
  }
  return input;
}

// ---------- Prompts ----------
function context(input) {
  return [
    `Grade level: ${input.gradeLevel}`,
    `Learning area: ${input.subject}`,
    `Term: ${input.term}${input.week ? `, Week ${input.week}` : ""}`,
    input.competencies?.length > 1
      ? `Learning competencies:\n${input.competencies.map((c, i) => `${i + 1}. ${c}`).join("\n")}`
      : `Learning competency: ${input.competencies?.[0] ?? input.competency}`,
    input.competencyCode && `Competency code: ${input.competencyCode}`,
    `Output language: ${input.language}`,
    input.localContext && `Local context for examples: ${input.localContext}`,
    input.extraInstructions && `Teacher's extra instructions: ${input.extraInstructions}`,
  ]
    .filter(Boolean)
    .join("\n");
}

function assessmentPrompt(input) {
  const total = input.itemCount;
  const competencies = input.competencies ?? [input.competency];
  const perCompetency = splitEvenly(total, competencies.length);
  const [easy, average, difficult] = cognitiveTargets(total, input.difficultyMix);
  const competencyRule =
    competencies.length > 1
      ? `- Items per competency: ${perCompetency.map((n, i) => `competency ${i + 1}: ${n}`).join(", ")}. Set competencyNumber to the competency each item measures.`
      : "- Every item measures the learning competency above. Set competencyNumber to 1.";

  return `Create a ${input.testType}.
${context(input)}
Total number of items: ${total}
Sections, one per question type, in this order: ${input.questionTypes.join(", ")}

Rules:
- Split the items across the sections as evenly as possible. The item counts of all sections must add up to exactly ${total}.
${competencyRule}
- Cognitive levels across the whole test: ${easy} items at Remembering or Understanding (difficulty Easy), ${average} items at Applying or Analyzing (difficulty Average), and ${difficult} items at Evaluating or Creating (difficulty Difficult).
- Give each competency a fair mix of levels, starting with Remembering and Understanding.
- Multiple choice: exactly 4 plausible options with one correct answer. Do not use "all of the above" or "none of the above". Vary the position of the correct letter.
- Matching: each item is a description and its answer is the matching term. Every answer in a matching section must be unique.
- Essay: ask for a short response that a ${input.gradeLevel} learner can write in 3 to 5 sentences.
- Tag every item with its Bloom's taxonomy level, difficulty, and competency number.
- Title the test like "${input.testType} in ${input.subject} ${input.gradeLevel.replace(/^Grade\s+/i, "")}".
- Write the section instructions and all items in ${input.language}.`;
}

function lessonPlanPrompt(input) {
  return `Create a lesson plan using DepEd's ILAW framework (Intentions, Learning Experiences, Assessing Learning, Ways Forward).
${context(input)}
Total time: ${input.minutes} minutes. The minutes of all learning experiences must add up to ${input.minutes}.

Rules:
- Intentions: exactly 3 measurable objectives (knowledge, skill, value) that match the competency, a short key idea with one concrete local example, a small table only if it helps (such as a place value chart), and 3 to 6 rules or steps learners must remember.
- Learning Experiences: an active, learner-centered flow, usually Activating Prior Knowledge, Lesson Purpose and Modeling, Guided Practice (Group Work), and Generalization. Use local examples throughout. Write each activity as a short separate entry.
- Assessing Learning: a short formative test of about 5 items aligned with the objectives, with directions, an answer key in the same order, and a mastery rule such as at least 4 out of 5 correct.
- Ways Forward: remediation for learners below mastery and enrichment for those who reached it, each naming who it is for, plus 2 reflection questions for the teacher.
- Real data: use real local figures (population, prices, distances) only when you are sure they are accurate, and name the source in dataSource. Otherwise use sample figures, do not call them real, and leave dataSource empty.
- Write everything in ${input.language}.`;
}

function slidesPrompt(input) {
  return `Create a classroom slide presentation.
${context(input)}
Number of content slides: ${input.slideCount} (do not count the title slide).

Rules:
- Start with a motivation or review slide, teach the concept in small steps, include a quick check-for-understanding slide, and end with a summary slide.
- Keep bullets short enough for ${input.gradeLevel} learners to read from the back of the room.
- Add a localized example wherever it helps.
- Write everything in ${input.language}.`;
}

function unpackingPrompt(input) {
  return `Unpack this learning competency for daily teaching.
${context(input)}
Number of teaching days: ${input.days}

Rules:
- Knowledge, skills, and attitudes: list what learners must know, be able to do, and value to master the competency.
- Daily objectives: write one or two objectives for each of the ${input.days} days. Each starts with an observable, measurable verb and fits one lesson.
- Move from lower to higher thinking skills across the days, and end with an objective that shows full mastery of the competency.
- Tag every objective with its domain (Knowledge, Skills, or Attitudes) and its Bloom's taxonomy level, name the content covered, and suggest a quick way to check it.
- Stay within this competency. Do not add content that belongs to other competencies.
- Write everything in ${input.language}.`;
}

export function buildPrompt(input) {
  if (input.type === "assessment") return assessmentPrompt(input);
  if (input.type === "lesson_plan") return lessonPlanPrompt(input);
  if (input.type === "unpacking") return unpackingPrompt(input);
  return slidesPrompt(input);
}
