"use client";
// Edit an unpacked learning competency: KSA and the daily objectives.
import { BLOOM_LEVELS, KSA_DOMAINS } from "@/lib/options";
import { LinesField, SmallSelect, TextField, edit, move } from "./fields";

export default function UnpackingEditor({ content, onChange }) {
  const change = (mutate) => edit(content, onChange, mutate);
  const objectives = content.dailyObjectives;

  // How many objectives sit at each Bloom's level.
  const bloomCounts = BLOOM_LEVELS.map((level) => [level, objectives.filter((o) => o.bloomLevel === level).length])
    .filter(([, count]) => count > 0);

  return (
    <div className="space-y-5">
      <section className="card space-y-3">
        <TextField label="Title" rows={1} value={content.title} onChange={(v) => change((c) => { c.title = v; })} />
        <TextField label="Learning competency" value={content.learningCompetency}
          onChange={(v) => change((c) => { c.learningCompetency = v; })} />
      </section>

      <section className="card space-y-3">
        <h3 className="font-display text-lg font-semibold">Knowledge, Skills, and Attitudes</h3>
        <div className="grid gap-3 md:grid-cols-3">
          <LinesField label="Knowledge" rows={6} value={content.knowledge} onChange={(v) => change((c) => { c.knowledge = v; })} />
          <LinesField label="Skills" rows={6} value={content.skills} onChange={(v) => change((c) => { c.skills = v; })} />
          <LinesField label="Attitudes" rows={6} value={content.attitudes} onChange={(v) => change((c) => { c.attitudes = v; })} />
        </div>
      </section>

      <section className="card space-y-3">
        <h3 className="font-display text-lg font-semibold">Daily Learning Objectives</h3>
        {objectives.map((o, i) => (
          <div key={i} className="rounded-md border border-tinta/10 bg-papel p-4">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-2 text-sm font-bold text-pisara">
                Day
                <input type="number" min={1} max={30} className="input w-20 py-1.5" value={o.day}
                  onChange={(e) => change((c) => { c.dailyObjectives[i].day = Number(e.target.value); })} />
              </label>
              <div className="w-32"><SmallSelect value={o.domain} options={KSA_DOMAINS}
                onChange={(v) => change((c) => { c.dailyObjectives[i].domain = v; })} /></div>
              <div className="w-36"><SmallSelect value={o.bloomLevel} options={BLOOM_LEVELS}
                onChange={(v) => change((c) => { c.dailyObjectives[i].bloomLevel = v; })} /></div>
              <div className="ml-auto flex gap-1">
                <button className="btn-ghost" onClick={() => change((c) => move(c.dailyObjectives, i, i - 1))}>↑</button>
                <button className="btn-ghost" onClick={() => change((c) => move(c.dailyObjectives, i, i + 1))}>↓</button>
                <button className="btn-ghost text-gumamela" onClick={() => change((c) => { c.dailyObjectives.splice(i, 1); })}>Delete</button>
              </div>
            </div>
            <TextField label="Learning objective" value={o.objective}
              onChange={(v) => change((c) => { c.dailyObjectives[i].objective = v; })} />
            <div className="mt-2 grid gap-3 md:grid-cols-2">
              <TextField label="Content covered" rows={1} value={o.content}
                onChange={(v) => change((c) => { c.dailyObjectives[i].content = v; })} />
              <TextField label="Quick check" rows={1} value={o.assessment}
                onChange={(v) => change((c) => { c.dailyObjectives[i].assessment = v; })} />
            </div>
          </div>
        ))}
        <button className="btn-secondary" onClick={() => change((c) => {
          const lastDay = c.dailyObjectives.at(-1)?.day ?? 0;
          c.dailyObjectives.push({ day: lastDay + 1, objective: "", domain: "Knowledge", bloomLevel: "Remembering", content: "", assessment: "" });
        })}>+ Add objective</button>
      </section>

      <section className="card">
        <h3 className="mb-2 font-semibold">Objectives by Bloom&apos;s level</h3>
        <div className="flex flex-wrap gap-2 text-sm">
          {bloomCounts.map(([level, count]) => (
            <span key={level} className="rounded-[3px] bg-pisara-light px-3 py-1 text-pisara">
              {level}: {count}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}
