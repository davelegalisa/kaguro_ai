// My Classes: learners, class records, attendance (SF2) and report cards (SF9).
// Everything here is plain math on the class data, shared by the pages and the Excel files,
// so the screen and every form always agree.
//
// Grading follows DepEd Order No. 015, s. 2026 (SY 2026–2027):
//  • Components: Written/Oral Works (WW), Product/Performance Tasks (PT), Examinations (EX).
//  • EX = Summative Test 1 (30%) + Summative Test 2 (30%) + Term Examination (40%).
//  • Percentage Score = raw ÷ highest possible × 100; Weighted Score = PS × weight; Initial Grade = sum.
//  • SY 2026–2027 uses the adjusted transmutation table (Initial Grade 70.00 → 75).
//    From SY 2027–2028, zero-based grading: the term grade is the rounded Initial Grade (lowest 60).
//  • Final Grade = average of the three term grades; General Average = average of the final grades,
//    both rounded to whole numbers. MAPEH's grade is the average of its components.

import { GRADE_LEVELS, TERMS } from "./options";

export { GRADE_LEVELS, TERMS };
export const TERM_NUMBERS = [1, 2, 3];
export const MAX_WW = 10;
export const MAX_PT = 10;
export const MAX_LEARNERS = 80;

export const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
const roundWhole = (n) => Math.round(n + Number.EPSILON);

// ---------- Grade levels ----------

// Kindergarten and Grade 1 use descriptive grading this school year, so no numeric class record.
export const usesNumericGrades = (grade) => !["Kindergarten", "Grade 1"].includes(grade);
const gradeNumber = (grade) => Number(String(grade).replace(/\D/g, "")) || 0;
export const isSeniorHigh = (grade) => gradeNumber(grade) >= 11;
// The SF9 layout KaGuro makes is the Grades 2–10 report card.
export const hasReportCard = (grade) => usesNumericGrades(grade) && !isSeniorHigh(grade);

// ---------- Weights ----------

export const WEIGHT_PRESETS = [
  { id: "core", label: "20 / 50 / 30 (most learning areas)", ww: 20, pt: 50, ex: 30, exMode: "st+te" },
  { id: "practical", label: "20 / 60 / 20 (MAPEH, EPP/TLE; SHS arts, sports, health)", ww: 20, pt: 60, ex: 20, exMode: "st+te" },
  { id: "techpro", label: "15 / 65 / 20 (SHS TechPro electives)", ww: 15, pt: 65, ex: 20, exMode: "st+te" },
  { id: "field", label: "15 / 70 / 15, term exam only (SHS Field Exposure, Arts Apprenticeship, Creative Production)", ww: 15, pt: 70, ex: 15, exMode: "te" },
  { id: "research", label: "40 / 60, no exams (SHS Research, Design and Innovation)", ww: 40, pt: 60, ex: 0, exMode: "none" },
  { id: "immersion", label: "20 / 80, no exams (SHS Work Immersion)", ww: 20, pt: 80, ex: 0, exMode: "none" },
];
const preset = (id) => WEIGHT_PRESETS.find((p) => p.id === id);
const subj = (name, presetId, group) => {
  const { ww, pt, ex, exMode } = preset(presetId);
  return { name, weights: { ww, pt, ex }, exMode, ...(group ? { group } : {}) };
};

// Learning areas in report-card order for each grade.
export function defaultSubjects(grade) {
  const n = gradeNumber(grade);
  if (!usesNumericGrades(grade)) return [];
  if (n === 2 || n === 3)
    return [
      subj("Filipino", "core"),
      subj("English", "core"),
      subj("Mathematics", "core"),
      ...(n === 3 ? [subj("Science", "core")] : []),
      subj("GMRC", "core"),
      subj("Makabansa", "core"),
    ];
  if (n >= 4 && n <= 10)
    return [
      subj("Filipino", "core"),
      subj("English", "core"),
      subj("Mathematics", "core"),
      subj("Science", "core"),
      subj("Araling Panlipunan", "core"),
      subj(n <= 6 ? "GMRC" : "Values Education", "core"),
      subj(n <= 6 ? "EPP" : "TLE", "practical"),
      subj("Music and Arts", "practical", "MAPEH"),
      subj("PE and Health", "practical", "MAPEH"),
    ];
  if (n === 11)
    return [
      subj("Effective Communication / Mabisang Komunikasyon", "core"),
      subj("General Mathematics", "core"),
      subj("General Science", "core"),
      subj("Life and Career Skills", "core"),
      subj("Pag-aaral ng Kasaysayan at Lipunang Pilipino", "core"),
    ];
  return [subj("Subject 1", "core")];
}

export const weightTotal = (s) => (Number(s.weights?.ww) || 0) + (Number(s.weights?.pt) || 0) + (Number(s.weights?.ex) || 0);

// ---------- Transmutation ----------

// DO 015, s. 2026 adjusted table for SY 2026–2027: [lowest Initial Grade, Term Grade].
export const ADJUSTED_TRANSMUTATION = [
  [99.5, 100], [98.32, 99], [97.14, 98], [95.96, 97], [94.78, 96], [93.6, 95], [92.42, 94], [91.24, 93],
  [90.06, 92], [88.88, 91], [87.7, 90], [86.52, 89], [85.34, 88], [84.16, 87], [82.98, 86], [81.8, 85],
  [80.62, 84], [79.44, 83], [78.26, 82], [77.08, 81], [75.9, 80], [74.72, 79], [73.54, 78], [72.36, 77],
  [71.18, 76], [70, 75], [65.34, 74], [60.67, 73], [56.01, 72], [51.34, 71], [46.67, 70], [42.01, 69],
  [37.34, 68], [32.68, 67], [28.01, 66], [23.35, 65], [18.68, 64], [14.01, 63], [9.35, 62], [4.68, 61], [0, 60],
];

// "adjusted" for SY 2026–2027, "zero" (no transmutation) from SY 2027–2028.
export function gradingFor(cls) {
  if (cls?.data?.grading === "adjusted" || cls?.data?.grading === "zero") return cls.data.grading;
  const start = Number(String(cls?.school_year ?? "").slice(0, 4));
  return start >= 2027 ? "zero" : "adjusted";
}

export function termGradeFrom(initialGrade, grading = "adjusted") {
  if (initialGrade === null || initialGrade === undefined) return null;
  const ig = round2(initialGrade);
  if (grading === "zero") return Math.max(60, roundWhole(ig));
  return ADJUSTED_TRANSMUTATION.find(([min]) => ig >= min)?.[1] ?? 60;
}

export const DESCRIPTORS = [
  { min: 90, label: "Advancing", range: "90–100" },
  { min: 80, label: "Benchmarking", range: "80–89" },
  { min: 75, label: "Connecting", range: "75–79" },
  { min: 65, label: "Developing", range: "65–74" },
  { min: 0, label: "Emerging", range: "Below 65" },
];
export const descriptorFor = (grade) => (grade === null || grade === undefined ? null : DESCRIPTORS.find((d) => grade >= d.min));
export const PASSING = 75;

// ---------- Learners ----------

export const LEARNER_STATUSES = [
  { id: "enrolled", label: "Enrolled" },
  { id: "late_enrollee", label: "Late enrollee", needsDate: true },
  { id: "transferred_in", label: "Transferred in", needsDate: true },
  { id: "transferred_out", label: "Transferred out", needsDate: true },
  { id: "dropped", label: "Dropped out", needsDate: true },
];

export const newId = () =>
  typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `id-${Date.now()}-${Math.random().toString(36).slice(2)}`;

const clean = (s) => String(s ?? "").replace(/\s+/g, " ").trim();

// "DELA CRUZ, Juan Jr. Santos" style, as on DepEd forms: Last, First Ext Middle.
export function learnerName(l, { middleInitial = false } = {}) {
  const middle = clean(l.middle);
  const mid = middleInitial && middle ? `${middle[0]}.` : middle;
  const first = [clean(l.first), clean(l.ext)].filter(Boolean).join(" ");
  return [clean(l.last), [first, mid].filter(Boolean).join(" ")].filter(Boolean).join(", ");
}

// Boys first, then girls; each alphabetical by last name, then first name (SF1/SF2 order).
export function sortLearners(learners = []) {
  const key = (l) => `${clean(l.last)} ${clean(l.first)} ${clean(l.middle)}`.toLocaleLowerCase("en");
  return [...learners].sort((a, b) => (a.sex === b.sex ? key(a).localeCompare(key(b), "en") : a.sex === "M" ? -1 : 1));
}

// Reads pasted names, one learner per line.
// Accepts "Last, First, Middle", "Last, First Middle", or Excel columns (Last ⇥ First ⇥ Middle ⇥ Sex ⇥ LRN).
export function parseLearnerLines(text, defaultSex = "M") {
  const sexOf = (s) => (/^(f|female|babae|b)$/i.test(clean(s)) ? "F" : /^(m|male|lalaki|l)$/i.test(clean(s)) ? "M" : null);
  const out = [];
  for (const raw of String(text ?? "").split(/\r?\n/)) {
    if (!raw.trim()) continue;
    let last = "", first = "", middle = "", sex = null, lrn = "";
    if (raw.includes("\t")) {
      const cols = raw.split("\t").map(clean);
      [last, first, middle] = cols;
      for (const c of cols.slice(3)) {
        if (!sex && sexOf(c)) sex = sexOf(c);
        else if (!lrn && /^\d{12}$/.test(c)) lrn = c;
      }
    } else {
      const line = clean(raw.replace(/^\d+[.)]\s*/, "")); // drops "1." numbering
      const lrnMatch = line.match(/\b\d{12}\b/);
      if (lrnMatch) lrn = lrnMatch[0];
      // Sex only when set apart: "…, M" or "… (F)" (so a middle initial like "Ana M" isn't read as Male).
      const SEX_AT_END = /(?:,\s*|\s*\()(M|F|Male|Female)\)?$/i;
      const withoutLrn = line.replace(/\s*,?\s*\b\d{12}\b/, "").trim();
      const sexMatch = withoutLrn.match(SEX_AT_END);
      if (sexMatch) sex = sexOf(sexMatch[1]);
      const body = withoutLrn.replace(SEX_AT_END, "").replace(/[\s,]+$/, "");
      const parts = body.split(",").map(clean);
      if (parts.length >= 3) [last, first, middle] = parts;
      else if (parts.length === 2) {
        last = parts[0];
        const words = parts[1].split(" ").filter(Boolean);
        // With three or more words, the last one is taken as the middle name: "Maria Clara Santos".
        if (words.length >= 3) {
          middle = words.pop();
          first = words.join(" ");
        } else first = words.join(" ");
      } else {
        const words = body.split(" ").filter(Boolean);
        last = words.pop() ?? "";
        first = words.join(" ");
      }
    }
    if (!clean(last) && !clean(first)) continue;
    out.push({ id: newId(), last: clean(last), first: clean(first), middle: clean(middle), ext: "", sex: sex ?? defaultSex, lrn, age: "", status: "enrolled", statusDate: "" });
  }
  return out;
}

export const validLrn = (lrn) => !lrn || /^\d{12}$/.test(String(lrn));

// ---------- Class records ----------

export function emptyRecord() {
  return { ww: [{ hps: "" }, { hps: "" }, { hps: "" }], pt: [{ hps: "" }, { hps: "" }], st1: "", st2: "", te: "", scores: {} };
}
export const recordFor = (data, subjectId, term) => data?.records?.[subjectId]?.[term] ?? null;

const num = (v) => (v === "" || v === null || v === undefined || Number.isNaN(Number(v)) ? null : Number(v));

function componentScore(items, scores) {
  let hps = 0, total = 0;
  items.forEach((item, i) => {
    const h = num(item.hps);
    if (!h || h <= 0) return;
    hps += h;
    total += num(scores?.[i]) ?? 0;
  });
  if (!hps) return null;
  return { total, hps, ps: round2((total / hps) * 100) };
}

const examPart = (score, hps) => {
  const h = num(hps);
  if (!h || h <= 0) return null;
  return round2(((num(score) ?? 0) / h) * 100);
};

// Everything for one learner in one subject and term. Blank scores count as 0, as in DepEd's class record.
export function computeTerm(record, subject, learnerId, grading = "adjusted") {
  if (!record) return null;
  const s = record.scores?.[learnerId] ?? {};
  const w = { ww: Number(subject.weights?.ww) || 0, pt: Number(subject.weights?.pt) || 0, ex: Number(subject.weights?.ex) || 0 };
  const ww = componentScore(record.ww ?? [], s.ww);
  const pt = componentScore(record.pt ?? [], s.pt);

  let ex = null;
  const mode = subject.exMode ?? "st+te";
  if (mode === "st+te") {
    const p1 = examPart(s.st1, record.st1), p2 = examPart(s.st2, record.st2), p3 = examPart(s.te, record.te);
    if (p1 !== null && p2 !== null && p3 !== null) ex = { st1: p1, st2: p2, te: p3, ps: round2(p1 * 0.3 + p2 * 0.3 + p3 * 0.4) };
  } else if (mode === "te") {
    const p3 = examPart(s.te, record.te);
    if (p3 !== null) ex = { te: p3, ps: p3 };
  }

  const ws = {
    ww: ww ? round2((ww.ps * w.ww) / 100) : null,
    pt: pt ? round2((pt.ps * w.pt) / 100) : null,
    ex: ex ? round2((ex.ps * w.ex) / 100) : null,
  };
  const missing = [];
  if (w.ww > 0 && !ww) missing.push("Written Works");
  if (w.pt > 0 && !pt) missing.push("Performance Tasks");
  if (w.ex > 0 && !ex) missing.push(mode === "te" ? "Term Exam" : "Examinations");
  const initial = missing.length ? null : round2((ws.ww ?? 0) + (ws.pt ?? 0) + (ws.ex ?? 0));
  const grade = termGradeFrom(initial, grading);
  return { ww, pt, ex, ws, initial, grade, descriptor: descriptorFor(grade), missing };
}

// Scores above the highest possible score, as a list of { learnerId, where } (to show in red).
export function scoreProblems(record, learners) {
  const out = [];
  if (!record) return out;
  for (const l of learners) {
    const s = record.scores?.[l.id];
    if (!s) continue;
    (record.ww ?? []).forEach((it, i) => num(s.ww?.[i]) > num(it.hps) && out.push({ learnerId: l.id, where: `WW${i + 1}` }));
    (record.pt ?? []).forEach((it, i) => num(s.pt?.[i]) > num(it.hps) && out.push({ learnerId: l.id, where: `PT${i + 1}` }));
    for (const k of ["st1", "st2", "te"]) if (num(s[k]) > num(record[k])) out.push({ learnerId: l.id, where: k.toUpperCase() });
  }
  return out;
}

// Term grades for every subject and term, plus final grades and the general average.
export function gradeSummary(cls) {
  const data = cls.data ?? {};
  const grading = gradingFor(cls);
  const subjects = data.subjects ?? [];
  const learners = sortLearners(data.learners ?? []);
  const rows = learners.map((l) => {
    const bySubject = {};
    for (const s of subjects) {
      const terms = TERM_NUMBERS.map((t) => computeTerm(recordFor(data, s.id, t), s, l.id, grading)?.grade ?? null);
      const done = terms.filter((g) => g !== null);
      const final = done.length === 3 ? roundWhole(done.reduce((a, b) => a + b, 0) / 3) : null;
      bySubject[s.id] = { terms, final };
    }
    // Report-card learning areas: subjects with a group (MAPEH) are averaged into one area.
    const areas = [];
    const groups = new Map();
    for (const s of subjects) {
      if (!s.group) {
        areas.push({ name: s.name, ...bySubject[s.id], components: [] });
        continue;
      }
      if (!groups.has(s.group)) {
        const area = { name: s.group, components: [] };
        groups.set(s.group, area);
        areas.push(area);
      }
      groups.get(s.group).components.push({ name: s.name, ...bySubject[s.id] });
    }
    for (const area of groups.values()) {
      const avg = (vals) => (vals.length && vals.every((v) => v !== null) ? roundWhole(vals.reduce((a, b) => a + b, 0) / vals.length) : null);
      area.terms = TERM_NUMBERS.map((_, i) => avg(area.components.map((c) => c.terms[i])));
      area.final = avg(area.components.map((c) => c.final));
    }
    for (const a of areas) a.remarks = a.final === null ? "" : a.final >= PASSING ? "Passed" : "Failed";
    const finals = areas.map((a) => a.final);
    const generalAverage = finals.length && finals.every((f) => f !== null) ? roundWhole(finals.reduce((a, b) => a + b, 0) / finals.length) : null;
    return { learner: l, bySubject, areas, generalAverage };
  });
  return { grading, subjects, rows };
}

// ---------- Attendance (SF2) ----------

// SY 2026–2027 runs June 8, 2026 to April 8, 2027 (DO 009, s. 2026). Other years: teachers set the dates.
export function defaultCalendar(schoolYear) {
  const start = Number(String(schoolYear).slice(0, 4)) || new Date().getFullYear();
  if (start === 2026) return { start: "2026-06-08", end: "2027-04-08" };
  return { start: `${start}-06-01`, end: `${start + 1}-04-30` };
}
export const calendarOf = (cls) => ({ ...defaultCalendar(cls.school_year), ...(cls.data?.calendar ?? {}) });

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const DAY_LETTERS = ["Su", "M", "T", "W", "TH", "F", "Sa"];
const iso = (y, m, d) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

// Months from the first to the last class day: [{ key: "2026-06", year, month (1-12), label: "June 2026" }].
export function schoolMonths(cls) {
  const { start, end } = calendarOf(cls);
  const [sy, sm] = start.split("-").map(Number);
  const [ey, em] = end.split("-").map(Number);
  const out = [];
  let y = sy;
  let m = sm;
  while ((y < ey || (y === ey && m <= em)) && out.length < 15) {
    out.push({ key: `${y}-${String(m).padStart(2, "0")}`, year: y, month: m, label: `${MONTH_NAMES[m - 1]} ${y}`, name: MONTH_NAMES[m - 1] });
    m++;
    if (m === 13) {
      m = 1;
      y++;
    }
  }
  return out;
}

// Weekdays of the month inside the school year: [{ day, date, letter, noClass }].
export function monthWeekdays(cls, key) {
  const [y, m] = key.split("-").map(Number);
  const { start, end } = calendarOf(cls);
  const noClass = new Set(cls.data?.attendance?.[key]?.noClass ?? []);
  const days = [];
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  for (let d = 1; d <= last; d++) {
    const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    const date = iso(y, m, d);
    if (dow === 0 || dow === 6 || date < start || date > end) continue;
    days.push({ day: d, date, letter: DAY_LETTERS[dow], noClass: noClass.has(d) });
  }
  return days;
}

// Is the learner part of the class on this date (not yet transferred in, or already left)?
export function inClassOn(l, date) {
  const d = l.statusDate || "";
  if ((l.status === "transferred_in" || l.status === "late_enrollee") && d && date < d) return false;
  if ((l.status === "transferred_out" || l.status === "dropped") && d && date >= d) return false;
  return true;
}

export function firstFridayOfJune(cls) {
  const year = Number(calendarOf(cls).start.slice(0, 4));
  for (let d = 1; d <= 7; d++) if (new Date(Date.UTC(year, 5, d)).getUTCDay() === 5) return iso(year, 6, d);
  return iso(year, 6, 1);
}

export const todayIso = () => {
  const d = new Date();
  return iso(d.getFullYear(), d.getMonth() + 1, d.getDate());
};

// The month's attendance: per learner and per day, plus the SF2 summary.
// Only class days up to "until" (today) are counted, so days that haven't happened aren't marked present.
export function monthAttendance(cls, key, until = todayIso()) {
  const days = monthWeekdays(cls, key);
  const classDays = days.filter((d) => !d.noClass && d.date <= until);
  const marks = cls.data?.attendance?.[key]?.marks ?? {};
  const learners = sortLearners(cls.data?.learners ?? []);
  const perLearner = learners.map((l) => {
    let absent = 0, tardy = 0, run = 0, longestRun = 0, schoolDays = 0;
    for (const d of classDays) {
      if (!inClassOn(l, d.date)) continue;
      schoolDays++;
      const mark = marks[l.id]?.[d.day];
      if (mark === "A") {
        absent++;
        run++;
        longestRun = Math.max(longestRun, run);
      } else {
        run = 0;
        if (mark === "T") tardy++;
      }
    }
    return { learner: l, absent, tardy, schoolDays, present: schoolDays - absent, fiveInARow: longestRun >= 5 };
  });
  const perDay = classDays.map((d) => {
    const count = { M: 0, F: 0 };
    for (const l of learners) if (inClassOn(l, d.date) && marks[l.id]?.[d.day] !== "A") count[l.sex === "F" ? "F" : "M"]++;
    return { ...d, present: count };
  });

  const bySex = (fn) => ({ M: learners.filter((l) => l.sex !== "F" && fn(l)).length, F: learners.filter((l) => l.sex === "F" && fn(l)).length });
  const withTotal = (o) => ({ ...o, T: o.M + o.F });
  const cutoff = firstFridayOfJune(cls);
  const [y, m] = key.split("-").map(Number);
  const monthStart = iso(y, m, 1);
  const monthEnd = iso(y, m, new Date(Date.UTC(y, m, 0)).getUTCDate());
  const inMonth = (l, status) => l.status === status && l.statusDate >= monthStart && l.statusDate <= monthEnd;

  const enrolledAtCutoff = withTotal(bySex((l) => !(["late_enrollee", "transferred_in"].includes(l.status) && l.statusDate > cutoff) && inClassOn(l, cutoff)));
  const registered = withTotal(bySex((l) => inClassOn(l, monthEnd)));
  const totalDaily = { M: perDay.reduce((a, d) => a + d.present.M, 0), F: perDay.reduce((a, d) => a + d.present.F, 0) };
  const n = classDays.length;
  const ada = withTotal({ M: n ? round2(totalDaily.M / n) : 0, F: n ? round2(totalDaily.F / n) : 0 });
  ada.T = n ? round2((totalDaily.M + totalDaily.F) / n) : 0;
  const pct = (a, b) => (b ? round2((a / b) * 100) : 0);
  const summary = {
    classDays: n,
    enrolledAtCutoff,
    lateEnrollment: withTotal(bySex((l) => inMonth(l, "late_enrollee"))),
    registered,
    percentEnrollment: { M: pct(registered.M, enrolledAtCutoff.M), F: pct(registered.F, enrolledAtCutoff.F), T: pct(registered.T, enrolledAtCutoff.T) },
    averageDaily: ada,
    percentAttendance: { M: pct(ada.M, registered.M), F: pct(ada.F, registered.F), T: pct(ada.T, registered.T) },
    fiveInARow: withTotal({
      M: perLearner.filter((p) => p.fiveInARow && p.learner.sex !== "F").length,
      F: perLearner.filter((p) => p.fiveInARow && p.learner.sex === "F").length,
    }),
    dropped: withTotal(bySex((l) => inMonth(l, "dropped"))),
    transferredOut: withTotal(bySex((l) => inMonth(l, "transferred_out"))),
    transferredIn: withTotal(bySex((l) => inMonth(l, "transferred_in"))),
  };
  return { days, classDays, perLearner, perDay, summary };
}

// For report cards: each learner's school days, days present and days absent per month, with totals.
export function attendanceByLearner(cls, until = todayIso()) {
  const months = schoolMonths(cls).map((mo) => ({ ...mo, att: monthAttendance(cls, mo.key, until) }));
  const out = {};
  for (const l of cls.data?.learners ?? []) {
    const rows = months.map(({ att, ...mo }) => {
      const p = att.perLearner.find((x) => x.learner.id === l.id);
      return { ...mo, schoolDays: p?.schoolDays ?? 0, present: p?.present ?? 0, absent: p?.absent ?? 0 };
    });
    const sum = (k) => rows.reduce((a, m) => a + m[k], 0);
    out[l.id] = { months: rows, total: { schoolDays: sum("schoolDays"), present: sum("present"), absent: sum("absent") } };
  }
  return out;
}

// ---------- Observed values (SF9) ----------

export const CORE_VALUES = [
  { value: "1. Maka-Diyos", statements: ["Expresses one's spiritual beliefs while respecting the spiritual beliefs of others.", "Shows adherence to ethical principles by upholding truth."] },
  { value: "2. Makatao", statements: ["Is sensitive to individual, social, and cultural differences.", "Demonstrates contributions toward solidarity."] },
  { value: "3. Maka-kalikasan", statements: ["Cares for the environment and utilizes resources wisely, judiciously, and economically."] },
  { value: "4. Makabansa", statements: ["Demonstrates pride in being a Filipino; exercises the rights and responsibilities of a Filipino citizen.", "Demonstrates appropriate behavior in carrying out activities in the school, community, and country."] },
];
export const VALUE_STATEMENTS = CORE_VALUES.flatMap((cv, v) => cv.statements.map((text, i) => ({ key: `${v}.${i}`, value: cv.value, text, first: i === 0, rows: cv.statements.length })));
export const MARKINGS = [
  { code: "AO", label: "Always Observed" },
  { code: "SO", label: "Sometimes Observed" },
  { code: "RO", label: "Rarely Observed" },
  { code: "NO", label: "Not Observed" },
];

// ---------- New class ----------

export function newClassData(grade, profile = {}) {
  return {
    region: profile?.region ?? "",
    division: profile?.division ?? "",
    district: "",
    school_name: profile?.school_name ?? "",
    school_id: "",
    adviser: profile?.full_name ?? "",
    school_head: profile?.school_head ?? "",
    learners: [],
    subjects: defaultSubjects(grade).map((s) => ({ id: newId(), ...s })),
    records: {},
    attendance: {},
    values: {},
  };
}

export const classTitle = (c) => [c.grade_level, c.section].filter(Boolean).join(" – ");
export const termLabel = (t) => TERMS[t - 1] ?? `Term ${t}`;
