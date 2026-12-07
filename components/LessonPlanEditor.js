"use client";
// Edit every part of an ILAW lesson plan.
import { LinesField, TextField, edit, move } from "./fields";

export default function LessonPlanEditor({ content, onChange }) {
  const change = (mutate) => edit(content, onChange, mutate);
  const totalMinutes = content.learningExperiences.reduce((sum, x) => sum + (Number(x.minutes) || 0), 0);

  return (
    <div className="space-y-5">
      <section className="card space-y-3">
        <TextField label="Lesson title" rows={1} value={content.lessonTitle} onChange={(v) => change((c) => { c.lessonTitle = v; })} />
        <TextField label="Content standard" value={content.contentStandard} onChange={(v) => change((c) => { c.contentStandard = v; })} />
        <TextField label="Performance standard" value={content.performanceStandard} onChange={(v) => change((c) => { c.performanceStandard = v; })} />
        <TextField label="Learning competency" value={content.learningCompetency} onChange={(v) => change((c) => { c.learningCompetency = v; })} />
      </section>

      <Part letter="I" title="Intentions">
        <LinesField label="Learning objectives" value={content.intentions.learningObjectives}
          onChange={(v) => change((c) => { c.intentions.learningObjectives = v; })} />
        <TextField label="Key concepts" rows={3} value={content.intentions.keyConcepts}
          onChange={(v) => change((c) => { c.intentions.keyConcepts = v; })} />
        <LinesField label="Materials" value={content.intentions.materials}
          onChange={(v) => change((c) => { c.intentions.materials = v; })} />
      </Part>

      <Part letter="L" title={`Learning Experiences · ${totalMinutes} minutes`}>
        {content.learningExperiences.map((step, i) => (
          <div key={i} className="rounded-xl border border-tinta/10 bg-papel p-4">
            <div className="mb-2 grid gap-2 md:grid-cols-[1fr_7rem_auto]">
              <input className="input font-semibold" value={step.phase}
                onChange={(e) => change((c) => { c.learningExperiences[i].phase = e.target.value; })} />
              <input type="number" className="input" value={step.minutes} title="Minutes"
                onChange={(e) => change((c) => { c.learningExperiences[i].minutes = Number(e.target.value); })} />
              <div className="flex gap-1">
                <button className="btn-ghost" onClick={() => change((c) => move(c.learningExperiences, i, i - 1))}>↑</button>
                <button className="btn-ghost" onClick={() => change((c) => move(c.learningExperiences, i, i + 1))}>↓</button>
                <button className="btn-ghost text-gumamela" onClick={() => change((c) => { c.learningExperiences.splice(i, 1); })}>Delete</button>
              </div>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <TextField label="Teacher" rows={4} value={step.teacherActions}
                onChange={(v) => change((c) => { c.learningExperiences[i].teacherActions = v; })} />
              <TextField label="Learners" rows={4} value={step.learnerActions}
                onChange={(v) => change((c) => { c.learningExperiences[i].learnerActions = v; })} />
            </div>
          </div>
        ))}
        <button className="btn-secondary" onClick={() => change((c) => {
          c.learningExperiences.push({ phase: "New activity", minutes: 5, teacherActions: "", learnerActions: "" });
        })}>+ Add activity</button>
      </Part>

      <Part letter="A" title="Assessing Learning">
        <TextField label="Method" value={content.assessingLearning.method}
          onChange={(v) => change((c) => { c.assessingLearning.method = v; })} />
        <LinesField label="Items or task" rows={5} value={content.assessingLearning.items}
          onChange={(v) => change((c) => { c.assessingLearning.items = v; })} />
        <TextField label="Success criteria" value={content.assessingLearning.successCriteria}
          onChange={(v) => change((c) => { c.assessingLearning.successCriteria = v; })} />
      </Part>

      <Part letter="W" title="Ways Forward">
        <TextField label="Remediation" value={content.waysForward.remediation}
          onChange={(v) => change((c) => { c.waysForward.remediation = v; })} />
        <TextField label="Enrichment" value={content.waysForward.enrichment}
          onChange={(v) => change((c) => { c.waysForward.enrichment = v; })} />
        <TextField label="Teacher's reflection" value={content.waysForward.reflection}
          onChange={(v) => change((c) => { c.waysForward.reflection = v; })} />
      </Part>

      <section className="card space-y-3">
        <TextField label="Differentiation and inclusion" rows={3} value={content.differentiation}
          onChange={(v) => change((c) => { c.differentiation = v; })} />
        <LinesField label="Localized examples" value={content.localizedExamples}
          onChange={(v) => change((c) => { c.localizedExamples = v; })} />
      </section>
    </div>
  );
}

function Part({ letter, title, children }) {
  return (
    <section className="card space-y-3">
      <h3 className="flex items-center gap-3 font-display text-lg font-semibold">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-banig text-white">{letter}</span>
        {title}
      </h3>
      {children}
    </section>
  );
}
