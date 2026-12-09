"use client";
// Term grades from the class records, the core values ratings, and SF9 report cards.
import { useState } from "react";
import { DownloadIcon } from "@/components/Icons";
import {
  CORE_VALUES,
  MARKINGS,
  PASSING,
  TERM_NUMBERS,
  VALUE_STATEMENTS,
  gradeSummary,
  hasReportCard,
  isSeniorHigh,
  learnerName,
  termLabel,
  usesNumericGrades,
} from "@/lib/classRecord";

const VIEWS = [...TERM_NUMBERS.map((t) => ({ id: t, label: termLabel(t) })), { id: "final", label: "Final grades" }];

export default function GradesTab({ cls, update, goTo }) {
  const [view, setView] = useState(1);
  const [valuesTerm, setValuesTerm] = useState(1);
  const [busy, setBusy] = useState("");
  const [problem, setProblem] = useState("");

  if (!usesNumericGrades(cls.grade_level))
    return (
      <p className="alert-info">
        {cls.grade_level} uses the descriptive Learner&apos;s Progress Report this school year (DepEd Order No. 015, s. 2026). KaGuro doesn&apos;t make that report yet.
      </p>
    );
  if (!(cls.data.learners ?? []).length)
    return (
      <div className="card flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-tinta/70">Add your learners first.</p>
        <button type="button" className="btn-primary" onClick={() => goTo("learners")}>Go to Learners</button>
      </div>
    );

  const summary = gradeSummary(cls);
  const areas = summary.rows[0]?.areas.map((a) => a.name) ?? [];
  const cardOk = hasReportCard(cls.grade_level);
  const boyCount = summary.rows.filter((r) => r.learner.sex !== "F").length;

  async function download(learner = null) {
    setBusy(learner?.id ?? "all");
    setProblem("");
    try {
      const { downloadSF9 } = await import("@/lib/exportClassForms");
      await downloadSF9(cls, learner);
    } catch (error) {
      console.error(error);
      setProblem(`Download failed: ${error.message}`);
    }
    setBusy("");
  }

  const gradeCell = (g) => (
    <td className={`px-2 py-1.5 text-center tabular-nums ${g === null ? "text-tinta/30" : g < PASSING ? "font-semibold text-gumamela" : ""}`}>{g ?? "—"}</td>
  );

  const setMark = (learnerId, key, value) =>
    update((d) => {
      d.values ??= {};
      d.values[learnerId] ??= {};
      d.values[learnerId][valuesTerm] ??= {};
      if (value) d.values[learnerId][valuesTerm][key] = value;
      else delete d.values[learnerId][valuesTerm][key];
    });
  const fillBlanks = () =>
    update((d) => {
      d.values ??= {};
      for (const l of d.learners ?? []) {
        const t = ((d.values[l.id] ??= {})[valuesTerm] ??= {});
        for (const st of VALUE_STATEMENTS) t[st.key] ??= "AO";
      }
    });

  return (
    <div className="space-y-5">
      <div className="card space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap rounded-[4px] border border-tinta/15 p-0.5">
            {VIEWS.map((v) => (
              <button key={v.id} type="button" onClick={() => setView(v.id)} aria-pressed={view === v.id}
                className={`rounded-[3px] px-3 py-1 text-sm font-semibold ${view === v.id ? "bg-banig text-tinta" : "text-tinta/60"}`}>
                {v.label}
              </button>
            ))}
          </div>
          {cardOk && (
            <button type="button" className="btn-primary ml-auto px-3" onClick={() => download()} disabled={busy !== ""}>
              <DownloadIcon size={16} /> {busy === "all" ? "Preparing…" : "SF9 for all learners (Excel)"}
            </button>
          )}
        </div>
        <p className="text-xs text-tinta/55">
          Grades come straight from the class records. MAPEH is the average of Music and Arts and PE and Health. Final grade = average of the three terms;
          general average = average of the final grades (both rounded). {!cardOk && isSeniorHigh(cls.grade_level) && "SF9 for Senior High School isn't available in KaGuro yet."}
        </p>
        {problem && <p className="alert-error">{problem}</p>}
      </div>

      <section className="card overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="bg-papel text-xs text-tinta/65">
              <tr>
                <th className="w-9 px-2 py-2 text-left">No.</th>
                <th className="min-w-48 px-2 py-2 text-left">Learner</th>
                {areas.map((a) => <th key={a} className="px-2 py-2 text-center font-semibold">{a}</th>)}
                {view === "final" && <th className="px-2 py-2 text-center font-semibold text-pisara">General average</th>}
                {cardOk && <th className="w-24 px-2 py-2" />}
              </tr>
            </thead>
            <tbody className="divide-y divide-tinta/10">
              {summary.rows.map((row, i) => [
                (i === 0 || i === boyCount) && (
                  <tr key={`h-${i}`} className="bg-pisara-light/60">
                    <td colSpan={areas.length + 4} className="px-2 py-1 text-xs font-bold uppercase tracking-wide text-pisara">{i === 0 ? "Boys" : "Girls"}</td>
                  </tr>
                ),
                <tr key={row.learner.id}>
                  <td className="px-2 py-1.5 text-tinta/50">{(i >= boyCount ? i - boyCount : i) + 1}</td>
                  <td className="px-2 py-1.5">{learnerName(row.learner)}</td>
                  {row.areas.map((a) => (
                    <FragmentCell key={a.name} value={view === "final" ? a.final : a.terms[view - 1]} render={gradeCell} />
                  ))}
                  {view === "final" && (
                    <td className={`px-2 py-1.5 text-center font-bold tabular-nums ${row.generalAverage === null ? "text-tinta/30" : row.generalAverage < PASSING ? "text-gumamela" : "text-pisara"}`}>
                      {row.generalAverage ?? "—"}
                    </td>
                  )}
                  {cardOk && (
                    <td className="px-2 py-1 text-right">
                      <button type="button" className="btn-ghost" onClick={() => download(row.learner)} disabled={busy !== ""}
                        aria-label={`Download SF9 for ${learnerName(row.learner)}`}>
                        {busy === row.learner.id ? "…" : "SF9"}
                      </button>
                    </td>
                  )}
                </tr>,
              ])}
            </tbody>
          </table>
        </div>
      </section>

      {cardOk && (
        <section className="card space-y-3 p-0">
          <div className="flex flex-wrap items-center gap-2 px-5 pt-5">
            <div className="mr-auto">
              <h2 className="font-semibold">Core values (for the SF9)</h2>
              <p className="text-xs text-tinta/55">
                {MARKINGS.map((m) => `${m.code} = ${m.label}`).join(" · ")}
              </p>
            </div>
            <div className="flex rounded-[4px] border border-tinta/15 p-0.5">
              {TERM_NUMBERS.map((t) => (
                <button key={t} type="button" onClick={() => setValuesTerm(t)} aria-pressed={valuesTerm === t}
                  className={`rounded-[3px] px-3 py-1 text-sm font-semibold ${valuesTerm === t ? "bg-banig text-tinta" : "text-tinta/60"}`}>
                  {termLabel(t)}
                </button>
              ))}
            </div>
            <button type="button" className="btn-ghost" onClick={fillBlanks}>Fill blanks with AO</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-sm">
              <thead className="bg-papel text-[11px] text-tinta/65">
                <tr>
                  <th className="min-w-48 px-2 py-2 text-left" rowSpan={2}>Learner</th>
                  {CORE_VALUES.map((cv) => (
                    <th key={cv.value} colSpan={cv.statements.length} className="border-l border-tinta/10 px-2 pt-2 text-center font-bold text-pisara">
                      {cv.value.replace(/^\d\.\s*/, "")}
                    </th>
                  ))}
                </tr>
                <tr>
                  {VALUE_STATEMENTS.map((st) => (
                    <th key={st.key} title={st.text} className={`max-w-28 px-1 pb-2 text-center font-normal leading-tight ${st.first ? "border-l border-tinta/10" : ""}`}>
                      {st.text.split(" ").slice(0, 4).join(" ")}…
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-tinta/10">
                {summary.rows.map((row) => {
                  const marks = cls.data.values?.[row.learner.id]?.[valuesTerm] ?? {};
                  return (
                    <tr key={row.learner.id}>
                      <td className="px-2 py-1">{learnerName(row.learner)}</td>
                      {VALUE_STATEMENTS.map((st) => (
                        <td key={st.key} className={`px-1 py-1 text-center ${st.first ? "border-l border-tinta/10" : ""}`}>
                          <select className="rounded-[3px] border border-tinta/15 bg-white px-1 py-1 text-xs" value={marks[st.key] ?? ""}
                            aria-label={`${learnerName(row.learner)}, ${st.value}: ${st.text}`}
                            onChange={(e) => setMark(row.learner.id, st.key, e.target.value)}>
                            <option value="">–</option>
                            {MARKINGS.map((m) => <option key={m.code} value={m.code}>{m.code}</option>)}
                          </select>
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

function FragmentCell({ value, render }) {
  return render(value);
}
