// Excel files for My Classes: the class record (per subject), SF2 (per month), and SF9 (per learner).
// Every number on these forms comes from lib/classRecord.js, the same math as the screen.
// Class record and SF2 cells use formulas, so a corrected score or mark in Excel updates the totals.
import { Workbook, ref, colName } from "./xlsx";
import {
  ADJUSTED_TRANSMUTATION,
  DESCRIPTORS,
  MARKINGS,
  PASSING,
  VALUE_STATEMENTS,
  attendanceByLearner,
  computeTerm,
  firstFridayOfJune,
  gradeSummary,
  gradingFor,
  learnerName,
  monthAttendance,
  recordFor,
  todayIso,
  schoolMonths,
  sortLearners,
  termLabel,
  TERM_NUMBERS,
} from "./classRecord";

const BLUE = "0038A8";
const HEAD = "E8EEFB";
const SOFT = "F5F7FC";
const GRAY = "D9D9D9";
const RED = "CE1126";
const FOLIO = 14; // 8.5 × 13 in "long bond" paper

const c = { h: "center", v: "center", wrap: true };
const S = {
  title: { font: { bold: true, size: 14, color: BLUE }, align: { h: "center", v: "center" } },
  sub: { font: { size: 9, italic: true }, align: { h: "center" } },
  center: { align: { h: "center" } },
  bold: { font: { bold: true }, align: { h: "center" } },
  label: { font: { bold: true, size: 10 }, align: { h: "right", v: "center" } },
  value: { font: { size: 10 }, border: "thin", align: { h: "center", v: "center" } },
  head: { font: { bold: true, size: 9 }, fill: HEAD, border: "thin", align: c },
  cell: { font: { size: 10 }, border: "thin", align: { h: "center", v: "center" } },
  name: { font: { size: 10 }, border: "thin", align: { h: "left", v: "center" } },
  num2: { font: { size: 10 }, border: "thin", align: { h: "center", v: "center" }, numFmt: "0.00" },
  hps: { font: { bold: true, size: 10 }, fill: SOFT, border: "thin", align: { h: "center", v: "center" } },
  hps2: { font: { bold: true, size: 10 }, fill: SOFT, border: "thin", align: { h: "center", v: "center" }, numFmt: "0.00" },
  group: { font: { bold: true, size: 10, color: BLUE }, fill: SOFT, border: "thin", align: { h: "left", v: "center" } },
  grade: { font: { bold: true, size: 10 }, border: "thin", align: { h: "center", v: "center" } },
  fail: { font: { bold: true, size: 10, color: RED }, border: "thin", align: { h: "center", v: "center" } },
  noClass: { fill: GRAY, border: "thin" },
  note: { font: { size: 8, italic: true }, align: { h: "left", v: "top", wrap: true } },
  small: { font: { size: 9 }, align: { h: "left", v: "center", wrap: true } },
  sigName: { font: { bold: true, underline: true, size: 10 }, align: { h: "center" } },
  sigRole: { font: { size: 9 }, align: { h: "center" } },
};

const abs = (r, col) => `$${colName(col)}$${r}`;
const transmuteFormula = (cell, grading) =>
  grading === "zero"
    ? `MAX(60,ROUND(${cell},0))`
    : `LOOKUP(${cell},{${[...ADJUSTED_TRANSMUTATION].reverse().map(([min]) => min).join(",")}},{${[...ADJUSTED_TRANSMUTATION]
        .reverse()
        .map(([, g]) => g)
        .join(",")}})`;
const descriptorFormula = (cell) =>
  DESCRIPTORS.slice(0, -1).reduceRight((rest, d) => `IF(${cell}>=${d.min},"${d.label}",${rest})`, `"${DESCRIPTORS.at(-1).label}"`);

const clean = (s) => String(s ?? "").trim();
const fileSafe = (s) => String(s ?? "").replace(/[^\p{L}\p{N} _.-]+/gu, " ").replace(/\s+/g, " ").trim();
const syText = (cls) => String(cls.school_year ?? "").replace(/[–—]/g, "-");

// School lines at the top of DepEd forms.
function schoolHeader(sh, cls, cols, startRow = 1) {
  const d = cls.data ?? {};
  let r = startRow;
  const line = (text, style) => {
    sh.set(r, 1, text, style).merge(r, 1, r, cols);
    r++;
  };
  line("Republic of the Philippines", S.center);
  line("Department of Education", S.bold);
  for (const t of [d.region, d.division, d.district]) if (clean(t)) line(clean(t), S.center);
  if (clean(d.school_name)) line(clean(d.school_name).toUpperCase(), { font: { bold: true, size: 12 }, align: { h: "center" } });
  return r;
}

function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// =====================================================================
// 1. CLASS RECORD: one workbook per subject (Term 1, Term 2, Term 3, Final Grades)
// =====================================================================

export function buildClassRecordWorkbook(cls, subjectId) {
  const d = cls.data ?? {};
  const subject = (d.subjects ?? []).find((s) => s.id === subjectId);
  if (!subject) throw new Error("Subject not found");
  const grading = gradingFor(cls);
  const learners = sortLearners(d.learners ?? []);
  const book = new Workbook({ title: `Class Record – ${subject.name}`, size: 10 });
  const tgCells = {}; // learnerId → { term: "C12" } for the Final Grades sheet

  for (const t of TERM_NUMBERS) {
    const rec = recordFor(d, subject.id, t) ?? { ww: [], pt: [], scores: {} };
    const sh = book.addSheet(termLabel(t));
    sh.page = { ...sh.page, orientation: "landscape", paperSize: FOLIO };
    sh.footer = `&L&8Class Record · ${subject.name} · ${termLabel(t)} · Made with KaGuro AI&R&8Page &P of &N`;

    const nWW = Math.max(1, (rec.ww ?? []).length);
    const nPT = Math.max(1, (rec.pt ?? []).length);
    const mode = subject.exMode ?? "st+te";
    const w = subject.weights;
    // Column plan
    let col = 3;
    const wwCols = Array.from({ length: nWW }, () => col++);
    const wwTot = col++, wwPS = col++, wwWS = col++;
    const ptCols = Array.from({ length: nPT }, () => col++);
    const ptTot = col++, ptPS = col++, ptWS = col++;
    const exCols = mode === "st+te" ? { st1: col++, st2: col++, te: col++ } : mode === "te" ? { te: col++ } : {};
    const exPS = mode === "none" ? null : col++;
    const exWS = mode === "none" ? null : col++;
    const igCol = col++, tgCol = col++, dsCol = col++;
    const last = dsCol;
    sh.widths = [4, 30, ...Array.from({ length: last - 2 }, () => 6.5)];
    sh.widths[igCol - 1] = 8;
    sh.widths[tgCol - 1] = 7;
    sh.widths[dsCol - 1] = 13;

    let r = schoolHeader(sh, cls, last);
    r++;
    sh.set(r, 1, "CLASS RECORD", S.title).merge(r, 1, r, last);
    sh.heights.set(r, 20);
    r++;
    sh.set(r, 1, `${termLabel(t).toUpperCase()} · School Year ${cls.school_year}`, S.bold).merge(r, 1, r, last);
    r += 2;
    // label over two columns (except the wide name column), value after it
    const info = (label, value, c1, labelEnd, valueEnd) => {
      sh.set(r, c1, label, S.label).merge(r, c1, r, labelEnd);
      sh.set(r, labelEnd + 1, value, S.value).merge(r, labelEnd + 1, r, valueEnd);
      sh.styleRange(r, labelEnd + 1, r, valueEnd, S.value);
    };
    const third = Math.max(5, Math.floor((last - 2) / 3));
    info("Grade & Section:", [cls.grade_level, cls.section].join(" – "), 2, 2, 1 + third);
    info("Subject:", subject.name, 2 + third, 3 + third, 1 + 2 * third);
    info("Teacher:", clean(d.adviser), 2 + 2 * third, 3 + 2 * third, last);
    r += 2;

    // Table header (3 rows)
    const h1 = r, h2 = r + 1, hp = r + 2;
    sh.set(h1, 1, "No.", S.head).merge(h1, 1, h2, 1);
    sh.styleRange(h1, 1, h2, 1, S.head);
    sh.set(h1, 2, "LEARNERS' NAMES", S.head).merge(h1, 2, h2, 2);
    sh.styleRange(h1, 2, h2, 2, S.head);
    const group = (label, c1, c2) => {
      sh.set(h1, c1, label, S.head).merge(h1, c1, h1, c2);
      sh.styleRange(h1, c1, h1, c2, S.head);
    };
    group(`WRITTEN / ORAL WORKS (${w.ww}%)`, wwCols[0], wwWS);
    group(`PERFORMANCE TASKS (${w.pt}%)`, ptCols[0], ptWS);
    if (exPS) group(`EXAMINATIONS (${w.ex}%)`, exCols.st1 ?? exCols.te, exWS);
    for (const [cc, label] of [[igCol, "INITIAL GRADE"], [tgCol, "TERM GRADE"], [dsCol, "DESCRIPTOR"]]) {
      sh.set(h1, cc, label, S.head).merge(h1, cc, h2, cc);
      sh.styleRange(h1, cc, h2, cc, S.head);
    }
    wwCols.forEach((cc, i) => sh.set(h2, cc, i + 1, S.head));
    ptCols.forEach((cc, i) => sh.set(h2, cc, i + 1, S.head));
    for (const [cc, label] of [[wwTot, "Total"], [wwPS, "PS"], [wwWS, "WS"], [ptTot, "Total"], [ptPS, "PS"], [ptWS, "WS"]]) sh.set(h2, cc, label, S.head);
    if (exCols.st1) {
      sh.set(h2, exCols.st1, "ST1", S.head);
      sh.set(h2, exCols.st2, "ST2", S.head);
    }
    if (exCols.te) sh.set(h2, exCols.te, "TE", S.head);
    if (exPS) {
      sh.set(h2, exPS, "PS", S.head);
      sh.set(h2, exWS, "WS", S.head);
    }
    sh.heights.set(h1, 30);

    // Highest possible scores
    sh.set(hp, 1, "", S.hps);
    sh.set(hp, 2, "HIGHEST POSSIBLE SCORE", { ...S.hps, align: { h: "right", v: "center" } });
    const hpsOf = (v) => (v === "" || v === null || v === undefined ? null : Number(v));
    wwCols.forEach((cc, i) => sh.set(hp, cc, hpsOf(rec.ww?.[i]?.hps), S.hps));
    ptCols.forEach((cc, i) => sh.set(hp, cc, hpsOf(rec.pt?.[i]?.hps), S.hps));
    const sumHps = (items) => items.reduce((a, it) => a + (Number(it?.hps) > 0 ? Number(it.hps) : 0), 0);
    const wwH = sumHps(rec.ww ?? []), ptH = sumHps(rec.pt ?? []);
    sh.set(hp, wwTot, wwH, S.hps, `SUM(${ref(hp, wwCols[0])}:${ref(hp, wwCols.at(-1))})`);
    sh.set(hp, wwPS, 100, S.hps2);
    sh.set(hp, wwWS, `${w.ww}%`, S.hps);
    sh.set(hp, ptTot, ptH, S.hps, `SUM(${ref(hp, ptCols[0])}:${ref(hp, ptCols.at(-1))})`);
    sh.set(hp, ptPS, 100, S.hps2);
    sh.set(hp, ptWS, `${w.pt}%`, S.hps);
    for (const k of ["st1", "st2", "te"]) if (exCols[k]) sh.set(hp, exCols[k], hpsOf(rec[k]), S.hps);
    if (exPS) {
      sh.set(hp, exPS, 100, S.hps2);
      sh.set(hp, exWS, `${w.ex}%`, S.hps);
    }
    for (const cc of [igCol, tgCol, dsCol]) sh.set(hp, cc, "", S.hps);
    sh.freeze = { rows: hp, cols: 2 };

    r = hp + 1;
    const sexes = [["M", "MALE"], ["F", "FEMALE"]];
    for (const [sex, label] of sexes) {
      const members = learners.filter((l) => (l.sex === "F" ? "F" : "M") === sex);
      sh.set(r, 1, "", S.group);
      sh.set(r, 2, label, S.group).merge(r, 2, r, last);
      sh.styleRange(r, 2, r, last, S.group);
      r++;
      members.forEach((l, i) => {
        const s = rec.scores?.[l.id] ?? {};
        const res = computeTerm(rec, subject, l.id, grading);
        const val = (v) => (v === "" || v === null || v === undefined ? null : Number(v));
        sh.set(r, 1, i + 1, S.cell);
        sh.set(r, 2, learnerName(l), S.name);
        wwCols.forEach((cc, k) => sh.set(r, cc, val(s.ww?.[k]), S.cell));
        ptCols.forEach((cc, k) => sh.set(r, cc, val(s.pt?.[k]), S.cell));
        for (const k of ["st1", "st2", "te"]) if (exCols[k]) sh.set(r, exCols[k], val(s[k]), S.cell);

        const sumF = (cols) => `SUM(${ref(r, cols[0])}:${ref(r, cols.at(-1))})`;
        const wwTotal = (rec.ww ?? []).reduce((a, it, k) => a + (Number(it?.hps) > 0 ? Number(s.ww?.[k]) || 0 : 0), 0);
        const ptTotal = (rec.pt ?? []).reduce((a, it, k) => a + (Number(it?.hps) > 0 ? Number(s.pt?.[k]) || 0 : 0), 0);
        sh.set(r, wwTot, wwTotal, S.cell, sumF(wwCols));
        sh.set(r, ptTot, ptTotal, S.cell, sumF(ptCols));
        if (res?.ww) {
          sh.set(r, wwPS, res.ww.ps, S.num2, `ROUND(${ref(r, wwTot)}/${abs(hp, wwTot)}*100,2)`);
          sh.set(r, wwWS, res.ws.ww, S.num2, `ROUND(${ref(r, wwPS)}*${w.ww}/100,2)`);
        } else ["", ""].forEach((_, k) => sh.set(r, [wwPS, wwWS][k], null, S.cell));
        if (res?.pt) {
          sh.set(r, ptPS, res.pt.ps, S.num2, `ROUND(${ref(r, ptTot)}/${abs(hp, ptTot)}*100,2)`);
          sh.set(r, ptWS, res.ws.pt, S.num2, `ROUND(${ref(r, ptPS)}*${w.pt}/100,2)`);
        } else [ptPS, ptWS].forEach((cc) => sh.set(r, cc, null, S.cell));
        if (exPS) {
          if (res?.ex) {
            const part = (k) => `ROUND(${ref(r, exCols[k])}/${abs(hp, exCols[k])}*100,2)`;
            const f = mode === "st+te" ? `ROUND(${part("st1")}*0.3+${part("st2")}*0.3+${part("te")}*0.4,2)` : part("te");
            sh.set(r, exPS, res.ex.ps, S.num2, f);
            sh.set(r, exWS, res.ws.ex, S.num2, `ROUND(${ref(r, exPS)}*${w.ex}/100,2)`);
          } else [exPS, exWS].forEach((cc) => sh.set(r, cc, null, S.cell));
        }
        if (res?.initial !== null && res?.initial !== undefined) {
          const parts = [w.ww > 0 && ref(r, wwWS), w.pt > 0 && ref(r, ptWS), exWS && w.ex > 0 && ref(r, exWS)].filter(Boolean);
          sh.set(r, igCol, res.initial, S.num2, `ROUND(${parts.join("+")},2)`);
          sh.set(r, tgCol, res.grade, res.grade < PASSING ? S.fail : S.grade, transmuteFormula(ref(r, igCol), grading));
          sh.set(r, dsCol, res.descriptor.label, S.cell, descriptorFormula(ref(r, tgCol)));
          (tgCells[l.id] ??= {})[t] = `'${termLabel(t)}'!${ref(r, tgCol)}`;
        } else [igCol, tgCol, dsCol].forEach((cc) => sh.set(r, cc, null, S.cell));
        r++;
      });
    }
    r++;
    sh.set(
      r,
      2,
      `PS = Percentage Score (total ÷ highest possible score × 100). WS = Weighted Score. Examinations: Summative Test 1 (30%), Summative Test 2 (30%), Term Exam (40%). ` +
        (grading === "zero"
          ? "Term Grade = Initial Grade rounded (zero-based grading; lowest grade 60)."
          : "Term Grade = Initial Grade transmuted with the adjusted table of DepEd Order No. 015, s. 2026 (Initial Grade 70.00 = 75)."),
      S.note
    ).merge(r, 2, r, last);
    sh.heights.set(r, 26);
    r += 3;
    sh.set(r, 2, clean(d.adviser).toUpperCase() || "________________________", S.sigName);
    sh.set(r, Math.max(6, last - 6), clean(d.school_head).toUpperCase() || "________________________", S.sigName).merge(r, Math.max(6, last - 6), r, last);
    r++;
    sh.set(r, 2, "Subject Teacher", S.sigRole);
    sh.set(r, Math.max(6, last - 6), "School Head", S.sigRole).merge(r, Math.max(6, last - 6), r, last);
  }

  // Final grades
  const fs = book.addSheet("Final Grades");
  fs.page = { ...fs.page, orientation: "portrait", paperSize: FOLIO };
  fs.widths = [5, 34, 10, 10, 10, 11, 11, 14];
  fs.footer = `&L&8Final Grades · ${subject.name} · Made with KaGuro AI&R&8Page &P of &N`;
  let r = schoolHeader(fs, cls, 8);
  r++;
  fs.set(r, 1, `FINAL GRADES · ${subject.name.toUpperCase()}`, S.title).merge(r, 1, r, 8);
  r++;
  fs.set(r, 1, `${[cls.grade_level, cls.section].join(" – ")} · School Year ${cls.school_year}`, S.bold).merge(r, 1, r, 8);
  r += 2;
  ["No.", "LEARNERS' NAMES", "TERM 1", "TERM 2", "TERM 3", "FINAL GRADE", "REMARKS", "DESCRIPTOR"].forEach((h, i) => fs.set(r, i + 1, h, S.head));
  fs.heights.set(r, 28);
  fs.freeze = { rows: r, cols: 2 };
  r++;
  const summary = gradeSummary(cls);
  for (const [sex, label] of [["M", "MALE"], ["F", "FEMALE"]]) {
    fs.set(r, 1, "", S.group);
    fs.set(r, 2, label, S.group).merge(r, 2, r, 8);
    fs.styleRange(r, 2, r, 8, S.group);
    r++;
    summary.rows
      .filter((row) => (row.learner.sex === "F" ? "F" : "M") === sex)
      .forEach((row, i) => {
        const g = row.bySubject[subject.id];
        fs.set(r, 1, i + 1, S.cell);
        fs.set(r, 2, learnerName(row.learner), S.name);
        TERM_NUMBERS.forEach((t, k) => {
          const link = tgCells[row.learner.id]?.[t];
          fs.set(r, 3 + k, g.terms[k], g.terms[k] !== null && g.terms[k] < PASSING ? S.fail : S.grade, link ? `${link}` : undefined);
        });
        const range = `${ref(r, 3)}:${ref(r, 5)}`;
        if (g.final !== null) {
          fs.set(r, 6, g.final, g.final < PASSING ? S.fail : S.grade, `ROUND(AVERAGE(${range}),0)`);
          fs.set(r, 7, g.final >= PASSING ? "Passed" : "Failed", g.final < PASSING ? S.fail : S.cell, `IF(${ref(r, 6)}>=${PASSING},"Passed","Failed")`);
          fs.set(r, 8, DESCRIPTORS.find((x) => g.final >= x.min).label, S.cell, descriptorFormula(ref(r, 6)));
        } else [6, 7, 8].forEach((cc) => fs.set(r, cc, null, S.cell));
        r++;
      });
  }
  r++;
  fs.set(r, 2, "Final Grade = average of the three term grades, rounded to a whole number. 75 and above: Passed.", S.note).merge(r, 2, r, 8);
  return book;
}

// =====================================================================
// 2. SF2: Daily Attendance Report of Learners (one month)
// =====================================================================

export function buildSF2Workbook(cls, monthKey) {
  const d = cls.data ?? {};
  const month = schoolMonths(cls).find((m) => m.key === monthKey);
  if (!month) throw new Error("Month not found");
  const until = todayIso();
  const att = monthAttendance(cls, monthKey, until);
  const marks = d.attendance?.[monthKey]?.marks ?? {};
  const book = new Workbook({ title: `SF2 – ${month.label}`, size: 9 });
  const sh = book.addSheet(`SF2 ${month.name}`);
  sh.page = { ...sh.page, orientation: "landscape", paperSize: FOLIO, margins: [0.3, 0.3, 0.4, 0.5] };
  sh.footer = `&L&7School Form 2 (SF2) · ${month.label} · Made with KaGuro AI&R&7Page &P of &N`;

  const days = att.days;
  const DATE_COLS = 25; // five weeks of Monday to Friday, as on the printed form
  const firstDay = 3;
  const absCol = firstDay + DATE_COLS;
  const tardyCol = absCol + 1;
  const remCol = absCol + 2;
  const last = remCol;
  sh.widths = [4, 30, ...Array(DATE_COLS).fill(3.6), 8.5, 8.5, 26];
  const blankDates = (row, style) => {
    for (let k = days.length; k < DATE_COLS; k++) sh.set(row, firstDay + k, null, style);
  };

  let r = 1;
  sh.set(r, 1, "School Form 2 (SF2) Daily Attendance Report of Learners", S.title).merge(r, 1, r, last);
  sh.heights.set(r, 20);
  r++;
  sh.set(r, 1, "(This replaces Form 1, Form 2 & STS Form 4 - Absenteeism and Dropout Profile)", S.sub).merge(r, 1, r, last);
  r += 2;
  const info = (label, value, c1, c2, vEnd) => {
    sh.set(r, c1, label, S.label).merge(r, c1, r, c2);
    sh.set(r, c2 + 1, value, S.value).merge(r, c2 + 1, r, vEnd);
    sh.styleRange(r, c2 + 1, r, vEnd, S.value);
  };
  info("School ID", clean(d.school_id), 1, 2, firstDay + 8);
  info("School Year", cls.school_year, firstDay + 9, firstDay + 12, firstDay + 16);
  info("Report for the Month of", month.name.toUpperCase(), firstDay + 17, absCol - 1, remCol);
  r += 2;
  info("Name of School", clean(d.school_name), 1, 2, firstDay + 8);
  info("Grade Level", cls.grade_level, firstDay + 9, firstDay + 12, firstDay + 16);
  info("Section", cls.section, firstDay + 17, absCol - 1, remCol);
  r += 2;

  // Header: dates and day letters
  const h1 = r, h2 = r + 1;
  sh.set(h1, 1, "No.", S.head).merge(h1, 1, h2, 1);
  sh.styleRange(h1, 1, h2, 1, S.head);
  sh.set(h1, 2, "LEARNER'S NAME\n(Last Name, First Name, Middle Name)", S.head).merge(h1, 2, h2, 2);
  sh.styleRange(h1, 2, h2, 2, S.head);
  days.forEach((day, i) => {
    const st = day.noClass ? { ...S.head, fill: GRAY } : S.head;
    sh.set(h1, firstDay + i, day.day, st);
    sh.set(h2, firstDay + i, day.letter, st);
  });
  blankDates(h1, S.head);
  blankDates(h2, S.head);
  sh.set(h1, absCol, "Total for the Month", S.head).merge(h1, absCol, h1, tardyCol);
  sh.styleRange(h1, absCol, h1, tardyCol, S.head);
  sh.set(h2, absCol, "ABSENT", S.head);
  sh.set(h2, tardyCol, "TARDY", S.head);
  sh.set(h1, remCol, "REMARKS (If DROPPED OUT, state reason. If TRANSFERRED IN/OUT, write the name of school.)", { ...S.head, font: { bold: true, size: 7 } }).merge(h1, remCol, h2, remCol);
  sh.styleRange(h1, remCol, h2, remCol, S.head);
  sh.heights.set(h1, 30);
  sh.freeze = { rows: h2, cols: 2 };
  r = h2 + 1;

  const dayRange = (row) => `${ref(row, firstDay)}:${ref(row, firstDay + DATE_COLS - 1)}`;
  const statusNote = (l) => {
    if (!l.status || l.status === "enrolled") return "";
    const when = l.statusDate ? ` (${l.statusDate})` : "";
    // Only once it has happened (on or before the last day of this month).
    if (l.statusDate && l.statusDate > `${monthKey}-31`) return "";
    const label = { late_enrollee: "Late enrollee", transferred_in: "Transferred in", transferred_out: "Transferred out", dropped: "Dropped out" }[l.status];
    return `${label}${when}${l.note ? `: ${l.note}` : ""}`;
  };
  const totalRows = {};
  for (const [sex, label] of [["M", "MALE"], ["F", "FEMALE"]]) {
    const rows = att.perLearner.filter((p) => (p.learner.sex === "F" ? "F" : "M") === sex);
    const first = r;
    rows.forEach((p, i) => {
      const l = p.learner;
      sh.set(r, 1, i + 1, S.cell);
      sh.set(r, 2, learnerName(l), S.name);
      days.forEach((day, k) => {
        const m = marks[l.id]?.[day.day];
        const out = !day.noClass && !inClass(l, day.date);
        const v = day.noClass || out ? null : m === "A" ? "x" : m === "T" ? "T" : null;
        sh.set(r, firstDay + k, v, day.noClass || out ? S.noClass : m === "A" ? { ...S.cell, font: { bold: true, size: 10, color: RED } } : S.cell);
      });
      blankDates(r, S.cell);
      sh.set(r, absCol, p.absent, S.grade, `COUNTIF(${dayRange(r)},"x")`);
      sh.set(r, tardyCol, p.tardy, S.cell, `COUNTIF(${dayRange(r)},"T")`);
      sh.set(r, remCol, statusNote(l), { ...S.name, font: { size: 7 }, align: { h: "left", v: "center", wrap: true } });
      r++;
    });
    // Total per day for this sex: learners in class that day minus absences
    sh.set(r, 1, "", S.group);
    sh.set(r, 2, `${label} | TOTAL Per Day`, S.group);
    days.forEach((day, k) => {
      if (day.noClass) return sh.set(r, firstDay + k, null, { ...S.noClass });
      if (day.date > until) return sh.set(r, firstDay + k, null, S.group);
      const eligible = rows.filter((p) => inClass(p.learner, day.date)).length;
      const present = att.perDay.find((x) => x.day === day.day)?.present[sex] ?? 0;
      const colRange = rows.length ? `${ref(first, firstDay + k)}:${ref(r - 1, firstDay + k)}` : null;
      sh.set(r, firstDay + k, present, { ...S.group, align: { h: "center", v: "center" } }, colRange ? `${eligible}-COUNTIF(${colRange},"x")` : undefined);
    });
    blankDates(r, S.group);
    const sumCol = (cc) => (rows.length ? `SUM(${ref(first, cc)}:${ref(r - 1, cc)})` : undefined);
    sh.set(r, absCol, rows.reduce((a, p) => a + p.absent, 0), { ...S.group, align: { h: "center" } }, sumCol(absCol));
    sh.set(r, tardyCol, rows.reduce((a, p) => a + p.tardy, 0), { ...S.group, align: { h: "center" } }, sumCol(tardyCol));
    sh.set(r, remCol, "", S.group);
    totalRows[sex] = r;
    r++;
  }
  sh.set(r, 1, "", S.head);
  sh.set(r, 2, "Combined TOTAL PER DAY", { ...S.head, align: { h: "left", v: "center" } });
  days.forEach((day, k) => {
    if (day.noClass) return sh.set(r, firstDay + k, null, S.noClass);
    if (day.date > until) return sh.set(r, firstDay + k, null, S.head);
    const p = att.perDay.find((x) => x.day === day.day)?.present ?? { M: 0, F: 0 };
    sh.set(r, firstDay + k, p.M + p.F, S.head, `${ref(totalRows.M, firstDay + k)}+${ref(totalRows.F, firstDay + k)}`);
  });
  blankDates(r, S.head);
  sh.set(r, absCol, att.perLearner.reduce((a, p) => a + p.absent, 0), S.head, `${ref(totalRows.M, absCol)}+${ref(totalRows.F, absCol)}`);
  sh.set(r, tardyCol, att.perLearner.reduce((a, p) => a + p.tardy, 0), S.head, `${ref(totalRows.M, tardyCol)}+${ref(totalRows.F, tardyCol)}`);
  sh.set(r, remCol, "", S.head);
  r += 2;

  // Guidelines (left) and summary (right)
  const sumStart = r;
  const gl = Math.max(firstDay + 8, absCol - 12);
  const guide = [
    "GUIDELINES:",
    "1. The attendance shall be accomplished daily. Codes: (blank) – Present; (x) – Absent; T – Tardy. Gray columns: no classes.",
    "2. Dates are written in the columns after the learner's name.",
    "3. Average Daily Attendance = Total Daily Attendance ÷ Number of School Days in the reporting month.",
    `   Percentage of Enrolment = Registered Learners as of end of the month ÷ Enrolment as of 1st Friday of the school year (${firstFridayOfJune(cls)}) × 100.`,
    "   Percentage of Attendance for the month = Average Daily Attendance ÷ Registered Learners as of end of the month × 100.",
    "4. Every end of the month, the class adviser submits this form to the school head. Attendance is reflected on the report card (SF9) every term.",
  ];
  guide.forEach((text, i) => {
    sh.set(r + i, 1, text, i === 0 ? { font: { bold: true, size: 9 } } : S.small).merge(r + i, 1, r + i, gl - 2);
    sh.heights.set(r + i, i === 0 ? 14 : 24);
  });

  const sm = att.summary;
  let sr = sumStart;
  const sc = gl;
  const span = Math.max(4, absCol - sc); // label width
  const vc = [sc + span, sc + span + 1, sc + span + 2];
  const sumRow = (label, vals, fmt) => {
    sh.set(sr, sc, label, { ...S.name, font: { size: 8 } }).merge(sr, sc, sr, sc + span - 1);
    sh.styleRange(sr, sc, sr, sc + span - 1, { ...S.name, font: { size: 8 } });
    ["M", "F", "T"].forEach((k, i) => sh.set(sr, vc[i], vals?.[k] ?? null, fmt ?? S.cell));
    sh.heights.set(sr, 22);
    sr++;
  };
  const headLeft = { ...S.head, align: { h: "left", v: "center" } };
  sh.set(sr, sc, `Month: ${month.name.toUpperCase()}      No. of Days of Classes: ${sm.classDays}`, headLeft).merge(sr, sc, sr, sc + span - 1);
  sh.styleRange(sr, sc, sr, sc + span - 1, headLeft);
  ["M", "F", "TOTAL"].forEach((h, i) => sh.set(sr, vc[i], h, S.head));
  sr++;
  sumRow("* Enrolment as of (1st Friday of June)", sm.enrolledAtCutoff);
  sumRow("Late Enrollment during the month (beyond cut-off)", sm.lateEnrollment);
  sumRow("Registered Learners as of end of the month", sm.registered);
  sumRow("Percentage of Enrolment as of end of the month", sm.percentEnrollment, S.num2);
  sumRow("Average Daily Attendance", sm.averageDaily, S.num2);
  sumRow("Percentage of Attendance for the month", sm.percentAttendance, S.num2);
  sumRow("Number of students absent for 5 consecutive days", sm.fiveInARow);
  sumRow("Drop out", sm.dropped);
  sumRow("Transferred out", sm.transferredOut);
  sumRow("Transferred in", sm.transferredIn);

  r = Math.max(r + guide.length, sr) + 1;
  sh.set(r, sc, "I certify that this is a true and correct report.", { font: { italic: true, size: 9 } }).merge(r, sc, r, last);
  r += 3;
  sh.set(r, sc, clean(d.adviser).toUpperCase() || "________________________", S.sigName).merge(r, sc, r, last);
  r++;
  sh.set(r, sc, "(Signature of Teacher over Printed Name)", S.sigRole).merge(r, sc, r, last);
  r += 2;
  sh.set(r, sc, "Attested by:", { font: { size: 9 } }).merge(r, sc, r, last);
  r += 3;
  sh.set(r, sc, clean(d.school_head).toUpperCase() || "________________________", S.sigName).merge(r, sc, r, last);
  r++;
  sh.set(r, sc, "(Signature of School Head over Printed Name)", S.sigRole).merge(r, sc, r, last);
  return book;
}

function inClass(l, date) {
  const dt = l.statusDate || "";
  if ((l.status === "transferred_in" || l.status === "late_enrollee") && dt && date < dt) return false;
  if ((l.status === "transferred_out" || l.status === "dropped") && dt && date >= dt) return false;
  return true;
}

// =====================================================================
// 3. SF9: Learner's Progress Report Card (Grades 2–10), one sheet per learner, two pages
// =====================================================================

const P = 13; // columns per half page
const LEFT = 1;
const RIGHT = P + 2; // one narrow column between the halves

export function buildSF9Workbook(cls, learnerIds = null) {
  const d = cls.data ?? {};
  const summary = gradeSummary(cls);
  const attendance = attendanceByLearner(cls);
  const rows = learnerIds ? summary.rows.filter((r) => learnerIds.includes(r.learner.id)) : summary.rows;
  const book = new Workbook({ title: `SF9 – ${cls.grade_level} ${cls.section}`, size: 10 });
  const used = new Set();
  rows.forEach((row, i) => {
    let name = `${i + 1}. ${clean(row.learner.last) || "Learner"}`.slice(0, 28);
    while (used.has(name)) name = `${name.slice(0, 26)}+`;
    used.add(name);
    reportCardSheet(book.addSheet(name), cls, d, row, attendance[row.learner.id]);
  });
  return book;
}

function reportCardSheet(sh, cls, d, row, att) {
  sh.page = { ...sh.page, orientation: "landscape", paperSize: FOLIO, margins: [0.35, 0.35, 0.35, 0.35] };
  sh.widths = [24, ...Array(11).fill(5.2), 6.5, 3, 24, ...Array(11).fill(5.2), 6.5];
  const l = row.learner;
  const months = att?.months ?? [];

  // ---------- Page 1, left: attendance and parent's signature ----------
  let r = 1;
  const bandL = (rr, text, style) => sh.set(rr, LEFT, text, style).merge(rr, LEFT, rr, LEFT + P - 1);
  bandL(r, "REPORT ON ATTENDANCE", { ...S.title, font: { bold: true, size: 12, color: BLUE } });
  r += 2;
  sh.set(r, LEFT, "", S.head);
  months.slice(0, 11).forEach((m, i) => sh.set(r, LEFT + 1 + i, m.name.slice(0, 3), S.head));
  sh.set(r, LEFT + 12, "Total", S.head);
  r++;
  for (const [label, key] of [["No. of school days", "schoolDays"], ["No. of days present", "present"], ["No. of days absent", "absent"]]) {
    sh.set(r, LEFT, label, { ...S.name, font: { bold: true, size: 9 } });
    for (let i = 0; i < 11; i++) sh.set(r, LEFT + 1 + i, months[i]?.schoolDays ? months[i][key] : null, S.cell);
    sh.set(r, LEFT + 12, att?.total?.[key] ?? 0, S.grade, `SUM(${ref(r, LEFT + 1)}:${ref(r, LEFT + 11)})`);
    sh.heights.set(r, 26);
    r++;
  }
  r += 2;
  bandL(r, "PARENT / GUARDIAN'S SIGNATURE", S.bold);
  r += 2;
  for (const t of TERM_NUMBERS) {
    sh.set(r, LEFT, `${termLabel(t)}`, { font: { size: 10 } });
    sh.set(r, LEFT + 1, "", { border: { bottom: "thin" } }).merge(r, LEFT + 1, r, LEFT + 10);
    sh.styleRange(r, LEFT + 1, r, LEFT + 10, { border: { bottom: "thin" } });
    r += 2;
  }
  const leftEnd = r;

  // ---------- Page 1, right: cover ----------
  r = 1;
  const bandR = (text, style, h) => {
    sh.set(r, RIGHT, text, style).merge(r, RIGHT, r, RIGHT + P - 1);
    if (h) sh.heights.set(r, h);
    r++;
  };
  sh.set(r, RIGHT, "SF9 – Learner's Progress Report Card", { font: { size: 8, italic: true } });
  r++;
  bandR("Republic of the Philippines", S.center);
  bandR("Department of Education", S.bold);
  for (const t of [d.region, d.division, d.district]) if (clean(t)) bandR(clean(t), S.center);
  bandR(clean(d.school_name).toUpperCase(), { font: { bold: true, size: 12 }, align: { h: "center" } });
  if (clean(d.school_id)) bandR(`School ID: ${clean(d.school_id)}`, S.center);
  r++;
  bandR("LEARNER'S PROGRESS REPORT CARD", { font: { bold: true, size: 13, color: BLUE }, align: { h: "center" } }, 20);
  bandR(`School Year ${cls.school_year}`, S.bold);
  r++;
  const field = (label, value, c1, labelSpan, valueEnd) => {
    sh.set(r, c1, label, { font: { size: 10 }, align: { h: "left", v: "center" } }).merge(r, c1, r, c1 + labelSpan - 1);
    sh.set(r, c1 + labelSpan, value, { font: { bold: true, size: 10 }, border: { bottom: "thin" }, align: { h: "left", v: "center" } }).merge(r, c1 + labelSpan, r, valueEnd);
    sh.styleRange(r, c1 + labelSpan, r, valueEnd, { border: { bottom: "thin" } });
  };
  field("Name:", learnerName(l).toUpperCase(), RIGHT, 1, RIGHT + P - 1);
  r++;
  field("LRN:", clean(l.lrn), RIGHT, 1, RIGHT + 6);
  field("Sex:", l.sex === "F" ? "Female" : "Male", RIGHT + 8, 2, RIGHT + P - 1);
  r++;
  field("Age:", clean(l.age), RIGHT, 1, RIGHT + 6);
  field("Grade:", cls.grade_level.replace("Grade ", ""), RIGHT + 8, 2, RIGHT + P - 1);
  r++;
  field("Section:", cls.section, RIGHT, 1, RIGHT + P - 1);
  r += 2;
  sh.set(r, RIGHT, "Dear Parent:", { font: { italic: true, size: 10 } });
  r++;
  sh.set(
    r,
    RIGHT,
    "This report card shows the ability and the progress your child has made in the different learning areas as well as his/her progress in core values. The school welcomes you should you desire to know more about your child's progress.",
    { font: { italic: true, size: 10 }, align: { h: "left", v: "top", wrap: true } }
  ).merge(r, RIGHT, r, RIGHT + P - 1);
  sh.heights.set(r, 44);
  r += 2;
  const sig = (name, role, c1, c2) => {
    sh.set(r, c1, (clean(name) || "").toUpperCase(), S.sigName).merge(r, c1, r, c2);
    sh.set(r + 1, c1, role, S.sigRole).merge(r + 1, c1, r + 1, c2);
  };
  sig(d.school_head, "School Head", RIGHT, RIGHT + 5);
  sig(d.adviser, "Adviser", RIGHT + 7, RIGHT + P - 1);
  r += 3;
  bandR("CERTIFICATE OF TRANSFER", { font: { bold: true, size: 10 }, align: { h: "center" } });
  for (const text of ["Admitted to Grade: ________   Section: ______________", "Eligibility for Admission to Grade: ____________", "Approved:"]) bandR(text, { font: { size: 9 }, align: { h: "left" } });
  r++;
  sig(d.school_head, "School Head", RIGHT, RIGHT + 5);
  sig(d.adviser, "Adviser", RIGHT + 7, RIGHT + P - 1);
  r += 3;
  bandR("CANCELLATION OF ELIGIBILITY TO TRANSFER", { font: { bold: true, size: 10 }, align: { h: "center" } });
  bandR("Admitted in: ______________________   Date: ______________", { font: { size: 9 }, align: { h: "left" } });
  r++;
  sig(d.school_head, "School Head", RIGHT + 7, RIGHT + P - 1);
  r += 2;
  const page1End = Math.max(leftEnd, r);
  sh.rowBreaks.push(page1End);

  // ---------- Page 2, left: grades ----------
  const top = page1End + 1;
  r = top;
  sh.set(r, LEFT, "REPORT ON LEARNING PROGRESS AND ACHIEVEMENT", { font: { bold: true, size: 11, color: BLUE }, align: { h: "center" } }).merge(r, LEFT, r, LEFT + P - 1);
  r += 2;
  // Learning Areas (2 cols) | Term 1-3 (2 cols each) | Final (2) | Remarks (3)
  const cols = { area: [LEFT, LEFT + 2], t: [[LEFT + 3, LEFT + 4], [LEFT + 5, LEFT + 6], [LEFT + 7, LEFT + 8]], fin: [LEFT + 9, LEFT + 10], rem: [LEFT + 11, LEFT + 12] };
  const put = (rr, [c1, c2], v, st) => {
    sh.set(rr, c1, v, st).merge(rr, c1, rr, c2);
    sh.styleRange(rr, c1, rr, c2, st);
  };
  sh.set(r, cols.t[0][0], "Term", S.head).merge(r, cols.t[0][0], r, cols.t[2][1]);
  sh.styleRange(r, cols.t[0][0], r, cols.t[2][1], S.head);
  sh.set(r, cols.fin[0], "Final Grade", S.head).merge(r, cols.fin[0], r + 1, cols.fin[1]);
  sh.styleRange(r, cols.fin[0], r + 1, cols.fin[1], S.head);
  sh.set(r, cols.rem[0], "Remarks", S.head).merge(r, cols.rem[0], r + 1, cols.rem[1]);
  sh.styleRange(r, cols.rem[0], r + 1, cols.rem[1], S.head);
  sh.set(r, cols.area[0], "Learning Areas", S.head).merge(r, cols.area[0], r + 1, cols.area[1]);
  sh.styleRange(r, cols.area[0], r + 1, cols.area[1], S.head);
  r++;
  TERM_NUMBERS.forEach((t, i) => put(r, cols.t[i], t, S.head));
  r++;
  const g = (v) => (v === null || v === undefined ? null : v);
  const gs = (v) => (v !== null && v !== undefined && v < PASSING ? S.fail : S.grade);
  for (const area of row.areas) {
    put(r, cols.area, area.name, { ...S.name, font: { bold: true, size: 10 } });
    area.terms.forEach((v, i) => put(r, cols.t[i], g(v), gs(v)));
    put(r, cols.fin, g(area.final), gs(area.final));
    put(r, cols.rem, area.remarks, area.remarks === "Failed" ? S.fail : S.cell);
    sh.heights.set(r, 17);
    r++;
    for (const comp of area.components ?? []) {
      put(r, cols.area, `      ${comp.name}`, { ...S.name, font: { size: 9, italic: true } });
      comp.terms.forEach((v, i) => put(r, cols.t[i], g(v), { ...gs(v), font: { size: 9 } }));
      put(r, cols.fin, g(comp.final), { ...gs(comp.final), font: { size: 9 } });
      put(r, cols.rem, "", S.cell);
      sh.heights.set(r, 15);
      r++;
    }
  }
  put(r, cols.area, "General Average", { ...S.head, align: { h: "left", v: "center" } });
  for (const tc of cols.t) put(r, tc, "", S.head);
  put(r, cols.fin, g(row.generalAverage), { ...S.head, font: { bold: true, size: 11 } });
  put(r, cols.rem, row.generalAverage === null ? "" : row.generalAverage >= PASSING ? "Passed" : "Failed", S.head);
  sh.heights.set(r, 18);
  r += 2;
  put(r, [LEFT, LEFT + 4], "Descriptors", S.head);
  put(r, [LEFT + 5, LEFT + 8], "Grading Scale", S.head);
  put(r, [LEFT + 9, LEFT + 12], "Remarks", S.head);
  r++;
  for (const desc of DESCRIPTORS) {
    put(r, [LEFT, LEFT + 4], desc.label, S.name);
    put(r, [LEFT + 5, LEFT + 8], desc.range, S.cell);
    put(r, [LEFT + 9, LEFT + 12], desc.min >= PASSING ? "Passed" : "Failed", S.cell);
    r++;
  }

  // ---------- Page 2, right: observed values ----------
  r = top;
  sh.set(r, RIGHT, "REPORT ON LEARNER'S OBSERVED VALUES", { font: { bold: true, size: 11, color: BLUE }, align: { h: "center" } }).merge(r, RIGHT, r, RIGHT + P - 1);
  r += 2;
  const vc = { cv: [RIGHT, RIGHT], bs: [RIGHT + 1, RIGHT + 6], t: [[RIGHT + 7, RIGHT + 8], [RIGHT + 9, RIGHT + 10], [RIGHT + 11, RIGHT + 12]] };
  sh.set(r, RIGHT, "Core Values", S.head).merge(r, RIGHT, r + 1, RIGHT);
  sh.styleRange(r, RIGHT, r + 1, RIGHT, S.head);
  sh.set(r, vc.bs[0], "Behavior Statements", S.head).merge(r, vc.bs[0], r + 1, vc.bs[1]);
  sh.styleRange(r, vc.bs[0], r + 1, vc.bs[1], S.head);
  sh.set(r, vc.t[0][0], "Term", S.head).merge(r, vc.t[0][0], r, vc.t[2][1]);
  sh.styleRange(r, vc.t[0][0], r, vc.t[2][1], S.head);
  r++;
  TERM_NUMBERS.forEach((t, i) => put(r, vc.t[i], t, S.head));
  r++;
  const marks = d.values?.[l.id] ?? {};
  for (const st of VALUE_STATEMENTS) {
    if (st.first) {
      sh.set(r, RIGHT, st.value, { ...S.name, font: { bold: true, size: 9 }, align: { h: "left", v: "center", wrap: true } }).merge(r, RIGHT, r + st.rows - 1, RIGHT);
      sh.styleRange(r, RIGHT, r + st.rows - 1, RIGHT, S.name);
    }
    put(r, vc.bs, st.text, { ...S.name, font: { size: 8 }, align: { h: "left", v: "center", wrap: true } });
    TERM_NUMBERS.forEach((t, i) => put(r, vc.t[i], marks[t]?.[st.key] ?? "", S.cell));
    sh.heights.set(r, 30);
    r++;
  }
  r++;
  put(r, [RIGHT, RIGHT + 3], "Marking", S.head);
  put(r, [RIGHT + 4, RIGHT + 12], "Non-numerical Rating", S.head);
  r++;
  for (const m of MARKINGS) {
    put(r, [RIGHT, RIGHT + 3], m.code, S.cell);
    put(r, [RIGHT + 4, RIGHT + 12], m.label, S.name);
    r++;
  }
}

// =====================================================================
// File names and downloads
// =====================================================================

const classPart = (cls) => fileSafe(`${cls.grade_level} ${cls.section}`);
export const classRecordFileName = (cls, subject) => `Class Record - ${fileSafe(subject.name)} - ${classPart(cls)} - SY ${syText(cls)}.xlsx`;
export const sf2FileName = (cls, month) => `SF2 - ${classPart(cls)} - ${month.label}.xlsx`;
export const sf9FileName = (cls, learner) =>
  learner ? `SF9 - ${fileSafe(learnerName(learner))} - ${classPart(cls)}.xlsx` : `SF9 - ${classPart(cls)} - SY ${syText(cls)}.xlsx`;

export async function downloadClassRecord(cls, subjectId) {
  const subject = cls.data.subjects.find((s) => s.id === subjectId);
  download(await buildClassRecordWorkbook(cls, subjectId).toBlob(), classRecordFileName(cls, subject));
}
export async function downloadSF2(cls, monthKey) {
  const month = schoolMonths(cls).find((m) => m.key === monthKey);
  download(await buildSF2Workbook(cls, monthKey).toBlob(), sf2FileName(cls, month));
}
export async function downloadSF9(cls, learner = null) {
  download(await buildSF9Workbook(cls, learner ? [learner.id] : null).toBlob(), sf9FileName(cls, learner));
}
