// Choices shown in the generator form. Edit these lists to fit your school.

export const RESOURCE_TYPES = [
  {
    id: "assessment",
    label: "Quiz / Assessment",
    description: "Test items with a separate answer key and TOS",
  },
  {
    id: "lesson_plan",
    label: "Lesson Plan (ILAW)",
    description: "Intentions, Learning Experiences, Assessing Learning, Ways Forward",
  },
  {
    id: "slides",
    label: "PowerPoint Slides",
    description: "A presentation built from a learning competency",
  },
  {
    id: "unpacking",
    label: "Unpacked Competency",
    description: "Knowledge, skills, and attitudes, plus daily learning objectives",
  },
];

export const GRADE_LEVELS = [
  "Kindergarten",
  "Grade 1", "Grade 2", "Grade 3", "Grade 4", "Grade 5", "Grade 6",
  "Grade 7", "Grade 8", "Grade 9", "Grade 10", "Grade 11", "Grade 12",
];

export const SUBJECTS = [
  "English",
  "Filipino",
  "Mathematics",
  "Science",
  "Araling Panlipunan",
  "GMRC / Values Education",
  "MAPEH",
  "EPP / TLE",
  "Makabansa",
  "Language",
  "Reading and Literacy",
];

export const TERMS = ["First Term", "Second Term", "Third Term"];

export const LANGUAGES = [
  { id: "English", label: "English" },
  { id: "Filipino", label: "Filipino" },
  { id: "Waray", label: "Waray (Winaray)" },
];

export const QUESTION_TYPES = [
  { id: "multiple_choice", label: "Multiple Choice" },
  { id: "true_or_false", label: "True or False" },
  { id: "identification", label: "Identification" },
  { id: "matching", label: "Matching Type" },
  { id: "essay", label: "Essay" },
];

export const DIFFICULTY_MIX = [
  { id: "60-30-10", label: "60% easy · 30% average · 10% difficult" },
  { id: "50-30-20", label: "50% easy · 30% average · 20% difficult" },
  { id: "30-40-30", label: "30% easy · 40% average · 30% difficult" },
];

export const BLOOM_LEVELS = [
  "Remembering",
  "Understanding",
  "Applying",
  "Analyzing",
  "Evaluating",
  "Creating",
];

export const DIFFICULTIES = ["Easy", "Average", "Difficult"];

export const KSA_DOMAINS = ["Knowledge", "Skills", "Attitudes"];

export function typeLabel(id) {
  return RESOURCE_TYPES.find((t) => t.id === id)?.label ?? id;
}

export function questionTypeLabel(id) {
  return QUESTION_TYPES.find((t) => t.id === id)?.label ?? id;
}
