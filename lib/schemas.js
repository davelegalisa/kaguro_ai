// JSON schemas that force Gemini to answer in a fixed structure.
// The app reads these fields to build the editor, the Word files, and the slides.
import { BLOOM_LEVELS, DIFFICULTIES, KSA_DOMAINS, QUESTION_TYPES } from "./options";

const text = (description) => ({ type: "string", description });
const list = (description) => ({
  type: "array",
  items: { type: "string" },
  description: `${description}. Do not start items with numbers or bullet symbols; the app adds them.`,
});

export const assessmentSchema = {
  type: "object",
  properties: {
    title: text("Short test title, e.g. 'Periodical Examination in Mathematics 4'"),
    sections: {
      type: "array",
      description: "One section per requested question type, in the requested order",
      items: {
        type: "object",
        properties: {
          type: { type: "string", enum: QUESTION_TYPES.map((q) => q.id) },
          instructions: text("Directions for learners, written in the output language"),
          questions: {
            type: "array",
            items: {
              type: "object",
              properties: {
                question: text("The item stem or description"),
                choices: list(
                  "multiple_choice: exactly 4 options without letter prefixes. Empty array for every other type."
                ),
                answer: text(
                  "multiple_choice: the letter A, B, C, or D. true_or_false: the words for True or False in the output language. identification and matching: the exact correct term. essay: the key points of a complete answer."
                ),
                explanation: text("One sentence explaining why the answer is correct"),
                bloomLevel: { type: "string", enum: BLOOM_LEVELS },
                difficulty: { type: "string", enum: DIFFICULTIES },
                competencyNumber: {
                  type: "integer",
                  minimum: 1,
                  description: "The number of the learning competency this item measures (1 if there is only one)",
                },
              },
              required: ["question", "choices", "answer", "explanation", "bloomLevel", "difficulty", "competencyNumber"],
            },
          },
        },
        required: ["type", "instructions", "questions"],
      },
    },
  },
  required: ["title", "sections"],
};

export const lessonPlanSchema = {
  type: "object",
  properties: {
    lessonTitle: text("Short, learner-friendly lesson title"),
    contentStandard: text("The content standard this lesson supports"),
    performanceStandard: text("The performance standard this lesson supports"),
    learningCompetency: text("The learning competency, copied from the teacher's input"),
    intentions: {
      type: "object",
      properties: {
        learningObjectives: list("3 to 4 specific, measurable objectives covering knowledge, skills, and values"),
        keyConcepts: text("The key ideas learners must understand, in 2 to 4 sentences"),
        materials: list("Learning resources and materials, preferring low-cost and locally available ones"),
      },
      required: ["learningObjectives", "keyConcepts", "materials"],
    },
    learningExperiences: {
      type: "array",
      description: "The lesson flow, in order, from activating prior knowledge to generalization",
      items: {
        type: "object",
        properties: {
          phase: text("Name of the phase, e.g. 'Activating Prior Knowledge'"),
          minutes: { type: "integer", description: "Time for this phase in minutes" },
          teacherActions: text("What the teacher does and says"),
          learnerActions: text("What learners do"),
        },
        required: ["phase", "minutes", "teacherActions", "learnerActions"],
      },
    },
    assessingLearning: {
      type: "object",
      properties: {
        method: text("How learning will be checked, e.g. a 5-item quiz or a performance task"),
        items: list("The assessment items or task instructions, one item per entry"),
        successCriteria: text("What a successful response looks like"),
      },
      required: ["method", "items", "successCriteria"],
    },
    waysForward: {
      type: "object",
      properties: {
        remediation: text("Support for learners who have not yet mastered the competency"),
        enrichment: text("Extension for learners who have mastered it"),
        reflection: text("Prompt for the teacher's reflection after the lesson"),
      },
      required: ["remediation", "enrichment", "reflection"],
    },
    differentiation: text(
      "Strategies for learners with diverse needs, including learners with disabilities and multigrade classes"
    ),
    localizedExamples: list("3 examples drawn from the learners' local context"),
  },
  required: [
    "lessonTitle",
    "contentStandard",
    "performanceStandard",
    "learningCompetency",
    "intentions",
    "learningExperiences",
    "assessingLearning",
    "waysForward",
    "differentiation",
    "localizedExamples",
  ],
};

export const slidesSchema = {
  type: "object",
  properties: {
    title: text("Presentation title"),
    subtitle: text("One-line subtitle"),
    slides: {
      type: "array",
      items: {
        type: "object",
        properties: {
          heading: text("Slide heading, at most 8 words"),
          bullets: list("2 to 5 short bullet points, at most 15 words each"),
          example: text("A localized example for this slide, or an empty string"),
          speakerNotes: text("What the teacher can say while showing this slide"),
        },
        required: ["heading", "bullets", "example", "speakerNotes"],
      },
    },
  },
  required: ["title", "subtitle", "slides"],
};

export const unpackingSchema = {
  type: "object",
  properties: {
    title: text("Short title, e.g. 'Effects of Heat on Materials'"),
    learningCompetency: text("The learning competency, copied from the teacher's input"),
    knowledge: list("What learners must know: 2 to 5 items"),
    skills: list("What learners must be able to do: 2 to 5 items"),
    attitudes: list("Values and attitudes learners should show: 1 to 3 items"),
    dailyObjectives: {
      type: "array",
      description: "Learning objectives in teaching order, one or two per day",
      items: {
        type: "object",
        properties: {
          day: { type: "integer", description: "Teaching day, starting at 1" },
          objective: text("A measurable objective that starts with an observable verb"),
          domain: { type: "string", enum: KSA_DOMAINS },
          bloomLevel: { type: "string", enum: BLOOM_LEVELS },
          content: text("The content or topic covered that day"),
          assessment: text("A quick way to check if learners met the objective"),
        },
        required: ["day", "objective", "domain", "bloomLevel", "content", "assessment"],
      },
    },
  },
  required: ["title", "learningCompetency", "knowledge", "skills", "attitudes", "dailyObjectives"],
};

export function schemaFor(type) {
  if (type === "assessment") return assessmentSchema;
  if (type === "lesson_plan") return lessonPlanSchema;
  if (type === "slides") return slidesSchema;
  if (type === "unpacking") return unpackingSchema;
  throw new Error(`Unknown resource type: ${type}`);
}
