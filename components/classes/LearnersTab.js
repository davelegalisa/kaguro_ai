"use client";
// The class list. Every other part of the class (records, SF2, SF9) uses these learners.
import { useState } from "react";
import { LEARNER_STATUSES, MAX_LEARNERS, learnerName, newId, parseLearnerLines, sortLearners, validLrn } from "@/lib/classRecord";

const small = "w-full rounded-[3px] border border-tinta/15 bg-white px-2 py-1.5 text-sm focus:border-pisara focus:outline-none";

export default function LearnersTab({ cls, update }) {
  const learners = sortLearners(cls.data.learners ?? []);
  const boys = learners.filter((l) => l.sex !== "F");
  const girls = learners.filter((l) => l.sex === "F");
  const [adding, setAdding] = useState(learners.length === 0);

  const edit = (id, patch) =>
    update((d) => {
      const l = d.learners.find((x) => x.id === id);
      if (l) Object.assign(l, patch);
    });

  function remove(l) {
    if (!window.confirm(`Remove ${learnerName(l)} from this class? Their scores, attendance, and core values ratings are removed too.`)) return;
    update((d) => {
      d.learners = d.learners.filter((x) => x.id !== l.id);
      for (const subject of Object.values(d.records ?? {})) for (const term of Object.values(subject)) delete term.scores?.[l.id];
      for (const month of Object.values(d.attendance ?? {})) delete month.marks?.[l.id];
      delete d.values?.[l.id];
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-tinta/60">
          {learners.length ? `${boys.length} boys and ${girls.length} girls. Boys are listed first, then girls, alphabetically, as on DepEd forms.` : "Add your learners to start."}
        </p>
        {!adding && learners.length < MAX_LEARNERS && (
          <button type="button" className="btn-secondary" onClick={() => setAdding(true)}>Add learners</button>
        )}
      </div>

      {adding && <AddLearners cls={cls} update={update} onDone={() => setAdding(false)} canClose={learners.length > 0} />}

      {learners.length > 0 && (
        <section className="card overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-sm">
              <thead className="bg-papel text-left text-xs text-tinta/60">
                <tr>
                  <th className="w-10 px-3 py-2 font-semibold">No.</th>
                  <th className="px-2 py-2 font-semibold">Last name</th>
                  <th className="px-2 py-2 font-semibold">First name</th>
                  <th className="px-2 py-2 font-semibold">Middle name</th>
                  <th className="w-16 px-2 py-2 font-semibold">Ext.</th>
                  <th className="w-24 px-2 py-2 font-semibold">Sex</th>
                  <th className="w-36 px-2 py-2 font-semibold">LRN</th>
                  <th className="w-16 px-2 py-2 font-semibold">Age</th>
                  <th className="w-56 px-2 py-2 font-semibold">Status</th>
                  <th className="w-10 px-2 py-2" />
                </tr>
              </thead>
              {[["Boys", boys], ["Girls", girls]].map(([label, group]) =>
                group.length ? (
                  <tbody key={label} className="divide-y divide-tinta/10">
                    <tr className="bg-pisara-light/60">
                      <td colSpan={10} className="px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-pisara">{label}</td>
                    </tr>
                    {group.map((l, i) => (
                      <LearnerRow key={l.id} n={i + 1} l={l} edit={edit} remove={remove} />
                    ))}
                  </tbody>
                ) : null
              )}
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

function LearnerRow({ n, l, edit, remove }) {
  const status = LEARNER_STATUSES.find((s) => s.id === (l.status || "enrolled"));
  const badLrn = !validLrn(l.lrn);
  return (
    <tr className="align-top">
      <td className="px-3 py-2 text-tinta/50">{n}</td>
      {["last", "first", "middle", "ext"].map((k) => (
        <td key={k} className="px-1 py-1.5">
          <input className={small} value={l[k] ?? ""} maxLength={60} aria-label={`${k} name of learner ${n}`}
            onChange={(e) => edit(l.id, { [k]: e.target.value })} />
        </td>
      ))}
      <td className="px-1 py-1.5">
        <select className={small} value={l.sex} aria-label={`Sex of learner ${n}`} onChange={(e) => edit(l.id, { sex: e.target.value })}>
          <option value="M">Male</option>
          <option value="F">Female</option>
        </select>
      </td>
      <td className="px-1 py-1.5">
        <input className={`${small} ${badLrn ? "border-gumamela text-gumamela" : ""}`} inputMode="numeric" value={l.lrn ?? ""} maxLength={12}
          placeholder="12 digits" aria-label={`LRN of learner ${n}`} onChange={(e) => edit(l.id, { lrn: e.target.value.replace(/\D/g, "").slice(0, 12) })} />
        {badLrn && <span className="mt-0.5 block text-[11px] text-gumamela">LRN has 12 digits</span>}
      </td>
      <td className="px-1 py-1.5">
        <input className={small} inputMode="numeric" value={l.age ?? ""} maxLength={2} aria-label={`Age of learner ${n}`}
          onChange={(e) => edit(l.id, { age: e.target.value.replace(/\D/g, "").slice(0, 2) })} />
      </td>
      <td className="space-y-1 px-1 py-1.5">
        <select className={small} value={l.status || "enrolled"} aria-label={`Status of learner ${n}`}
          onChange={(e) => edit(l.id, { status: e.target.value })}>
          {LEARNER_STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
        {status?.needsDate && (
          <>
            <input type="date" className={small} value={l.statusDate ?? ""} aria-label={`${status.label} date for learner ${n}`}
              onChange={(e) => edit(l.id, { statusDate: e.target.value })} />
            {(l.status === "transferred_out" || l.status === "dropped" || l.status === "transferred_in") && (
              <input className={small} value={l.note ?? ""} maxLength={80}
                placeholder={l.status === "dropped" ? "Reason (for SF2)" : "Name of school (for SF2)"}
                aria-label={`SF2 remark for learner ${n}`} onChange={(e) => edit(l.id, { note: e.target.value })} />
            )}
          </>
        )}
      </td>
      <td className="px-1 py-1.5">
        <button type="button" className="btn-ghost text-gumamela" onClick={() => remove(l)} aria-label={`Remove ${learnerName(l)}`}>✕</button>
      </td>
    </tr>
  );
}

function AddLearners({ cls, update, onDone, canClose }) {
  const [text, setText] = useState("");
  const [sex, setSex] = useState("M");
  const preview = parseLearnerLines(text, sex);
  const room = MAX_LEARNERS - (cls.data.learners?.length ?? 0);

  function add() {
    const list = preview.slice(0, room);
    if (!list.length) return;
    update((d) => {
      d.learners = [...(d.learners ?? []), ...list.map((l) => ({ ...l, id: newId() }))];
    });
    setText("");
    onDone();
  }

  return (
    <section className="card space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold">Add learners</h2>
          <p className="mt-1 text-sm text-tinta/60">
            One learner per line, written <b>Last name, First name, Middle name</b>. You can also copy the name columns straight from SF1 or an Excel list
            (last, first, middle, sex, LRN).
          </p>
        </div>
        {canClose && <button type="button" className="btn-ghost" onClick={onDone}>Close</button>}
      </div>
      <div className="grid gap-4 md:grid-cols-[1fr_260px]">
        <textarea className="input min-h-44 font-mono text-sm" value={text} onChange={(e) => setText(e.target.value)}
          aria-label="Learner names, one per line"
          placeholder={"Dela Cruz, Juan, Santos\nReyes, Maria Clara, Lopez, F\nBautista, Carlo, Garcia, M, 123456789012"} />
        <div className="space-y-3">
          <div>
            <label className="label" htmlFor="add-sex">Sex for lines that don&apos;t say</label>
            <select id="add-sex" className="input" value={sex} onChange={(e) => setSex(e.target.value)}>
              <option value="M">Male</option>
              <option value="F">Female</option>
            </select>
            <p className="mt-1 text-xs text-tinta/55">Tip: paste all the boys, then change this to Female and paste the girls.</p>
          </div>
          <button type="button" className="btn-primary w-full" disabled={!preview.length} onClick={add}>
            Add {preview.length ? Math.min(preview.length, room) : ""} learner{preview.length === 1 ? "" : "s"}
          </button>
          {preview.length > room && <p className="text-xs text-gumamela">A class holds up to {MAX_LEARNERS} learners.</p>}
        </div>
      </div>
      {preview.length > 0 && (
        <div className="rounded-md bg-papel p-3 text-sm">
          <p className="mb-1 text-xs font-semibold text-tinta/60">Preview (you can fix names after adding)</p>
          <ul className="grid gap-x-6 gap-y-0.5 sm:grid-cols-2">
            {preview.slice(0, 12).map((l) => (
              <li key={l.id} className="truncate">
                <span className={`mr-2 inline-block w-4 text-xs font-bold ${l.sex === "F" ? "text-gumamela" : "text-pisara"}`}>{l.sex}</span>
                {learnerName(l)} {l.lrn && <span className="text-xs text-tinta/50">· {l.lrn}</span>}
              </li>
            ))}
          </ul>
          {preview.length > 12 && <p className="mt-1 text-xs text-tinta/55">…and {preview.length - 12} more</p>}
        </div>
      )}
    </section>
  );
}
