"use client";
// SF2 daily attendance, one month at a time. Blank = present, x = absent, T = tardy.
import { useState } from "react";
import { DownloadIcon } from "@/components/Icons";
import { inClassOn, learnerName, monthAttendance, schoolMonths, todayIso } from "@/lib/classRecord";

const NEXT = { "": "A", A: "T", T: "" }; // tap cycles present → absent → tardy → present
const SHOW = { A: "x", T: "T" };

export default function AttendanceTab({ cls, update, goTo }) {
  const months = schoolMonths(cls);
  const today = todayIso();
  const current = months.find((m) => today.startsWith(m.key))?.key ?? (today < `${months[0]?.key}-01` ? months[0]?.key : months.at(-1)?.key);
  const [monthKey, setMonthKey] = useState(current);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  const learnersCount = cls.data.learners?.length ?? 0;
  if (!learnersCount)
    return (
      <div className="card flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-tinta/70">Add your learners first.</p>
        <button type="button" className="btn-primary" onClick={() => goTo("learners")}>Go to Learners</button>
      </div>
    );

  const att = monthAttendance(cls, monthKey, today);
  const marks = cls.data.attendance?.[monthKey]?.marks ?? {};
  const month = months.find((m) => m.key === monthKey);
  const boyCount = att.perLearner.filter((p) => p.learner.sex !== "F").length;

  const editMonth = (mutate) =>
    update((d) => {
      d.attendance ??= {};
      d.attendance[monthKey] ??= { noClass: [], marks: {} };
      d.attendance[monthKey].marks ??= {};
      d.attendance[monthKey].noClass ??= [];
      mutate(d.attendance[monthKey]);
    });

  const tap = (learnerId, day) =>
    editMonth((m) => {
      const now = m.marks[learnerId]?.[day] ?? "";
      const next = NEXT[now] ?? "";
      m.marks[learnerId] ??= {};
      if (next) m.marks[learnerId][day] = next;
      else delete m.marks[learnerId][day];
    });

  const toggleNoClass = (day) =>
    editMonth((m) => {
      m.noClass = m.noClass.includes(day) ? m.noClass.filter((x) => x !== day) : [...m.noClass, day].sort((a, b) => a - b);
    });

  async function download() {
    setBusy(true);
    setProblem("");
    try {
      const { downloadSF2 } = await import("@/lib/exportClassForms");
      await downloadSF2(cls, monthKey);
    } catch (error) {
      console.error(error);
      setProblem(`Download failed: ${error.message}`);
    }
    setBusy(false);
  }

  const s = att.summary;
  return (
    <div className="space-y-4">
      <div className="card space-y-3">
        <div className="flex flex-wrap gap-1.5" aria-label="Month">
          {months.map((m) => (
            <button key={m.key} type="button" onClick={() => setMonthKey(m.key)} aria-pressed={m.key === monthKey}
              className={`rounded-[4px] px-3 py-1.5 text-sm font-semibold ${m.key === monthKey ? "bg-pisara text-white" : "bg-papel text-tinta/70 hover:text-pisara"}`}>
              {m.name.slice(0, 3)}
              <span className="sr-only"> {m.year}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm text-tinta/60">
            <b className="text-tinta">{month?.label}</b> · {s.classDays} class day{s.classDays === 1 ? "" : "s"} so far. Tap a box: once for absent (x), twice
            for tardy (T), again to clear. Tap a date for holidays and suspensions (no classes).
          </p>
          <button type="button" className="btn-secondary ml-auto px-3" onClick={download} disabled={busy}>
            <DownloadIcon size={16} /> {busy ? "Preparing…" : `SF2 for ${month?.name} (Excel)`}
          </button>
        </div>
        {problem && <p className="alert-error">{problem}</p>}
      </div>

      <section className="card overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="border-separate border-spacing-0 text-sm">
            <thead className="bg-papel text-xs text-tinta/70">
              <tr>
                <th rowSpan={2} className="sticky left-0 z-20 w-9 border-b border-tinta/10 bg-papel px-2 py-2 text-left">No.</th>
                <th rowSpan={2} className="sticky left-9 z-20 w-32 min-w-32 border-b border-r border-tinta/10 bg-papel px-2 py-2 text-left sm:w-auto sm:min-w-48">Learner</th>
                {att.days.map((d) => (
                  <th key={d.day} className={`border-b border-tinta/5 px-0 pt-1 text-center ${d.noClass ? "bg-tinta/15" : ""}`}>
                    <button type="button" onClick={() => toggleNoClass(d.day)} className="w-8 font-bold hover:text-pisara"
                      aria-label={`${month?.name} ${d.day}: ${d.noClass ? "no classes, tap to make it a class day" : "tap to mark no classes"}`}>
                      {d.day}
                    </button>
                  </th>
                ))}
                <th rowSpan={2} className="border-b border-l border-tinta/10 px-2 py-2">Absent</th>
                <th rowSpan={2} className="border-b border-tinta/10 px-2 py-2">Tardy</th>
              </tr>
              <tr>
                {att.days.map((d) => (
                  <th key={d.day} className={`border-b border-tinta/10 pb-1 text-center font-normal ${d.noClass ? "bg-tinta/15" : ""}`}>{d.letter}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {att.perLearner.map((p, i) => {
                const l = p.learner;
                const header = i === 0 ? "Boys" : i === boyCount ? "Girls" : null;
                return [
                  header && (
                    <tr key={`h-${header}`}>
                      <td colSpan={2} className="sticky left-0 z-10 bg-pisara-light px-2 py-1 text-xs font-bold uppercase tracking-wide text-pisara">{header}</td>
                      <td colSpan={att.days.length + 2} className="bg-pisara-light" />
                    </tr>
                  ),
                  <tr key={l.id}>
                    <td className="sticky left-0 z-10 border-b border-tinta/5 bg-white px-2 py-1 text-tinta/50">{(i >= boyCount ? i - boyCount : i) + 1}</td>
                    <td className="sticky left-9 z-10 max-w-32 truncate border-b border-r border-tinta/10 bg-white px-2 py-1 sm:max-w-56" title={learnerName(l)}>
                      {learnerName(l)}
                    </td>
                    {att.days.map((d) => {
                      const off = d.noClass || !inClassOn(l, d.date);
                      const future = d.date > today;
                      const m = marks[l.id]?.[d.day] ?? "";
                      if (off) return <td key={d.day} className="border-b border-tinta/5 bg-tinta/10" aria-label="No class" />;
                      return (
                        <td key={d.day} className="border-b border-tinta/5 p-0 text-center">
                          <button type="button" disabled={future} onClick={() => tap(l.id, d.day)}
                            aria-label={`${learnerName(l)}, ${month?.name} ${d.day}: ${m === "A" ? "absent" : m === "T" ? "tardy" : "present"}`}
                            className={`h-8 w-8 font-bold disabled:cursor-not-allowed disabled:bg-papel ${
                              m === "A" ? "bg-gumamela-light text-gumamela" : m === "T" ? "bg-banig-light text-banig-dark" : "hover:bg-pisara-light"
                            }`}>
                            {SHOW[m] ?? ""}
                          </button>
                        </td>
                      );
                    })}
                    <td className={`border-b border-l border-tinta/10 px-2 text-center font-semibold ${p.absent ? "text-gumamela" : "text-tinta/40"}`}>{p.absent}</td>
                    <td className={`border-b border-tinta/10 px-2 text-center ${p.tardy ? "font-semibold text-banig-dark" : "text-tinta/40"}`}>{p.tardy}</td>
                  </tr>,
                ];
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <h2 className="mb-3 font-semibold">SF2 summary for {month?.name}</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] text-sm">
            <thead className="text-xs text-tinta/55">
              <tr>
                <th className="py-1 text-left font-semibold" />
                <th className="w-20 py-1 font-semibold">Boys</th>
                <th className="w-20 py-1 font-semibold">Girls</th>
                <th className="w-20 py-1 font-semibold">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-tinta/10">
              {[
                ["Enrolment as of 1st Friday of June", s.enrolledAtCutoff],
                ["Registered learners as of end of the month", s.registered],
                ["Average daily attendance", s.averageDaily, true],
                ["Percentage of attendance for the month", s.percentAttendance, true, "%"],
                ["Absent 5 days in a row", s.fiveInARow],
                ["Dropped out / transferred out this month", { M: s.dropped.M + s.transferredOut.M, F: s.dropped.F + s.transferredOut.F, T: s.dropped.T + s.transferredOut.T }],
              ].map(([label, v, dec, unit]) => (
                <tr key={label}>
                  <td className="py-1.5 text-tinta/70">{label}</td>
                  {["M", "F", "T"].map((k) => (
                    <td key={k} className="py-1.5 text-center tabular-nums">{dec ? `${v[k].toFixed(2)}${unit ?? ""}` : v[k]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
