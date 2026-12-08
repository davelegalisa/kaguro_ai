// JSON schemas that force the AI (Gemini or Groq) to answer in a fixed structure.
// The app reads these fields to build the editor, the Word files, and the slides.
import { BLOOM_LEVELS, DIFFICULTIES, KSA_DOMAINS, QUESTION_TYPES } from "./options";

const text = (description) => ({ type: "string", description });
const list = (description) => ({
  type: "array",
  items: { type: "string" },
  description: `${description.replace(/\.$/, "")}. Do not start items with numbers or bullet symbols; the app adds them.`,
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

const BOLD_TIP = "Wrap key terms and important numbers in **double asterisks** to make them bold; use this sparingly.";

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
        objectivesIntro: text("Lead-in sentence for the objectives, e.g. 'At the end of the lesson, the learners will be able to:'"),
        learningObjectives: list(
          "Exactly 3 objectives: knowledge, skill, and value. Each continues the lead-in sentence, starts with an observable verb in lowercase (e.g. 'read numbers up to 1 000 000 correctly by periods'), and has no ending punctuation"
        ),
        keyIdea: text(`The key idea of the lesson in 2 to 3 sentences, with one concrete example. ${BOLD_TIP}`),
        keyIdeaTable: {
          type: "object",
          description:
            "Optional small table that shows the key idea, e.g. a place value chart. Leave headers and rows empty when a table does not help.",
          properties: {
            headers: { type: "array", items: { type: "string" } },
            rows: { type: "array", items: { type: "array", items: { type: "string" } } },
          },
          required: ["headers", "rows"],
        },
        keyIdeaNote: text(`Optional one line shown under the table, e.g. 'Read as: **one hundred eighty-seven thousand, eight hundred forty-eight**'. Empty if there is no table.`),
        keyPoints: list(`3 to 6 short rules, steps, or facts learners must remember. ${BOLD_TIP}`),
        materials: list("Learning resources and materials, preferring low-cost and locally available ones"),
        dataSource: text(
          "Source of any real figures used, e.g. 'Philippine Statistics Authority (PSA), 2020 Census of Population and Housing'. Empty if the lesson uses no real data"
        ),
      },
      required: ["objectivesIntro", "learningObjectives", "keyIdea", "keyIdeaTable", "keyIdeaNote", "keyPoints", "materials", "dataSource"],
    },
    learningExperiences: {
      type: "array",
      description: "The lesson flow, in order, from activating prior knowledge to generalization",
      items: {
        type: "object",
        properties: {
          phase: text("Name of the phase, e.g. 'Activating Prior Knowledge'"),
          minutes: { type: "integer", description: "Time for this phase in minutes" },
          teacherActivities: list(`2 to 5 things the teacher does or says, one per entry. ${BOLD_TIP}`),
          learnerActivities: list("2 to 4 things learners do, one per entry"),
        },
        required: ["phase", "minutes", "teacherActivities", "learnerActivities"],
      },
    },
    assessingLearning: {
      type: "object",
      properties: {
        method: text("How learning is checked, with the time, e.g. '5-item written formative test, done individually (10 minutes)'"),
        directions: text("Directions for learners, e.g. 'Answer each item on your paper.'"),
        items: list("The assessment items, one item per entry"),
        answerKey: list("The correct answer to each item, in the same order as the items"),
        successCriteria: text(`What mastery looks like, e.g. 'A learner reaches mastery with at least **4 out of 5** correct (80%).' plus what to check in each answer`),
      },
      required: ["method", "directions", "items", "answerKey", "successCriteria"],
    },
    waysForward: {
      type: "object",
      properties: {
        remediationFor: text("Which learners get remediation, e.g. 'fewer than 4 correct'"),
        remediation: text("Support for learners who have not yet mastered the competency"),
        enrichmentFor: text("Which learners get enrichment, e.g. '4 or 5 correct'"),
        enrichment: text("Extension for learners who have mastered it"),
        reflectionQuestions: list("2 questions the teacher answers after the lesson"),
      },
      required: ["remediationFor", "remediation", "enrichmentFor", "enrichment", "reflectionQuestions"],
    },
    differentiation: text(
      "Strategies for learners with diverse needs, including learners with disabilities and multigrade classes, in 2 to 3 sentences"
    ),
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
