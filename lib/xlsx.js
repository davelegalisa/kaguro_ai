// A small Excel (.xlsx) writer: values, formulas, styles, merged cells, column widths,
// and A4 print settings. Enough for KaGuro's reports without a large spreadsheet library.
import JSZip from "jszip";

const esc = (s) =>
  String(s)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export function colName(n) {
  let s = "";
  for (let c = n; c > 0; c = Math.floor((c - 1) / 26)) s = String.fromCharCode(65 + ((c - 1) % 26)) + s;
  return s;
}
export const ref = (row, col) => `${colName(col)}${row}`;

const BORDER_STYLES = ["thin", "medium", "thick", "hair", "dotted", "dashed", "double"];

// Turns style objects into styles.xml entries, reusing identical ones.
class Styles {
  constructor(defaultFont) {
    this.fonts = [JSON.stringify({ ...defaultFont })];
    this.fills = ["none", "gray125"];
    this.borders = ["{}"];
    this.numFmts = [];
    this.xfs = ['{"font":0,"fill":0,"border":0,"numFmt":0}'];
    this.defaultFont = defaultFont;
  }
  add(list, value) {
    const key = typeof value === "string" ? value : JSON.stringify(value);
    let i = list.indexOf(key);
    if (i < 0) i = list.push(key) - 1;
    return i;
  }
  id(style) {
    if (!style) return 0;
    const font = this.add(this.fonts, { ...this.defaultFont, ...style.font });
    const fill = style.fill ? this.add(this.fills, `solid:${style.fill}`) : 0;
    const border = style.border ? this.add(this.borders, normBorder(style.border)) : 0;
    let numFmt = 0;
    if (style.numFmt) numFmt = 164 + this.add(this.numFmts, style.numFmt);
    return this.add(this.xfs, { font, fill, border, numFmt, align: style.align ?? null });
  }
  xml() {
    const fonts = this.fonts.map((k) => {
      const f = JSON.parse(k);
      return `<font>${f.bold ? "<b/>" : ""}${f.italic ? "<i/>" : ""}${f.underline ? '<u/>' : ""}<sz val="${f.size}"/>${
        f.color ? `<color rgb="FF${f.color}"/>` : ""
      }<name val="${esc(f.name)}"/><family val="2"/></font>`;
    });
    const fills = this.fills.map((k) =>
      k.startsWith("solid:")
        ? `<fill><patternFill patternType="solid"><fgColor rgb="FF${k.slice(6)}"/><bgColor indexed="64"/></patternFill></fill>`
        : `<fill><patternFill patternType="${k}"/></fill>`
    );
    const borders = this.borders.map((k) => {
      const b = JSON.parse(k);
      const side = (name) => (b[name] ? `<${name} style="${b[name]}"><color auto="1"/></${name}>` : `<${name}/>`);
      return `<border>${side("left")}${side("right")}${side("top")}${side("bottom")}<diagonal/></border>`;
    });
    const numFmts = this.numFmts.map((code, i) => `<numFmt numFmtId="${164 + i}" formatCode="${esc(code)}"/>`);
    const xfs = this.xfs.map((k) => {
      const x = JSON.parse(k);
      const a = x.align;
      const align = a
        ? `<alignment${a.h ? ` horizontal="${a.h}"` : ""}${a.v ? ` vertical="${a.v}"` : ""}${a.wrap ? ' wrapText="1"' : ""}/>`
        : "";
      return `<xf numFmtId="${x.numFmt}" fontId="${x.font}" fillId="${x.fill}" borderId="${x.border}" xfId="0"${
        x.numFmt ? ' applyNumberFormat="1"' : ""
      }${x.font ? ' applyFont="1"' : ""}${x.fill ? ' applyFill="1"' : ""}${x.border ? ' applyBorder="1"' : ""}${
        align ? ' applyAlignment="1">' + align + "</xf>" : "/>"
      }`;
    });
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${
      numFmts.length ? `<numFmts count="${numFmts.length}">${numFmts.join("")}</numFmts>` : ""
    }<fonts count="${fonts.length}">${fonts.join("")}</fonts><fills count="${fills.length}">${fills.join("")}</fills><borders count="${
      borders.length
    }">${borders.join("")}</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${
      xfs.length
    }">${xfs.join("")}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  }
}

function normBorder(border) {
  if (typeof border === "string") return { left: border, right: border, top: border, bottom: border };
  const out = {};
  for (const side of ["left", "right", "top", "bottom"]) if (BORDER_STYLES.includes(border[side])) out[side] = border[side];
  return out;
}

export class Sheet {
  constructor(name) {
    this.name = name.replace(/[[\]:*?/\\]/g, "").slice(0, 31) || "Sheet1";
    this.cells = new Map(); // "row:col" → { value, formula, style }
    this.merges = [];
    this.widths = [];
    this.heights = new Map();
    this.printTitleRows = null;
    this.footer = "";
    // paperSize: 9 = A4, 5 = Legal (8.5 × 14 in), 14 = Folio / long bond (8.5 × 13 in).
    this.page = { orientation: "portrait", paperSize: 9, fitToWidth: 1, fitToHeight: 0, margins: [0.5, 0.5, 0.5, 0.6] };
    this.rowBreaks = []; // a new printed page starts after each of these rows
    this.freeze = null; // { rows, cols } kept in view while scrolling
    this.showGrid = false;
  }
  // value: string | number | null. formula: Excel formula without "=", value is its cached result.
  set(row, col, value, style, formula) {
    this.cells.set(`${row}:${col}`, { row, col, value, style, formula });
    return this;
  }
  // Fills a rectangle with a style (useful so merged areas get borders on every side).
  styleRange(r1, c1, r2, c2, style) {
    for (let r = r1; r <= r2; r++)
      for (let c = c1; c <= c2; c++) {
        const cell = this.cells.get(`${r}:${c}`);
        if (cell) cell.style = cell.style ?? style;
        else this.set(r, c, null, style);
      }
    return this;
  }
  merge(r1, c1, r2, c2) {
    if (r1 !== r2 || c1 !== c2) this.merges.push(`${ref(r1, c1)}:${ref(r2, c2)}`);
    return this;
  }
  xml(styles) {
    const rows = new Map();
    for (const cell of this.cells.values()) {
      if (!rows.has(cell.row)) rows.set(cell.row, []);
      rows.get(cell.row).push(cell);
    }
    for (const r of this.heights.keys()) if (!rows.has(r)) rows.set(r, []);
    const rowNums = [...rows.keys()].sort((a, b) => a - b);
    const maxCol = Math.max(1, this.widths.length, ...[...this.cells.values()].map((c) => c.col));
    const maxRow = Math.max(1, ...rowNums);

    const data = rowNums
      .map((r) => {
        const cells = rows
          .get(r)
          .sort((a, b) => a.col - b.col)
          .map((c) => {
            const s = styles.id(c.style);
            const at = ` r="${ref(c.row, c.col)}"${s ? ` s="${s}"` : ""}`;
            const isNum = typeof c.value === "number" && Number.isFinite(c.value);
            if (c.formula) {
              const f = `<f>${esc(c.formula)}</f>`;
              if (isNum) return `<c${at}>${f}<v>${c.value}</v></c>`;
              return `<c${at} t="str">${f}<v>${esc(c.value ?? "")}</v></c>`;
            }
            if (isNum) return `<c${at}><v>${c.value}</v></c>`;
            if (c.value === null || c.value === undefined || c.value === "") return `<c${at}/>`;
            return `<c${at} t="inlineStr"><is><t xml:space="preserve">${esc(c.value)}</t></is></c>`;
          })
          .join("");
        const h = this.heights.get(r);
        return `<row r="${r}"${h ? ` ht="${h}" customHeight="1"` : ""}>${cells}</row>`;
      })
      .join("");

    const cols = this.widths.length
      ? `<cols>${this.widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("")}</cols>`
      : "";
    const merges = this.merges.length
      ? `<mergeCells count="${this.merges.length}">${this.merges.map((m) => `<mergeCell ref="${m}"/>`).join("")}</mergeCells>`
      : "";
    const footer = this.footer ? `<headerFooter><oddFooter>${esc(this.footer)}</oddFooter></headerFooter>` : "";
    const breaks = this.rowBreaks.length
      ? `<rowBreaks count="${this.rowBreaks.length}" manualBreakCount="${this.rowBreaks.length}">${this.rowBreaks
          .map((r) => `<brk id="${r}" max="16383" man="1"/>`)
          .join("")}</rowBreaks>`
      : "";
    const f = this.freeze;
    const pane =
      f && (f.rows || f.cols)
        ? `<pane${f.cols ? ` xSplit="${f.cols}"` : ""}${f.rows ? ` ySplit="${f.rows}"` : ""} topLeftCell="${ref((f.rows || 0) + 1, (f.cols || 0) + 1)}" activePane="${
            f.rows && f.cols ? "bottomRight" : f.rows ? "bottomLeft" : "topRight"
          }" state="frozen"/>`
        : "";
    const [ml, mr, mt, mb] = this.page.margins;

    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:${ref(
      maxRow,
      maxCol
    )}"/><sheetViews><sheetView workbookViewId="0"${this.showGrid ? "" : ' showGridLines="0"'}>${pane}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/>${cols}<sheetData>${data}</sheetData>${merges}<printOptions horizontalCentered="1"/><pageMargins left="${ml}" right="${mr}" top="${mt}" bottom="${mb}" header="0.3" footer="0.3"/><pageSetup paperSize="${
      this.page.paperSize
    }" orientation="${this.page.orientation}" fitToWidth="${this.page.fitToWidth}" fitToHeight="${this.page.fitToHeight}"/>${footer}${breaks}</worksheet>`;
  }
}

export class Workbook {
  constructor({ font = "Arial", size = 11, title = "", creator = "KaGuro AI" } = {}) {
    this.sheets = [];
    this.styles = new Styles({ name: font, size });
    this.title = title;
    this.creator = creator;
  }
  addSheet(name) {
    const sheet = new Sheet(name);
    this.sheets.push(sheet);
    return sheet;
  }
  // type: "blob" in the browser ("nodebuffer" for tests).
  async toBlob(type = "blob") {
    const zip = new JSZip();
    const sheetXml = this.sheets.map((s) => s.xml(this.styles)); // builds the styles list too
    const now = new Date().toISOString().replace(/\.\d+Z$/, "Z");

    zip.file(
      "[Content_Types].xml",
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${this.sheets
        .map(
          (_, i) =>
            `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
        )
        .join(
          ""
        )}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>`
    );
    zip.file(
      "_rels/.rels",
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>`
    );
    zip.file(
      "docProps/core.xml",
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${esc(
        this.title
      )}</dc:title><dc:creator>${esc(this.creator)}</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${now}</dcterms:modified></cp:coreProperties>`
    );
    zip.file(
      "docProps/app.xml",
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>KaGuro AI</Application></Properties>`
    );
    const definedNames = this.sheets
      .map((s, i) =>
        s.printTitleRows
          ? `<definedName name="_xlnm.Print_Titles" localSheetId="${i}">'${s.name.replace(/'/g, "''")}'!$${s.printTitleRows[0]}:$${s.printTitleRows[1]}</definedName>`
          : ""
      )
      .join("");
    zip.file(
      "xl/workbook.xml",
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets>${this.sheets
        .map((s, i) => `<sheet name="${esc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`)
        .join("")}</sheets>${definedNames ? `<definedNames>${definedNames}</definedNames>` : ""}<calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`
    );
    zip.file(
      "xl/_rels/workbook.xml.rels",
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${this.sheets
        .map(
          (_, i) =>
            `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`
        )
        .join("")}<Relationship Id="rId${this.sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`
    );
    sheetXml.forEach((xml, i) => zip.file(`xl/worksheets/sheet${i + 1}.xml`, xml));
    zip.file("xl/styles.xml", this.styles.xml());
    return zip.generateAsync({
      type,
      mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      compression: "DEFLATE",
    });
  }
}
