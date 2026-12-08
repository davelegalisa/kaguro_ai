"use client";
// Edit every part of an ILAW lesson plan. The Word file follows the same order.
import { LinesField, TextField, edit, move } from "./fields";

export default function LessonPlanEditor({ content, onChange }) {
  const change = (mutate) => edit(content, onChange, mutate);
  const it = content.intentions;
  const al = content.assessingLearning;
  const wf = content.waysForward;
  const totalMinutes = content.learningExperiences.reduce((sum, x) => sum + (Number(x.minutes) || 0), 0);

  return (
    <div className="space-y-5">
      <p className="text-xs text-tinta/60">
        Tip: put <b>**double asterisks**</b> around words to make them bold in the Word file.
      </p>

      <section className="card space-y-3">
        <TextField label="Lesson title" rows={1} value={content.lessonTitle} onChange={(v) => change((c) => { c.lessonTitle = v; })} />
        <TextField label="Content standard" value={content.contentStandard} onChange={(v) => change((c) => { c.contentStandard = v; })} />
        <TextField label="Performance standard" value={content.performanceStandard} onChange={(v) => change((c) => { c.performanceStandard = v; })} />
        <TextField label="Learning competency" value={content.learningCompetency} onChange={(v) => change((c) => { c.learningCompetency = v; })} />
      </section>

      <Part letter="I" title="Intentions">
        <TextField label="Lead-in sentence" rows={1} value={it.objectivesIntro}
          onChange={(v) => change((c) => { c.intentions.objectivesIntro = v; })} />
        <LinesField label="Learning objectives (shown as a, b, c)" value={it.learningObjectives}
          onChange={(v) => change((c) => { c.intentions.learningObjectives = v; })} />
        <TextField label="Key idea" rows={3} value={it.keyIdea}
          onChange={(v) => change((c) => { c.intentions.keyIdea = v; })} />
        <TableField value={it.keyIdeaTable}
          onChange={(v) => change((c) => { c.intentions.keyIdeaTable = v; })} />
        <TextField label="Line under the table (optional)" rows={1} value={it.keyIdeaNote}
          onChange={(v) => change((c) => { c.intentions.keyIdeaNote = v; })} />
        <LinesField label="Rules or steps to remember" value={it.keyPoints}
          onChange={(v) => change((c) => { c.intentions.keyPoints = v; })} />
        <LinesField label="Materials" value={it.materials}
          onChange={(v) => change((c) => { c.intentions.materials = v; })} />
        <TextField label="Data source (optional)" rows={1} value={it.dataSource}
          onChange={(v) => change((c) => { c.intentions.dataSource = v; })} />
      </Part>

      <Part letter="L" title={`Learning Experiences · ${totalMinutes} minutes`}>
        {content.learningExperiences.map((step, i) => (
          <div key={i} className="rounded-md border border-tinta/10 bg-papel p-4">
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
              <LinesField label="Teacher's activity" rows={5} value={step.teacherActivities}
                onChange={(v) => change((c) => { c.learningExperiences[i].teacherActivities = v; })} />
              <LinesField label="Learners' activity" rows={5} value={step.learnerActivities}
                onChange={(v) => change((c) => { c.learningExperiences[i].learnerActivities = v; })} />
            </div>
          </div>
        ))}
        <button className="btn-secondary" onClick={() => change((c) => {
          c.learningExperiences.push({ phase: "New activity", minutes: 5, teacherActivities: [], learnerActivities: [] });
        })}>+ Add activity</button>
      </Part>

      <Part letter="A" title="Assessing Learning">
        <TextField label="Method" rows={1} value={al.method}
          onChange={(v) => change((c) => { c.assessingLearning.method = v; })} />
        <TextField label="Directions" rows={1} value={al.directions}
          onChange={(v) => change((c) => { c.assessingLearning.directions = v; })} />
        <LinesField label="Test items" rows={5} value={al.items}
          onChange={(v) => change((c) => { c.assessingLearning.items = v; })} />
        <LinesField label="Answer key (same order as the items)" rows={5} value={al.answerKey}
          onChange={(v) => change((c) => { c.assessingLearning.answerKey = v; })} />
        <TextField label="Success criteria" value={al.successCriteria}
          onChange={(v) => change((c) => { c.assessingLearning.successCriteria = v; })} />
      </Part>

      <Part letter="W" title="Ways Forward">
        <div className="grid gap-3 md:grid-cols-[14rem_1fr]">
          <TextField label="Remediation is for" rows={1} value={wf.remediationFor}
            onChange={(v) => change((c) => { c.waysForward.remediationFor = v; })} />
          <TextField label="Remediation" value={wf.remediation}
            onChange={(v) => change((c) => { c.waysForward.remediation = v; })} />
          <TextField label="Enrichment is for" rows={1} value={wf.enrichmentFor}
            onChange={(v) => change((c) => { c.waysForward.enrichmentFor = v; })} />
          <TextField label="Enrichment" value={wf.enrichment}
            onChange={(v) => change((c) => { c.waysForward.enrichment = v; })} />
        </div>
        <TextField label="Differentiation and inclusion" rows={3} value={content.differentiation}
          onChange={(v) => change((c) => { c.differentiation = v; })} />
        <LinesField label="Teacher's reflection questions" value={wf.reflectionQuestions}
          onChange={(v) => change((c) => { c.waysForward.reflectionQuestions = v; })} />
      </Part>
    </div>
  );
}

// A small table typed as text: the first line is the header row, and "|" separates the columns.
function TableField({ value, onChange }) {
  const lines = [value.headers, ...value.rows].map((cells) => cells.join("|"));
  const text = value.headers.length || value.rows.length ? lines.join("\n") : "";

  function parse(raw) {
    const [first = "", ...rest] = raw.split("\n");
    return { headers: first ? first.split("|") : [], rows: rest.map((line) => line.split("|")) };
  }

  function tidy(raw) {
    const parsed = parse(raw);
    const cells = (list) => list.map((cell) => cell.trim());
    return {
      headers: cells(parsed.headers),
      rows: parsed.rows.map(cells).filter((row) => row.some(Boolean)),
    };
  }

  return (
    <label className="block">
      <span className="label">
        Table (optional){" "}
        <span className="font-normal text-tinta/50">first line is the header; separate columns with |</span>
      </span>
      <textarea className="input font-mono text-xs" rows={3} value={text}
        placeholder={"Hundreds|Tens|Ones\n4|5|8"}
        onChange={(e) => onChange(parse(e.target.value))}
        onBlur={(e) => onChange(tidy(e.target.value))} />
    </label>
  );
}

function Part({ letter, title, children }) {
  return (
    <section className="card space-y-3">
      <h3 className="flex items-center gap-3 font-display text-lg font-semibold">
        <span className="flex h-8 w-8 items-center justify-center rounded-[3px] bg-pisara font-semibold text-white">{letter}</span>
        {title}
      </h3>
      {children}
    </section>
  );
}
