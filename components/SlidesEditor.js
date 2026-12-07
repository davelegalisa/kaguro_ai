"use client";
// Edit the slide deck before downloading it as PowerPoint.
import { LinesField, TextField, edit, move } from "./fields";

export default function SlidesEditor({ content, onChange }) {
  const change = (mutate) => edit(content, onChange, mutate);

  return (
    <div className="space-y-5">
      <section className="card grid gap-3 md:grid-cols-2">
        <TextField label="Presentation title" rows={1} value={content.title} onChange={(v) => change((c) => { c.title = v; })} />
        <TextField label="Subtitle" rows={1} value={content.subtitle} onChange={(v) => change((c) => { c.subtitle = v; })} />
      </section>

      {content.slides.map((slide, i) => (
        <section key={i} className="card space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-pisara">Slide {i + 2}</span>
            <div className="flex gap-1">
              <button className="btn-ghost" onClick={() => change((c) => move(c.slides, i, i - 1))}>↑</button>
              <button className="btn-ghost" onClick={() => change((c) => move(c.slides, i, i + 1))}>↓</button>
              <button className="btn-ghost text-gumamela" onClick={() => change((c) => { c.slides.splice(i, 1); })}>Delete</button>
            </div>
          </div>
          <input className="input text-base font-semibold" value={slide.heading}
            onChange={(e) => change((c) => { c.slides[i].heading = e.target.value; })} />
          <div className="grid gap-3 md:grid-cols-2">
            <LinesField label="Bullets" value={slide.bullets} onChange={(v) => change((c) => { c.slides[i].bullets = v; })} />
            <TextField label="Localized example" rows={4} value={slide.example}
              onChange={(v) => change((c) => { c.slides[i].example = v; })} />
          </div>
          <TextField label="Speaker notes" rows={3} value={slide.speakerNotes}
            onChange={(v) => change((c) => { c.slides[i].speakerNotes = v; })} />
        </section>
      ))}

      <button className="btn-secondary" onClick={() => change((c) => {
        c.slides.push({ heading: "New slide", bullets: [], example: "", speakerNotes: "" });
      })}>+ Add slide</button>
    </div>
  );
}
