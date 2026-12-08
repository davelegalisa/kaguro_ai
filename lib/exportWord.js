// Builds Word (.docx) files in the browser: test paper, answer key + TOS, and ILAW lesson plan.
import {
  AlignmentType,
  BorderStyle,
  Document,
  LevelFormat,
  Packer,
  PageBreak,
  Paragraph,
  ShadingType,
  Tab,
  TabStopType,
  Table,
  TableBorders,
  TableCell,
  TableRow,
  TextRun,
  UnderlineType,
  VerticalAlign,
  WidthType,
} from "docx";
import {
  LETTERS,
  ROMAN,
  answerKeyText,
  matchingChoices,
  itemList,
  numberedItems,
  tableOfSpecifications,
  tosSubtitle,
} from "./assessment";
import { BLOOM_LEVELS, questionTypeLabel } from "./options";
import { stripListMarker } from "./listText";

const FONT = "Arial";
const MARGIN = 720; // 0.5 inch (narrow). 1440 = 1 inch
const A4 = { width: 11906, height: 16838 };
const CONTENT_WIDTH = A4.width - MARGIN * 2; // 10466 twips

const LABELS = {
  English: { name: "Name", section: "Grade & Section", score: "Score", date: "Date", test: "Test" },
  Filipino: { name: "Pangalan", section: "Baitang at Seksiyon", score: "Iskor", date: "Petsa", test: "Pagsusulit" },
  Waray: { name: "Ngaran", section: "Grado ngan Seksyon", score: "Iskor", date: "Petsa", test: "Test" },
};

const FILIPINO_TYPES = {
  multiple_choice: "Maramihang Pagpipilian",
  true_or_false: "Tama o Mali",
  identification: "Pagtukoy",
  matching: "Pagtutugma",
  essay: "Sanaysay",
};

// ---------- small builders ----------
const run = (text, o = {}) =>
  new TextRun({ text: String(text ?? ""), font: FONT, size: o.size ?? 22, bold: o.bold, italics: o.italics, color: o.color });

function para(content, o = {}) {
  return new Paragraph({
    alignment: o.align,
    spacing: { before: o.before ?? 0, after: o.after ?? 80 },
    indent: o.indent ? { left: o.indent } : undefined,
    keepNext: o.keepNext,
    numbering: o.bullet ? { reference: "bullets", level: 0 } : undefined,
    children: Array.isArray(content) ? content : [run(content, o)],
  });
}

const center = (text, o = {}) => para(text, { ...o, align: AlignmentType.CENTER });
const heading = (text) => para(text, { bold: true, size: 24, before: 200, after: 100, keepNext: true });
const pageBreak = () => new Paragraph({ children: [new PageBreak()] });

// An underlined blank that stretches to a tab stop, so lines stay neat in any language.
const blank = () => new TextRun({ children: [new Tab()], font: FONT, size: 22, underline: { type: UnderlineType.SINGLE } });

// "Name: ________   Grade & Section: ________" — each blank ends at a fraction of the line width.
function fillInLine(fields, after = 120) {
  const children = [];
  fields.forEach(([label], i) => children.push(run(`${i ? "   " : ""}${label}: `), blank()));
  return new Paragraph({
    spacing: { after },
    tabStops: fields.map(([, end], i) => ({
      type: i === fields.length - 1 ? TabStopType.RIGHT : TabStopType.LEFT,
      position: Math.round(end * CONTENT_WIDTH),
    })),
    children,
  });
}

// One empty writing line for essay answers.
const writingLine = () =>
  new Paragraph({
    indent: { left: 360 },
    spacing: { before: 160, after: 0 },
    tabStops: [{ type: TabStopType.RIGHT, position: CONTENT_WIDTH }],
    children: [blank()],
  });

// A table whose column widths are fractions of the page width, e.g. [0.2, 0.8].
function table(rows, fractions, { headerRow = true, borders = true } = {}) {
  const widths = fractions.map((f) => Math.round(f * CONTENT_WIDTH));
  widths[widths.length - 1] += CONTENT_WIDTH - widths.reduce((a, b) => a + b, 0);
  return new Table({
    width: { size: CONTENT_WIDTH, type: WidthType.DXA },
    columnWidths: widths,
    borders: borders ? undefined : TableBorders.NONE,
    rows: rows.map(
      (cells, r) =>
        new TableRow({
          tableHeader: headerRow && r === 0,
          children: cells.map(
            (cell, c) =>
              new TableCell({
                width: { size: widths[c], type: WidthType.DXA },
                margins: { top: 60, bottom: 60, left: 100, right: 100 },
                shading: headerRow && r === 0 ? { type: ShadingType.CLEAR, color: "auto", fill: "E6F0EC" } : undefined,
                children: (Array.isArray(cell) ? cell : [cell]).map((x) =>
                  x instanceof Paragraph ? x : para(x, { size: 20, after: 0, bold: headerRow && r === 0 })
                ),
              })
          ),
        })
    ),
  });
}

function schoolHeader(profile) {
  return [
    center("Republic of the Philippines", { size: 20, after: 0 }),
    center("Department of Education", { bold: true, size: 26, after: 0 }),
    profile?.region && center(profile.region, { size: 20, after: 0 }),
    profile?.division && center(profile.division, { size: 20, after: 0 }),
    profile?.school_name && center(profile.school_name.toUpperCase(), { bold: true, size: 22, after: 0 }),
    new Paragraph({
      border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: "1F5F4A", space: 4 } },
      spacing: { after: 200 },
      children: [],
    }),
  ].filter(Boolean);
}

function signatures(profile) {
  return [
    para("", { after: 300 }),
    table(
      [
        [
          [para("Prepared by:", { size: 20 }), para(""), para(profile?.full_name || "_________________________", { bold: true, size: 20, after: 0 }), para("Teacher", { size: 20 })],
          [para("Noted:", { size: 20 }), para(""), para(profile?.school_head || "_________________________", { bold: true, size: 20, after: 0 }), para("School Head", { size: 20 })],
        ],
      ],
      [0.5, 0.5],
      { headerRow: false, borders: false }
    ),
  ];
}

function makeDocument(children) {
  return new Document({
    creator: "KaGuro AI",
    styles: { default: { document: { run: { font: FONT, size: 22 } } } },
    numbering: {
      config: [
        {
          reference: "bullets",
          levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT,
            style: { paragraph: { indent: { left: 540, hanging: 270 } } } }],
        },
      ],
    },
    sections: [{ properties: { page: { size: A4, margin: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN } } }, children }],
  });
}

async function download(doc, fileName) {
  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function safeFileName(text) {
  return String(text || "KaGuro").replace(/[^\p{L}\p{N} _-]+/gu, "").trim().slice(0, 80) || "KaGuro";
}

// ---------- 1. Test paper ----------
export function buildTestPaper(content, input, profile) {
  const labels = LABELS[input.language] ?? LABELS.English;
  const children = [
    ...schoolHeader(profile),
    center(content.title.toUpperCase(), { bold: true, size: 26, after: 0 }),
    center(`${input.subject} · ${input.gradeLevel} · ${input.term}`, { size: 20, after: 200 }),
    fillInLine([[labels.name, 0.6], [labels.section, 1]]),
    fillInLine([[labels.score, 0.3], [labels.date, 0.6]], 200),
  ];

  let number = 0;
  content.sections.forEach((section, s) => {
    const typeName = input.language === "Filipino" ? FILIPINO_TYPES[section.type] : questionTypeLabel(section.type);
    children.push(heading(`${labels.test} ${ROMAN[s]}. ${typeName}`));
    children.push(para(section.instructions, { italics: true, after: 120 }));

    if (section.type === "matching") {
      const columnB = matchingChoices(section);
      const columnA = section.questions.map((q) => para(`_____ ${++number}. ${stripListMarker(q.question)}`, { size: 20, after: 60 }));
      const columnBParas = columnB.map((term, k) => para(`${LETTERS[k]}. ${term}`, { size: 20, after: 60 }));
      children.push(table([["Column A", "Column B"], [columnA, columnBParas]], [0.62, 0.38]));
      return;
    }

    section.questions.forEach((q) => {
      number += 1;
      if (section.type === "multiple_choice") {
        children.push(para(`_____ ${number}. ${stripListMarker(q.question)}`, { keepNext: true, after: 40 }));
        q.choices.forEach((choice, k) => children.push(para(`${LETTERS[k]}. ${choice}`, { indent: 900, after: 20 })));
        children.push(para("", { after: 60 }));
      } else if (section.type === "identification") {
        children.push(para(`________________ ${number}. ${stripListMarker(q.question)}`, { after: 100 }));
      } else if (section.type === "true_or_false") {
        children.push(para(`_____ ${number}. ${stripListMarker(q.question)}`, { after: 100 }));
      } else {
        children.push(para(`${number}. ${stripListMarker(q.question)}`, { keepNext: true }));
        for (let line = 0; line < 4; line++) children.push(writingLine());
      }
    });
  });

  return makeDocument(children);
}

// ---------- 2. Answer key + Table of Specifications ----------
const TOS_LINE = { style: BorderStyle.SINGLE, size: 4, color: "000000" };
const TOS_COLUMNS = [0.28, 0.09, 0.08, 0.17, 0.13, 0.13, 0.12];

// One TOS cell. `lines` is a list of text lines, or of [text, options] pairs.
function tosCell(lines, width, { fill, bold, color, align = AlignmentType.CENTER } = {}) {
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    verticalAlign: VerticalAlign.CENTER,
    margins: { top: 70, bottom: 70, left: 90, right: 90 },
    shading: fill ? { type: ShadingType.CLEAR, color: "auto", fill } : undefined,
    children: lines.map((line) => {
      const [text, o = {}] = Array.isArray(line) ? line : [line];
      return new Paragraph({
        alignment: align,
        spacing: { before: 0, after: 0, line: 264 },
        children: [run(text, { size: 20, bold: o.bold ?? bold, color })],
      });
    }),
  });
}

// The Table of Specifications in the DepEd layout: competencies × cognitive levels.
function tosSection(content, input) {
  const tos = tableOfSpecifications(content, input);
  const widths = TOS_COLUMNS.map((f) => Math.round(f * CONTENT_WIDTH));
  widths[widths.length - 1] += CONTENT_WIDTH - widths.reduce((a, b) => a + b, 0);
  const header = { bold: true };
  const group = (numbers) => (numbers.length ? [String(numbers.length), itemList(numbers)] : ["\u2014"]);

  const rows = [
    new TableRow({
      tableHeader: true,
      children: [
        tosCell(["Learning Competencies"], widths[0], header),
        tosCell(["Weight", "(%)"], widths[1], header),
        tosCell(["No. of", "Items"], widths[2], header),
        ...tos.headers.map((h, g) => tosCell([h.label, `(${h.target})`], widths[3 + g], header)),
        tosCell(["Item", "Placement"], widths[6], header),
      ],
    }),
    ...tos.rows.map(
      (row) =>
        new TableRow({
          cantSplit: true,
          children: [
            // keep numbers like "1 000 000" on one line
            tosCell([`${row.number}. ${row.competency.replace(/(\d) (?=\d{3}\b)/g, "$1\u00A0")}`], widths[0], { align: AlignmentType.LEFT }),
            tosCell([row.weight], widths[1]),
            tosCell([String(row.count)], widths[2], { bold: true }),
            ...row.groups.map((numbers, g) => tosCell(group(numbers), widths[3 + g])),
            tosCell([row.placement || "\u2014"], widths[6], { bold: true }),
          ],
        })
    ),
    new TableRow({
      cantSplit: true,
      children: [
        tosCell(["TOTAL"], widths[0], { bold: true }),
        tosCell(["100%"], widths[1], { bold: true }),
        tosCell([String(tos.total)], widths[2], { bold: true }),
        ...tos.totals.map((t, g) =>
          tosCell([`${t.count} ${t.count === 1 ? "item" : "items"}`, `(${t.percent})`], widths[3 + g], { bold: true })
        ),
        tosCell([tos.placement || "\u2014"], widths[6], { bold: true }),
      ],
    }),
  ];

  return [
    center("TABLE OF SPECIFICATIONS (TOS)", { bold: true, size: 32, after: 40 }),
    center(tosSubtitle(content, input), { bold: true, size: 22, after: 200 }),
    new Table({
      width: { size: CONTENT_WIDTH, type: WidthType.DXA },
      columnWidths: widths,
      borders: { top: TOS_LINE, bottom: TOS_LINE, left: TOS_LINE, right: TOS_LINE, insideHorizontal: TOS_LINE, insideVertical: TOS_LINE },
      rows,
    }),
  ];
}

export function buildAnswerKey(content, input, profile) {
  const items = numberedItems(content);
  const children = [
    ...schoolHeader(profile),
    center("ANSWER KEY", { bold: true, size: 26, after: 0 }),
    center(content.title, { size: 22, after: 200 }),
    table(
      [["No.", "Answer", "Explanation"], ...items.map((i) => [String(i.number), answerKeyText(i.section, i.question), i.question.explanation])],
      [0.08, 0.4, 0.52]
    ),
    pageBreak(),
    ...schoolHeader(profile),
    ...tosSection(content, input),
    ...signatures(profile),
  ];
  return makeDocument(children);
}

// The TOS on its own, for submitting to the school head.
export function buildTos(content, input, profile) {
  return makeDocument([...schoolHeader(profile), ...tosSection(content, input), ...signatures(profile)]);
}

// ---------- 3. ILAW lesson plan ----------
export function buildLessonPlan(content, input, profile) {
  const lp = content;
  const totalMinutes = lp.learningExperiences.reduce((sum, x) => sum + (Number(x.minutes) || 0), 0);
  const numbered = (list) => list.map((text, i) => para(`${i + 1}. ${stripListMarker(text)}`, { indent: 360, after: 40 }));
  const bullets = (list) => list.map((text) => para(stripListMarker(text), { bullet: true, after: 40 }));
  const labeled = (label, text) => para([run(`${label}: `, { bold: true }), run(text)], { after: 100 });

  const children = [
    ...schoolHeader(profile),
    center(`ILAW LESSON PLAN IN ${input.subject.toUpperCase()}`, { bold: true, size: 26, after: 0 }),
    center(`${input.gradeLevel} · ${input.term}${input.week ? `, Week ${input.week}` : ""}`, { size: 20, after: 200 }),
    table(
      [
        ["Lesson title", lp.lessonTitle],
        ["Learning area / Grade", `${input.subject} · ${input.gradeLevel}`],
        ["Duration", `${totalMinutes} minutes`],
        ["Teacher", profile?.full_name || ""],
        ["Content standard", lp.contentStandard],
        ["Performance standard", lp.performanceStandard],
        ["Learning competency", lp.learningCompetency + (input.competencyCode ? ` (${input.competencyCode})` : "")],
      ],
      [0.25, 0.75],
      { headerRow: false }
    ),

    heading("I. INTENTIONS"),
    para("Learning objectives", { bold: true, after: 40 }),
    ...numbered(lp.intentions.learningObjectives),
    labeled("Key concepts", lp.intentions.keyConcepts),
    para("Materials", { bold: true, after: 40 }),
    ...bullets(lp.intentions.materials),

    heading("L. LEARNING EXPERIENCES"),
    table(
      [["Phase (minutes)", "Teacher", "Learners"], ...lp.learningExperiences.map((x) => [`${x.phase} (${x.minutes} min)`, x.teacherActions, x.learnerActions])],
      [0.22, 0.39, 0.39]
    ),

    heading("A. ASSESSING LEARNING"),
    labeled("Method", lp.assessingLearning.method),
    ...numbered(lp.assessingLearning.items),
    labeled("Success criteria", lp.assessingLearning.successCriteria),

    heading("W. WAYS FORWARD"),
    labeled("Remediation", lp.waysForward.remediation),
    labeled("Enrichment", lp.waysForward.enrichment),
    labeled("Teacher's reflection", lp.waysForward.reflection),

    heading("DIFFERENTIATION AND INCLUSION"),
    para(lp.differentiation),
    heading("LOCALIZED EXAMPLES"),
    ...bullets(lp.localizedExamples),

    heading("DECLARATION OF AI USE"),
    para(
      `In line with DepEd Order No. 003, s. 2026, I declare that KaGuro AI (powered by Google Gemini) was used to draft parts of this lesson plan. I reviewed, revised, and validated all content and take full responsibility for its use in my class.`,
      { size: 20 }
    ),
    ...signatures(profile),
  ];
  return makeDocument(children);
}

// ---------- 4. Unpacked learning competency ----------
export function buildUnpacking(content, input, profile) {
  const u = content;
  const bullets = (list) => (list.length ? list : [""]).map((text) => para(stripListMarker(text), { bullet: true, size: 20, after: 40 }));
  const total = u.dailyObjectives.length || 1;
  const bloomRows = BLOOM_LEVELS.map((level) => {
    const count = u.dailyObjectives.filter((o) => o.bloomLevel === level).length;
    return [level, String(count), `${Math.round((count / total) * 1000) / 10}%`];
  }).filter((row) => row[1] !== "0");

  const children = [
    ...schoolHeader(profile),
    center("UNPACKED LEARNING COMPETENCY", { bold: true, size: 26, after: 0 }),
    center(`${input.subject} · ${input.gradeLevel} · ${input.term}${input.week ? `, Week ${input.week}` : ""}`, { size: 20, after: 200 }),
    table(
      [
        ["Title", u.title],
        ["Learning area / Grade", `${input.subject} · ${input.gradeLevel}`],
        ["Learning competency", u.learningCompetency + (input.competencyCode ? ` (${input.competencyCode})` : "")],
        ["Number of days", String(input.days ?? new Set(u.dailyObjectives.map((o) => o.day)).size)],
      ],
      [0.25, 0.75],
      { headerRow: false }
    ),

    heading("KNOWLEDGE, SKILLS, AND ATTITUDES"),
    table([["Knowledge", "Skills", "Attitudes"], [bullets(u.knowledge), bullets(u.skills), bullets(u.attitudes)]], [0.34, 0.33, 0.33]),

    heading("DAILY LEARNING OBJECTIVES"),
    table(
      [
        ["Day", "Learning objective", "Domain", "Bloom's level", "Content", "Quick check"],
        ...u.dailyObjectives.map((o) => [String(o.day), o.objective, o.domain, o.bloomLevel, o.content, o.assessment]),
      ],
      [0.07, 0.27, 0.13, 0.15, 0.17, 0.21]
    ),

    heading("OBJECTIVES BY BLOOM'S LEVEL"),
    table([["Cognitive level (Bloom's)", "No. of objectives", "Percentage"], ...bloomRows, ["TOTAL", String(u.dailyObjectives.length), "100%"]], [0.5, 0.25, 0.25]),
    ...signatures(profile),
  ];
  return makeDocument(children);
}

// ---------- download buttons call these ----------
export async function downloadTestPaper(content, input, profile) {
  await download(buildTestPaper(content, input, profile), `${safeFileName(content.title)} - Test Paper.docx`);
}
export async function downloadAnswerKey(content, input, profile) {
  await download(buildAnswerKey(content, input, profile), `${safeFileName(content.title)} - Answer Key and TOS.docx`);
}
export async function downloadTos(content, input, profile) {
  await download(buildTos(content, input, profile), `${safeFileName(content.title)} - TOS.docx`);
}
export async function downloadUnpacking(content, input, profile) {
  await download(buildUnpacking(content, input, profile), `${safeFileName(content.title)} - Unpacked Competency.docx`);
}
export async function downloadLessonPlan(content, input, profile) {
  await download(buildLessonPlan(content, input, profile), `${safeFileName(content.lessonTitle)} - ILAW Lesson Plan.docx`);
}
