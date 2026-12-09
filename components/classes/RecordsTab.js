"use client";
// Class record for one subject and term, laid out like DepEd's e-class record.
import { useState } from "react";
import { DownloadIcon } from "@/components/Icons";
import {
  MAX_PT,
  MAX_WW,
  PASSING,
  TERM_NUMBERS,
  computeTerm,
  emptyRecord,
  gradingFor,
  learnerName,
  recordFor,
  sortLearners,
  termLabel,
  usesNumericGrades,
  weightTotal,
} from "@/lib/classRecord";

const cellInput =
  "w-12 rounded-[3px] border border-tinta/15 bg-white px-1 py-1 text-center text-sm tabular-nums focus:border-pisara focus:outline-none";
const scoreText = (v) => String(v ?? "").replace(/[^\d.]/g, "").replace(/(\..*)\./g, "$1").slice(0, 6);
const toStored = (v) => (v === "" ? "" : Number(v));

export default function RecordsTab({ cls, update, goTo }) {
  const subjects = cls.data.subjects ?? [];
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? null);
  const [term, setTerm] = useState(1);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const subject = subjects.find((s) => s.id === subjectId) ?? subjects[0];

  if (!usesNumericGrades(cls.grade_level))
    return (
      <p className="alert-info">
        {cls.grade_level} uses descriptive grading this school year (DepEd Order No. 015, s. 2026), so it doesn&apos;t use a numeric class record.
        You can still keep the class list and SF2 attendance here.
      </p>
    );
  const learners = sortLearners(cls.data.learners ?? []);
  if (!learners.length) return <EmptyNote text="Add your learners first." action="Go to Learners" onClick={() => goTo("learners")} />;
  if (!subject) return <EmptyNote text="Add the subjects you teach in Settings." action="Go to Settings" onClick={() => goTo("settings")} />;

  const rec = recordFor(cls.data, subject.id, term) ?? emptyRecord();
  const grading = gradingFor(cls);
  const mode = subject.exMode ?? "st+te";
  const exKeys = mode === "st+te" ? ["st1", "st2", "te"] : mode === "te" ? ["te"] : [];
  const columns = [...rec.ww.map((_, i) => `ww${i}`), ...rec.pt.map((_, i) => `pt${i}`), ...exKeys]; // input columns, in order
  const total = weightTotal(subject);

  // Writes into this subject and term, creating the record the first time.
  const edit = (mutate) =>
    update((d) => {
      d.records ??= {};
      d.records[subject.id] ??= {};
      d.records[subject.id][term] ??= emptyRecord();
      mutate(d.records[subject.id][term]);
    });

  const setHps = (key, value) =>
    edit((r) => {
      if (key.startsWith("ww")) r.ww[Number(key.slice(2))].hps = toStored(value);
      else if (key.startsWith("pt")) r.pt[Number(key.slice(2))].hps = toStored(value);
      else r[key] = toStored(value);
    });
  const setScore = (learnerId, key, value) =>
    edit((r) => {
      const s = (r.scores[learnerId] ??= { ww: [], pt: [] });
      s.ww ??= [];
      s.pt ??= [];
      if (key.startsWith("ww")) s.ww[Number(key.slice(2))] = toStored(value);
      else if (key.startsWith("pt")) s.pt[Number(key.slice(2))] = toStored(value);
      else s[key] = toStored(value);
    });

  // Pasting a block from Excel fills down (rows) and across (columns) from this cell.
  function paste(event, rowIndex, colIndex) {
    const text = event.clipboardData.getData("text");
    if (!/[\t\n]/.test(text.trim())) return;
    event.preventDefault();
    const rows = text.replace(/\r/g, "").replace(/\n$/, "").split("\n").map((line) => line.split("\t"));
    edit((r) => {
      rows.forEach((cells, dr) => {
        const l = learners[rowIndex + dr];
        if (!l) return;
        const s = (r.scores[l.id] ??= { ww: [], pt: [] });
        s.ww ??= [];
        s.pt ??= [];
        cells.forEach((raw, dc) => {
          const key = columns[colIndex + dc];
          if (!key) return;
          const v = toStored(scoreText(raw));
          if (key.startsWith("ww")) s.ww[Number(key.slice(2))] = v;
          else if (key.startsWith("pt")) s.pt[Number(key.slice(2))] = v;
          else s[key] = v;
        });
      });
    });
  }

  function moveDown(event, rowIndex, colIndex) {
    if (event.key !== "Enter") return;
    event.preventDefault();
    const next = document.querySelector(`[data-rec-cell="${rowIndex + 1}:${colIndex}"]`);
    next?.focus();
    next?.select?.();
  }

  function addColumn(kind) {
    edit((r) => r[kind].push({ hps: "" }));
  }
  function removeColumn(kind, i) {
    const used = learners.some((l) => rec.scores?.[l.id]?.[kind]?.[i] !== undefined && rec.scores[l.id][kind][i] !== "");
    if (used && !window.confirm(`Remove ${kind === "ww" ? "Written Work" : "Performance Task"} ${i + 1} and the scores in it?`)) return;
    edit((r) => {
      r[kind].splice(i, 1);
      for (const s of Object.values(r.scores)) s[kind]?.splice(i, 1);
    });
  }

  async function download() {
    setBusy(true);
    setProblem("");
    try {
      const { downloadClassRecord } = await import("@/lib/exportClassForms");
      await downloadClassRecord(cls, subject.id);
    } catch (error) {
      console.error(error);
      setProblem(`Download failed: ${error.message}`);
    }
    setBusy(false);
  }

  const results = Object.fromEntries(learners.map((l) => [l.id, computeTerm(rec, subject, l.id, grading)]));
  const missing = results[learners[0].id]?.missing ?? [];
  const hpsOf = (key) => (key.startsWith("ww") ? rec.ww[Number(key.slice(2))]?.hps : key.startsWith("pt") ? rec.pt[Number(key.slice(2))]?.hps : rec[key]);
  const scoreOf = (l, key) => {
    const s = rec.scores?.[l.id] ?? {};
    return key.startsWith("ww") ? s.ww?.[Number(key.slice(2))] : key.startsWith("pt") ? s.pt?.[Number(key.slice(2))] : s[key];
  };
  const label = (key) => (key.startsWith("ww") || key.startsWith("pt") ? Number(key.slice(2)) + 1 : key.toUpperCase());
  const groups = [
    { kind: "ww", title: `Written / Oral Works (${subject.weights.ww}%)`, keys: columns.filter((k) => k.startsWith("ww")), comp: "ww" },
    { kind: "pt", title: `Performance Tasks (${subject.weights.pt}%)`, keys: columns.filter((k) => k.startsWith("pt")), comp: "pt" },
    ...(exKeys.length ? [{ kind: "ex", title: `Examinations (${subject.weights.ex}%)`, keys: exKeys, comp: "ex" }] : []),
  ];
  const boyCount = learners.filter((l) => l.sex !== "F").length;

  return (
    <div className="space-y-4">
      <div className="card space-y-3">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Subject">
          {subjects.map((s) => (
            <button key={s.id} type="button" onClick={() => setSubjectId(s.id)} aria-pressed={s.id === subject.id}
              className={`rounded-[4px] px-3 py-1.5 text-sm font-semibold ${s.id === subject.id ? "bg-pisara text-white" : "bg-papel text-tinta/70 hover:text-pisara"}`}>
              {s.name}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-[4px] border border-tinta/15 p-0.5" aria-label="Term">
            {TERM_NUMBERS.map((t) => (
              <button key={t} type="button" onClick={() => setTerm(t)} aria-pressed={t === term}
                className={`rounded-[3px] px-3 py-1 text-sm font-semibold ${t === term ? "bg-banig text-tinta" : "text-tinta/60"}`}>
                {termLabel(t)}
              </button>
            ))}
          </div>
          <span className="text-xs text-tinta/55">
            WW {subject.weights.ww}% · PT {subject.weights.pt}% · EX {subject.weights.ex}%
            {mode === "st+te" && " (ST1 30%, ST2 30%, TE 40%)"}
          </span>
          <span className="ml-auto flex flex-wrap gap-2">
            {rec.ww.length < MAX_WW && <button type="button" className="btn-ghost" onClick={() => addColumn("ww")}>+ Written work</button>}
            {rec.pt.length < MAX_PT && <button type="button" className="btn-ghost" onClick={() => addColumn("pt")}>+ Performance task</button>}
            <button type="button" className="btn-secondary px-3" onClick={download} disabled={busy}>
              <DownloadIcon size={16} /> {busy ? "Preparing…" : "Class record (Excel)"}
            </button>
          </span>
        </div>
        {total !== 100 && <p className="text-xs font-semibold text-gumamela">The weights for {subject.name} add up to {total}%, not 100%. Fix them in Settings.</p>}
        {problem && <p className="alert-error">{problem}</p>}
        {missing.length > 0 && (
          <p className="text-xs text-tinta/60">
            Type the <b>highest possible score</b> for {missing.join(", ")} to see grades. Blank scores count as 0, as in DepEd&apos;s class record.
          </p>
        )}
      </div>

      <section className="card overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="border-separate border-spacing-0 text-sm">
            <thead className="text-xs text-tinta/70">
              <tr className="bg-papel">
                <th rowSpan={2} className="sticky left-0 z-20 w-10 border-b border-tinta/10 bg-papel px-2 py-2 text-left">No.</th>
                <th rowSpan={2} className="sticky left-10 z-20 w-32 min-w-32 border-b border-r border-tinta/10 bg-papel px-2 py-2 text-left sm:w-auto sm:min-w-48">Learner</th>
                {groups.map((g) => (
                  <th key={g.kind} colSpan={g.keys.length + 2} className="border-b border-l border-tinta/10 px-2 py-1.5 text-center font-bold text-pisara">
                    {g.title}
                  </th>
                ))}
                <th rowSpan={2} className="border-b border-l border-tinta/10 px-2 py-2">Initial grade</th>
                <th rowSpan={2} className="sticky right-0 z-20 border-b border-l border-tinta/10 bg-papel px-2 py-2">Term grade</th>
              </tr>
              <tr className="bg-papel">
                {groups.map((g) => (
                  <HeaderCells key={g.kind} g={g} label={label} onRemove={removeColumn} />
                ))}
              </tr>
              <tr className="bg-banig-light/70">
                <th className="sticky left-0 z-20 bg-banig-light" />
                <th className="sticky left-10 z-20 border-r border-tinta/10 bg-banig-light px-2 py-1.5 text-left text-[11px] font-semibold leading-tight text-banig-dark sm:text-xs">
                  Highest possible score
                </th>
                {groups.map((g) => (
                  <HpsCells key={g.kind} g={g} hpsOf={hpsOf} setHps={setHps} />
                ))}
                <th />
                <th className="sticky right-0 z-20 border-l border-tinta/10 bg-banig-light" />
              </tr>
            </thead>
            <tbody>
              {learners.map((l, rowIndex) => {
                const res = results[l.id];
                const header = rowIndex === 0 ? "Boys" : rowIndex === boyCount ? "Girls" : null;
                return [
                  header && (
                    <tr key={`h-${header}`}>
                      <td colSpan={2} className="sticky left-0 z-10 bg-pisara-light px-2 py-1 text-xs font-bold uppercase tracking-wide text-pisara">{header}</td>
                      <td colSpan={columns.length + groups.length * 2 + 1} className="bg-pisara-light" />
                      <td className="sticky right-0 z-10 bg-pisara-light" />
                    </tr>
                  ),
                  <tr key={l.id} className="hover:bg-papel/60">
                    <td className="sticky left-0 z-10 border-b border-tinta/5 bg-white px-2 py-1 text-tinta/50">
                      {(rowIndex >= boyCount ? rowIndex - boyCount : rowIndex) + 1}
                    </td>
                    <td className="sticky left-10 z-10 max-w-32 truncate border-b border-r border-tinta/10 bg-white px-2 py-1 sm:max-w-56" title={learnerName(l)}>
                      {learnerName(l)}
                    </td>
                    {groups.map((g) => (
                      <ScoreCells key={g.kind} g={g} l={l} rowIndex={rowIndex} columns={columns} res={res}
                        scoreOf={scoreOf} hpsOf={hpsOf} setScore={setScore} paste={paste} moveDown={moveDown} />
                    ))}
                    <td className="border-b border-l border-tinta/10 px-2 py-1 text-center tabular-nums">{res?.initial?.toFixed(2) ?? "—"}</td>
                    <td className={`sticky right-0 z-10 border-b border-l border-tinta/10 bg-white px-2 py-1 text-center font-bold tabular-nums ${res?.grade !== null && res?.grade < PASSING ? "text-gumamela" : "text-pisara"}`}>
                      {res?.grade ?? "—"}
                    </td>
                  </tr>,
                ];
              })}
            </tbody>
          </table>
        </div>
        <p className="border-t border-tinta/10 px-4 py-2.5 text-xs text-tinta/55">
          Press Enter to go down to the next learner. Paste a column or block of scores from Excel into any box. PS = percentage score, WS = weighted score.
          {grading === "adjusted" ? " Term grades use the adjusted transmutation table for SY 2026–2027 (initial grade 70 = 75)." : " Term grades use zero-based grading (no transmutation)."}
        </p>
      </section>
    </div>
  );
}

function EmptyNote({ text, action, onClick }) {
  return (
    <div className="card flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-tinta/70">{text}</p>
      <button type="button" className="btn-primary" onClick={onClick}>{action}</button>
    </div>
  );
}

function HeaderCells({ g, label, onRemove }) {
  return (
    <>
      {g.keys.map((key, i) => (
        <th key={key} className={`border-b border-tinta/10 px-1 py-1 text-center ${i === 0 ? "border-l" : ""}`}>
          <span className="inline-flex items-center gap-0.5">
            {label(key)}
            {g.kind !== "ex" && g.keys.length > 1 && (
              <button type="button" onClick={() => onRemove(g.kind, i)} className="text-tinta/30 hover:text-gumamela" aria-label={`Remove ${g.kind.toUpperCase()} ${i + 1}`}>
                ×
              </button>
            )}
          </span>
        </th>
      ))}
      <th className="border-b border-tinta/10 px-1 py-1 text-center text-tinta/50">PS</th>
      <th className="border-b border-tinta/10 px-1 py-1 text-center text-tinta/50">WS</th>
    </>
  );
}

function HpsCells({ g, hpsOf, setHps }) {
  return (
    <>
      {g.keys.map((key, i) => (
        <th key={key} className={`px-1 py-1 ${i === 0 ? "border-l border-tinta/10" : ""}`}>
          <input className={`${cellInput} border-banig-dark/30 font-semibold`} inputMode="decimal" value={hpsOf(key) ?? ""}
            aria-label={`Highest possible score, ${g.kind.toUpperCase()} ${key.replace(/\D/g, "") ? Number(key.replace(/\D/g, "")) + 1 : key.toUpperCase()}`}
            onChange={(e) => setHps(key, scoreText(e.target.value))} />
        </th>
      ))}
      <th />
      <th />
    </>
  );
}

function ScoreCells({ g, l, rowIndex, columns, res, scoreOf, hpsOf, setScore, paste, moveDown }) {
  const comp = res?.[g.comp];
  return (
    <>
      {g.keys.map((key, i) => {
        const value = scoreOf(l, key) ?? "";
        const max = Number(hpsOf(key));
        const over = value !== "" && max > 0 && Number(value) > max;
        const colIndex = columns.indexOf(key);
        return (
          <td key={key} className={`border-b border-tinta/5 px-1 py-0.5 ${i === 0 ? "border-l border-tinta/10" : ""}`}>
            <input
              className={`${cellInput} ${over ? "border-gumamela bg-gumamela-light text-gumamela" : ""}`}
              inputMode="decimal"
              data-rec-cell={`${rowIndex}:${colIndex}`}
              aria-label={`${learnerName(l)}, ${key.startsWith("ww") ? "WW" : key.startsWith("pt") ? "PT" : ""}${key.startsWith("ww") || key.startsWith("pt") ? Number(key.slice(2)) + 1 : key.toUpperCase()}`}
              value={value}
              onChange={(e) => setScore(l.id, key, scoreText(e.target.value))}
              onPaste={(e) => paste(e, rowIndex, colIndex)}
              onKeyDown={(e) => moveDown(e, rowIndex, colIndex)}
            />
          </td>
        );
      })}
      <td className="border-b border-tinta/5 px-1 py-1 text-center text-xs tabular-nums text-tinta/55">{comp ? comp.ps.toFixed(2) : "—"}</td>
      <td className="border-b border-tinta/5 px-1 py-1 text-center text-xs tabular-nums text-tinta/55">{res?.ws?.[g.comp]?.toFixed(2) ?? "—"}</td>
    </>
  );
}
