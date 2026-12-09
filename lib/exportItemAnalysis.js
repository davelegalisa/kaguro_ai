// Builds the Item Analysis and MPS report as an Excel file.
// Layout follows the usual DepEd division template: school header, test details,
// item-by-item table, summary (mean, MPS, mastery level), least learned items,
// the mastery and difficulty scales, and signatures. Cells use formulas,
// so changing a count in Excel updates the results.
import { Workbook, ref } from "./xlsx";
import { analyze, DIFFICULTY_LEVELS, LEAST_LEARNED_BELOW, MASTERY_LEVELS, listNumbers } from "./itemAnalysis";

const BLUE = "0038A8";
const HEAD_FILL = "E8EEFB";
const SOFT_FILL = "F5F7FC";
const RED = "CE1126";
const COLS = 9;

const center = { h: "center", v: "center", wrap: true };
const left = { h: "left", v: "center", wrap: true };
const S = {
  plain: { align: { h: "center" } },
  bold: { font: { bold: true }, align: { h: "center" } },
  school: { font: { bold: true, size: 12 }, align: { h: "center" } },
  title: { font: { bold: true, size: 14, color: BLUE }, align: { h: "center", v: "center" } },
  subtitle: { font: { bold: true, size: 12 }, align: { h: "center", v: "center", wrap: true } },
  label: { font: { bold: true }, align: { h: "left", v: "center" } },
  value: { align: { h: "left", v: "center" }, border: { bottom: "thin" } },
  valueNum: { align: { h: "center", v: "center" }, border: { bottom: "thin" } },
  head: { font: { bold: true, size: 10 }, fill: HEAD_FILL, border: "thin", align: center },
  cell: { border: "thin", align: center },
  cellOneLine: { border: "thin", align: { h: "center", v: "center" } },
  cellLeft: { border: "thin", align: left },
  num2: { border: "thin", align: center, numFmt: "0.00" },
  red: { border: "thin", align: { h: "center", v: "center" }, font: { bold: true, color: RED } },
  total: { font: { bold: true }, fill: SOFT_FILL, border: "thin", align: center },
  total2: { font: { bold: true }, fill: SOFT_FILL, border: "thin", align: center, numFmt: "0.00" },
  section: { font: { bold: true, size: 12, color: BLUE }, align: { h: "left", v: "center" } },
  sumLabel: { font: { bold: true }, border: "thin", fill: SOFT_FILL, align: left },
  sumValue: { font: { bold: true }, border: "thin", align: center, numFmt: "0.00" },
  sumInt: { font: { bold: true }, border: "thin", align: center },
  sumPct: { font: { bold: true, size: 12, color: BLUE }, border: "thin", align: center, numFmt: '0.00"%"' },
  sumText: { font: { bold: true }, border: "thin", align: left },
  note: { font: { italic: true, size: 9 }, align: { h: "left", v: "top", wrap: true } },
  sigLabel: { align: { h: "left" } },
  sigName: { font: { bold: true, underline: true }, align: { h: "center" } },
  sigRole: { align: { h: "center" } },
};

const masteryFormula = (c) =>
  MASTERY_LEVELS.slice(0, -1).reduceRight(
    (rest, l) => `IF(${c}>=${l.min},"${l.label}",${rest})`,
    `"${MASTERY_LEVELS.at(-1).label}"`
  );
const difficultyFormula = (c) =>
  DIFFICULTY_LEVELS.slice(0, -1).reduceRight(
    (rest, l) => `IF(${c}>=${l.min},"${l.label}",${rest})`,
    `"${DIFFICULTY_LEVELS.at(-1).label}"`
  );

export function buildItemAnalysisWorkbook(report) {
  const a = analyze(report);
  const book = new Workbook({ title: `Item Analysis and MPS – ${report.exam}` });
  const sh = book.addSheet("Item Analysis and MPS");
  sh.widths = [7, 12, 12, 12, 10, 19, 28, 10, 13];
  sh.footer = "&L&8Item Analysis and MPS · Made with KaGuro AI&R&8Page &P of &N";

  let r = 1;
  const line = (text, style, height) => {
    sh.set(r, 1, text, style).merge(r, 1, r, COLS);
    if (height) sh.heights.set(r, height);
    r++;
  };

  // ---------- School header ----------
  line("Republic of the Philippines", S.plain);
  line("Department of Education", S.bold);
  if (report.region?.trim()) line(report.region.trim(), S.plain);
  if (report.division?.trim()) line(report.division.trim(), S.plain);
  if (report.district?.trim()) line(report.district.trim(), S.plain);
  if (report.school?.trim()) line(report.school.trim().toUpperCase(), S.school);
  r++;
  line("ITEM ANALYSIS AND MEAN PERCENTAGE SCORE (MPS)", S.title, 22);
  line(report.exam.trim(), S.subtitle, 18);
  r++;

  // ---------- Test details ----------
  const detail = (labelText, value, col, labelSpan, valueSpan, style = S.value) => {
    sh.set(r, col, labelText, S.label).merge(r, col, r, col + labelSpan - 1);
    sh.set(r, col + labelSpan, value, style).merge(r, col + labelSpan, r, col + labelSpan + valueSpan - 1);
    sh.styleRange(r, col + labelSpan, r, col + labelSpan + valueSpan - 1, style);
  };
  detail("Grade and Section:", [report.grade_level, report.section?.trim()].filter(Boolean).join(" – "), 1, 2, 3);
  detail("Subject:", report.subject?.trim() || "", 6, 1, 3);
  r++;
  detail("Term:", report.term || "", 1, 2, 3);
  detail("School Year:", report.school_year || "", 6, 1, 3);
  r++;
  detail("Teacher:", report.prepared_by?.trim() || "", 1, 2, 3);
  detail("No. of Items:", a.itemCount, 6, 1, 1, S.valueNum);
  const itemsCell = ref(r, 7);
  r++;
  sh.set(r, 1, "Learners Who Took the Test:", S.label).merge(r, 1, r, 3);
  sh.set(r, 4, "Boys:", { ...S.label, align: { h: "right" } });
  sh.set(r, 5, a.boys, S.valueNum);
  sh.set(r, 6, "Girls:", { ...S.label, align: { h: "right" } });
  sh.set(r, 7, a.girls, S.valueNum);
  sh.set(r, 8, "Total:", { ...S.label, align: { h: "right" } });
  sh.set(r, 9, a.learners, { ...S.valueNum, font: { bold: true } }, `${ref(r, 5)}+${ref(r, 7)}`);
  const learnersCell = `$${ref(r, 9).replace(/(\d+)/, "$$$1")}`;
  r += 2;

  // ---------- Item table ----------
  [
    "Item No.",
    "No. of Learners Who Got It Right",
    "No. of Learners Who Got It Wrong",
    "Percentage of Correct Responses (%)",
    "Difficulty Index (p)",
    "Difficulty",
    "Mastery Level",
    "Rank (1 = least learned)",
    "Remarks",
  ].forEach((h, i) => sh.set(r, i + 1, h, S.head));
  sh.heights.set(r, 48);
  r++;
  const first = r;
  const last = r + a.itemCount - 1;
  const pctRange = `$D$${first}:$D$${last}`;
  for (const it of a.items) {
    const B = ref(r, 2), D = ref(r, 4), E = ref(r, 5);
    sh.set(r, 1, it.number, S.cell);
    sh.set(r, 2, it.right, S.cell);
    sh.set(r, 3, it.wrong, S.cell, `${learnersCell}-${B}`);
    sh.set(r, 4, it.percent, S.num2, `ROUND(${B}/${learnersCell}*100,2)`);
    sh.set(r, 5, it.p, S.num2, `ROUND(${B}/${learnersCell},2)`);
    sh.set(r, 6, it.difficulty, S.cellOneLine, difficultyFormula(E));
    sh.set(r, 7, it.mastery.label, S.cellOneLine, masteryFormula(D));
    sh.set(r, 8, it.rank, S.cell, `RANK(${D},${pctRange},1)`);
    sh.set(r, 9, it.leastLearned ? "Least Learned" : "Learned", it.leastLearned ? S.red : S.cell,
      `IF(${D}<${LEAST_LEARNED_BELOW},"Least Learned","Learned")`);
    r++;
  }
  // Totals
  sh.set(r, 1, "Total", S.total);
  sh.set(r, 2, a.totalRight, S.total, `SUM(B${first}:B${last})`);
  sh.set(r, 3, a.learners * a.itemCount - a.totalRight, S.total, `SUM(C${first}:C${last})`);
  sh.set(r, 4, a.mps, S.total2, `ROUND(SUM(B${first}:B${last})/(${learnersCell}*${itemsCell})*100,2)`);
  sh.set(r, 5, "← MPS", { ...S.total, font: { bold: true, size: 9 } }).merge(r, 5, r, 6);
  sh.styleRange(r, 5, r, 9, S.total);
  r += 2;

  // ---------- Summary ----------
  sh.set(r, 1, "SUMMARY OF RESULTS", S.section).merge(r, 1, r, COLS);
  r++;
  const sum = (labelText, value, style, formula) => {
    sh.set(r, 1, labelText, S.sumLabel).merge(r, 1, r, 5);
    sh.styleRange(r, 1, r, 5, S.sumLabel);
    sh.set(r, 6, value, style, formula).merge(r, 6, r, COLS);
    sh.styleRange(r, 6, r, COLS, style);
    sh.heights.set(r, 18);
    r++;
  };
  const totalFormula = `SUM(B${first}:B${last})`;
  sum("Number of learners who took the test", a.learners, S.sumInt, `${learnersCell}`);
  sum("Number of items", a.itemCount, S.sumInt, itemsCell);
  sum("Total number of correct responses", a.totalRight, S.sumInt, totalFormula);
  sum("Mean score (total correct ÷ number of learners)", a.mean, S.sumValue, `ROUND(${totalFormula}/${learnersCell},2)`);
  const mpsRow = r;
  sum("Mean Percentage Score (MPS)", a.mps, S.sumPct,
    `ROUND(${totalFormula}/(${learnersCell}*${itemsCell})*100,2)`);
  sum("Mastery level", `${a.mastery.label} (${a.mastery.code})`, S.sumText,
    `${masteryFormula(ref(mpsRow, 6))}&" ("&${codeFormula(ref(mpsRow, 6))}&")"`);
  sum(
    `Least learned items (below ${LEAST_LEARNED_BELOW}% correct)`,
    a.leastLearned.length ? listNumbers(a.leastLearned.map((i) => i.number).sort((x, y) => x - y)) : "None",
    { ...S.sumText, font: { bold: true, color: a.leastLearned.length ? RED : "000000" } }
  );
  r++;

  // ---------- Least learned items ----------
  if (a.leastLearned.length) {
    sh.set(r, 1, "LEAST LEARNED ITEMS (for reteaching and remediation)", S.section).merge(r, 1, r, COLS);
    r++;
    ["Rank", "Item No.", "Learners Who Got It Right", "% Correct", "Mastery Level"].forEach((h, i) => {
      const spans = [[1, 1], [2, 2], [3, 4], [5, 5], [6, 9]][i];
      sh.set(r, spans[0], h, S.head).merge(r, spans[0], r, spans[1]);
      sh.styleRange(r, spans[0], r, spans[1], S.head);
    });
    sh.heights.set(r, 30);
    r++;
    for (const it of a.leastLearned) {
      sh.set(r, 1, it.rank, S.cell);
      sh.set(r, 2, it.number, S.cell);
      sh.set(r, 3, `${it.right} of ${a.learners}`, S.cell).merge(r, 3, r, 4);
      sh.styleRange(r, 3, r, 4, S.cell);
      sh.set(r, 5, it.percent, S.num2);
      sh.set(r, 6, it.mastery.label, S.cellLeft).merge(r, 6, r, 9);
      sh.styleRange(r, 6, r, 9, S.cellLeft);
      r++;
    }
    r++;
  }

  // ---------- Items per difficulty ----------
  const diffCol = `$F$${first}:$F$${last}`;
  sh.set(r, 1, "ITEMS BY DIFFICULTY", S.section).merge(r, 1, r, COLS);
  r++;
  [["Difficulty", 1, 2], ["Difficulty Index (p)", 3, 4], ["No. of Items", 5, 5], ["Item Numbers", 6, 9]].forEach(([h, c1, c2]) => {
    sh.set(r, c1, h, S.head).merge(r, c1, r, c2);
    sh.styleRange(r, c1, r, c2, S.head);
  });
  r++;
  for (const level of a.byDifficulty) {
    sh.set(r, 1, level.label, S.cellLeft).merge(r, 1, r, 2);
    sh.styleRange(r, 1, r, 2, S.cellLeft);
    sh.set(r, 3, level.range, S.cell).merge(r, 3, r, 4);
    sh.styleRange(r, 3, r, 4, S.cell);
    sh.set(r, 5, level.items.length, S.cell, `COUNTIF(${diffCol},"${level.label}")`);
    sh.set(r, 6, level.items.length ? listNumbers(level.items) : "—", S.cellLeft).merge(r, 6, r, 9);
    sh.styleRange(r, 6, r, 9, S.cellLeft);
    r++;
  }
  r++;

  // ---------- Mastery level scale ----------
  const masteryCol = `$G$${first}:$G$${last}`;
  sh.set(r, 1, "MASTERY LEVEL SCALE (DepEd)", S.section).merge(r, 1, r, COLS);
  r++;
  [["MPS / % Correct", 1, 2], ["Mastery Level", 3, 6], ["Code", 7, 7], ["No. of Items", 8, 9]].forEach(([h, c1, c2]) => {
    sh.set(r, c1, h, S.head).merge(r, c1, r, c2);
    sh.styleRange(r, c1, r, c2, S.head);
  });
  r++;
  for (const level of a.byMastery) {
    const here = level.code === a.mastery.code;
    const st = here ? { ...S.cell, fill: HEAD_FILL, font: { bold: true } } : S.cell;
    const stLeft = here ? { ...S.cellLeft, fill: HEAD_FILL, font: { bold: true } } : S.cellLeft;
    sh.set(r, 1, level.range, st).merge(r, 1, r, 2);
    sh.styleRange(r, 1, r, 2, st);
    sh.set(r, 3, here ? `${level.label}  ← class MPS` : level.label, stLeft).merge(r, 3, r, 6);
    sh.styleRange(r, 3, r, 6, stLeft);
    sh.set(r, 7, level.code, st);
    sh.set(r, 8, level.items.length, st, `COUNTIF(${masteryCol},"${level.label}")`).merge(r, 8, r, 9);
    sh.styleRange(r, 8, r, 9, st);
    r++;
  }
  r++;
  sh.set(
    r,
    1,
    `How it is computed: difficulty index (p) = learners who got the item right ÷ learners who took the test. MPS = total correct responses ÷ (learners × items) × 100 (the same as mean score ÷ number of items × 100). ` +
      `Items answered correctly by fewer than ${LEAST_LEARNED_BELOW}% of the learners are marked Least Learned.`,
    S.note
  ).merge(r, 1, r, COLS);
  sh.heights.set(r, 30);
  r += 3;

  // ---------- Signatures ----------
  sh.set(r, 1, "Prepared by:", S.sigLabel).merge(r, 1, r, 3);
  sh.set(r, 6, "Noted by:", S.sigLabel).merge(r, 6, r, 9);
  r += 3;
  sh.set(r, 1, (report.prepared_by || "").trim().toUpperCase() || "________________________", S.sigName).merge(r, 1, r, 4);
  sh.set(r, 6, (report.noted_by || "").trim().toUpperCase() || "________________________", S.sigName).merge(r, 6, r, 9);
  r++;
  sh.set(r, 1, report.position?.trim() || "Teacher", S.sigRole).merge(r, 1, r, 4);
  sh.set(r, 6, "School Head", S.sigRole).merge(r, 6, r, 9);

  return book;
}

function codeFormula(c) {
  return MASTERY_LEVELS.slice(0, -1).reduceRight(
    (rest, l) => `IF(${c}>=${l.min},"${l.code}",${rest})`,
    `"${MASTERY_LEVELS.at(-1).code}"`
  );
}

export function itemAnalysisFileName(report) {
  const parts = ["Item Analysis", report.grade_level, report.section, report.subject, report.exam]
    .map((s) => String(s ?? "").replace(/[^\p{L}\p{N} _.-]+/gu, " ").replace(/\s+/g, " ").trim())
    .filter(Boolean);
  return `${parts.join(" - ").slice(0, 120)}.xlsx`;
}

export async function downloadItemAnalysis(report) {
  const blob = await buildItemAnalysisWorkbook(report).toBlob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = itemAnalysisFileName(report);
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
