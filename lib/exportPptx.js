// Builds a PowerPoint (.pptx) file in the browser with the KaGuro AI colors.
import { safeFileName } from "./exportWord";

const COLORS = { pisara: "1F5F4A", banig: "E8A33D", banigLight: "FDF1DC", papel: "FBF8F1", tinta: "1B1F24" };
const FONT = "Arial";

export async function downloadSlides(content, input) {
  // Loaded only when the teacher clicks Download, to keep pages fast.
  const { default: PptxGenJS } = await import("pptxgenjs");
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE"; // 13.33 x 7.5 inches (16:9)
  pptx.title = content.title;

  // Title slide
  const cover = pptx.addSlide();
  cover.background = { color: COLORS.pisara };
  cover.addShape(pptx.ShapeType.rect, { x: 0.8, y: 2.3, w: 1.2, h: 0.12, fill: { color: COLORS.banig }, line: { color: COLORS.banig } });
  cover.addText(content.title, { x: 0.8, y: 2.6, w: 11.5, h: 1.6, fontFace: FONT, fontSize: 40, bold: true, color: "FFFFFF", valign: "top" });
  cover.addText(content.subtitle, { x: 0.8, y: 4.3, w: 11.5, h: 0.8, fontFace: FONT, fontSize: 20, color: "E6F0EC" });
  cover.addText(`${input.subject} · ${input.gradeLevel} · ${input.term}`, { x: 0.8, y: 6.5, w: 11.5, h: 0.4, fontFace: FONT, fontSize: 12, color: "E6F0EC" });

  // Content slides
  content.slides.forEach((s, index) => {
    const slide = pptx.addSlide();
    slide.background = { color: COLORS.papel };
    slide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 0.18, fill: { color: COLORS.pisara }, line: { color: COLORS.pisara } });
    slide.addText(s.heading, { x: 0.7, y: 0.45, w: 11.9, h: 0.9, fontFace: FONT, fontSize: 30, bold: true, color: COLORS.pisara });

    const hasExample = Boolean(s.example?.trim());
    slide.addText(
      s.bullets.map((b) => ({ text: b, options: { bullet: true, breakLine: true } })),
      { x: 0.7, y: 1.5, w: hasExample ? 7.3 : 11.9, h: 5.2, fontFace: FONT, fontSize: 22, color: COLORS.tinta, valign: "top", paraSpaceAfter: 10 }
    );

    if (hasExample) {
      slide.addShape(pptx.ShapeType.roundRect, { x: 8.4, y: 1.6, w: 4.2, h: 4.6, rectRadius: 0.15, fill: { color: COLORS.banigLight }, line: { color: COLORS.banig, width: 1.5 } });
      slide.addText("Halimbawa / Example", { x: 8.65, y: 1.8, w: 3.7, h: 0.5, fontFace: FONT, fontSize: 14, bold: true, color: COLORS.pisara });
      slide.addText(s.example, { x: 8.65, y: 2.35, w: 3.7, h: 3.7, fontFace: FONT, fontSize: 16, color: COLORS.tinta, valign: "top" });
    }

    slide.addText(`${index + 2}`, { x: 12.3, y: 6.9, w: 0.6, h: 0.35, fontFace: FONT, fontSize: 11, color: "888888", align: "right" });
    if (s.speakerNotes) slide.addNotes(s.speakerNotes);
  });

  await pptx.writeFile({ fileName: `${safeFileName(content.title)}.pptx` });
}
