// Lesson plans saved before December 2026 used a simpler structure.
// normalizeLessonPlan() fills in the newer fields so old and new plans open and export the same way.

const DEFAULT_INTRO = "At the end of the lesson, the learners will be able to:";

const asList = (value) =>
  Array.isArray(value)
    ? value
    : String(value ?? "")
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);

export function normalizeLessonPlan(content) {
  const lp = structuredClone(content ?? {});

  const it = (lp.intentions ??= {});
  it.objectivesIntro ??= DEFAULT_INTRO;
  it.learningObjectives = asList(it.learningObjectives);
  if (it.keyIdea == null) {
    it.keyIdea = it.keyConcepts ?? "";
    delete it.keyConcepts;
  }
  it.keyIdeaTable ??= { headers: [], rows: [] };
  it.keyIdeaTable.headers ??= [];
  it.keyIdeaTable.rows ??= [];
  it.keyIdeaNote ??= "";
  it.keyPoints = asList(it.keyPoints);
  it.materials = asList(it.materials);
  it.dataSource ??= "";

  lp.learningExperiences = (lp.learningExperiences ?? []).map((step) => ({
    phase: step.phase ?? "",
    minutes: step.minutes ?? 0,
    teacherActivities: asList(step.teacherActivities ?? step.teacherActions),
    learnerActivities: asList(step.learnerActivities ?? step.learnerActions),
  }));

  const al = (lp.assessingLearning ??= {});
  al.method ??= "";
  al.directions ??= "";
  al.items = asList(al.items);
  al.answerKey = asList(al.answerKey);
  al.successCriteria ??= "";

  const wf = (lp.waysForward ??= {});
  wf.remediationFor ??= "";
  wf.remediation ??= "";
  wf.enrichmentFor ??= "";
  wf.enrichment ??= "";
  if (!wf.reflectionQuestions) {
    wf.reflectionQuestions = asList(wf.reflection);
    delete wf.reflection;
  }

  lp.differentiation ??= "";
  return lp;
}

// "read numbers up to 1 000 000;" → "read numbers up to 1 000 000", ready for the a., b., c. list.
const ENDINGS = { English: "and", Filipino: "at", Waray: "ngan" };
export function objectiveLines(objectives, language = "English") {
  const joiner = ENDINGS[language] ?? "and";
  const clean = objectives
    .map((o) => String(o).trim().replace(/(?:[;,]\s*(?:and|at|ngan))?[\s.;,]*$/i, ""))
    .filter(Boolean)
    .map((o) => (/^\p{Lu}\p{Ll}/u.test(o) ? o[0].toLowerCase() + o.slice(1) : o));
  return clean.map((o, i) => {
    if (i === clean.length - 1) return `${o}.`;
    if (i === clean.length - 2) return `${o}; ${joiner}`;
    return `${o};`;
  });
}
