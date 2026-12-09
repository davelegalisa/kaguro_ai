// Item analysis and Mean Percentage Score (MPS) for one class.
// The teacher types, for every item, how many learners got it right.

// DepEd's 7-level mastery scale for MPS (used for NAT and school MPS reports).
// A level applies from its "min" up to the next level's min (e.g. 86–95.99 is CAM).
export const MASTERY_LEVELS = [
  { min: 96, label: "Mastered", code: "M", range: "96–100%" },
  { min: 86, label: "Closely Approximating Mastery", code: "CAM", range: "86–95%" },
  { min: 66, label: "Moving Towards Mastery", code: "MTM", range: "66–85%" },
  { min: 35, label: "Average Mastery", code: "AM", range: "35–65%" },
  { min: 15, label: "Low Mastery", code: "LM", range: "15–34%" },
  { min: 5, label: "Very Low Mastery", code: "VLM", range: "5–14%" },
  { min: 0, label: "Absolutely No Mastery", code: "ANM", range: "0–4%" },
];

// Difficulty index p = learners who got the item right ÷ learners who took the test.
export const DIFFICULTY_LEVELS = [
  { min: 0.81, label: "Very Easy", range: "0.81–1.00" },
  { min: 0.61, label: "Easy", range: "0.61–0.80" },
  { min: 0.41, label: "Moderately Difficult", range: "0.41–0.60" },
  { min: 0.21, label: "Difficult", range: "0.21–0.40" },
  { min: 0, label: "Very Difficult", range: "0.00–0.20" },
];

// Items answered correctly by fewer than this share of the class are "least learned".
export const LEAST_LEARNED_BELOW = 75;

export const MAX_ITEMS = 150;
export const MAX_LEARNERS = 200;

export const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

export const masteryFor = (percent) => MASTERY_LEVELS.find((l) => percent >= l.min) ?? MASTERY_LEVELS.at(-1);
export const difficultyFor = (p) => DIFFICULTY_LEVELS.find((l) => p >= l.min) ?? DIFFICULTY_LEVELS.at(-1);

// "2026–2027" during June to December 2026; "2025–2026" from January to May 2026.
export function currentSchoolYear(date = new Date()) {
  const y = date.getFullYear();
  const start = date.getMonth() >= 5 ? y : y - 1;
  return `${start}–${start + 1}`;
}

const toCount = (value) => {
  if (value === "" || value === null || value === undefined) return null;
  const n = Number(value);
  return Number.isInteger(n) && n >= 0 ? n : NaN;
};

// Returns a list of problems in plain words (empty when the report can be computed).
export function problemsWith(report) {
  const problems = [];
  const boys = toCount(report.boys) ?? 0;
  const girls = toCount(report.girls) ?? 0;
  const total = boys + girls;
  if (!String(report.exam ?? "").trim()) problems.push("Type the exam name.");
  if (Number.isNaN(boys) || Number.isNaN(girls)) problems.push("Number of boys and girls must be whole numbers.");
  else if (total < 1) problems.push("Type how many boys and girls took the test.");
  else if (total > MAX_LEARNERS) problems.push(`KaGuro handles up to ${MAX_LEARNERS} learners per class.`);
  const items = report.items ?? [];
  if (items.length < 1) problems.push("Type the number of items.");
  const missing = [];
  const tooMany = [];
  items.forEach((value, i) => {
    const n = toCount(value);
    if (n === null) missing.push(i + 1);
    else if (Number.isNaN(n) || n > total) tooMany.push(i + 1);
  });
  if (missing.length) problems.push(`Fill in item${missing.length > 1 ? "s" : ""} ${listNumbers(missing)}.`);
  if (tooMany.length && total > 0)
    problems.push(`Item${tooMany.length > 1 ? "s" : ""} ${listNumbers(tooMany)}: the number must be a whole number from 0 to ${total}.`);
  return problems;
}

// Shortens 1,2,3,5,7,8,9 to "1–3, 5, 7–9".
export function listNumbers(numbers) {
  const parts = [];
  for (let i = 0; i < numbers.length; i++) {
    let j = i;
    while (j + 1 < numbers.length && numbers[j + 1] === numbers[j] + 1) j++;
    parts.push(j - i >= 2 ? `${numbers[i]}–${numbers[j]}` : numbers.slice(i, j + 1).join(", "));
    i = j;
  }
  return parts.join(", ");
}

// Computes everything shown on screen and in the Excel file.
// Assumes problemsWith(report) is empty.
export function analyze(report) {
  const boys = toCount(report.boys) ?? 0;
  const girls = toCount(report.girls) ?? 0;
  const learners = boys + girls;
  const counts = report.items.map((v) => toCount(v));
  const n = counts.length;

  const items = counts.map((right, i) => {
    const p = right / learners;
    const percent = round2(p * 100);
    return {
      number: i + 1,
      right,
      wrong: learners - right,
      percent,
      p: round2(p),
      difficulty: difficultyFor(round2(p)).label,
      mastery: masteryFor(percent),
      leastLearned: percent < LEAST_LEARNED_BELOW,
    };
  });

  // Rank 1 = least learned (lowest percentage). Ties share a rank, like Excel's RANK().
  for (const item of items) item.rank = 1 + items.filter((o) => o.percent < item.percent).length;

  const totalRight = counts.reduce((a, b) => a + b, 0);
  const mean = round2(totalRight / learners);
  const mps = round2((totalRight / (learners * n)) * 100);

  const byDifficulty = DIFFICULTY_LEVELS.map((level) => ({
    ...level,
    items: items.filter((it) => it.difficulty === level.label).map((it) => it.number),
  }));
  const byMastery = MASTERY_LEVELS.map((level) => ({
    ...level,
    items: items.filter((it) => it.mastery.code === level.code).map((it) => it.number),
  }));
  const leastLearned = [...items].filter((it) => it.leastLearned).sort((a, b) => a.percent - b.percent || a.number - b.number);

  return { boys, girls, learners, itemCount: n, items, totalRight, mean, mps, mastery: masteryFor(mps), byDifficulty, byMastery, leastLearned };
}

// A blank report, with school details filled in from the teacher's profile.
export function newReport(profile = {}) {
  return {
    exam: "",
    subject: "",
    grade_level: "Grade 4",
    section: "",
    term: "First Term",
    school_year: currentSchoolYear(),
    boys: "",
    girls: "",
    items: Array(20).fill(""),
    region: profile?.region ?? "",
    division: profile?.division ?? "",
    district: "",
    school: profile?.school_name ?? "",
    prepared_by: profile?.full_name ?? "",
    position: "",
    noted_by: profile?.school_head ?? "",
  };
}

export const reportTitle = (r) =>
  [String(r.exam ?? "").trim() || "Item Analysis", [r.grade_level, r.section].filter(Boolean).join(" – ")].filter(Boolean).join(" · ");
