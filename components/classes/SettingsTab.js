"use client";
// Class details, school header for the forms, school calendar, grading, and subjects with weights.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabaseClient";
import { WEIGHT_PRESETS, calendarOf, defaultCalendar, gradingFor, newId, usesNumericGrades, weightTotal } from "@/lib/classRecord";

const small = "w-full rounded-[3px] border border-tinta/15 bg-white px-2 py-1.5 text-sm focus:border-pisara focus:outline-none";

function Field({ id, label, hint, children }) {
  return (
    <div>
      <label className="label" htmlFor={id}>
        {label} {hint && <span className="font-normal text-tinta/50">{hint}</span>}
      </label>
      {children}
    </div>
  );
}

export default function SettingsTab({ cls, update }) {
  const router = useRouter();
  const d = cls.data;
  const cal = calendarOf(cls);
  const subjects = d.subjects ?? [];
  const grading = gradingFor(cls);
  const [deleting, setDeleting] = useState(false);

  const setField = (key, value) => update((data) => (data[key] = value));
  const setSubject = (id, patch) =>
    update((data) => {
      const s = data.subjects.find((x) => x.id === id);
      if (s) Object.assign(s, patch);
    });

  function applyPreset(id, presetId) {
    const p = WEIGHT_PRESETS.find((x) => x.id === presetId);
    if (p) setSubject(id, { weights: { ww: p.ww, pt: p.pt, ex: p.ex }, exMode: p.exMode });
  }
  function move(i, dir) {
    update((data) => {
      const j = i + dir;
      if (j < 0 || j >= data.subjects.length) return;
      [data.subjects[i], data.subjects[j]] = [data.subjects[j], data.subjects[i]];
    });
  }
  function removeSubject(s) {
    const hasScores = Object.values(d.records?.[s.id] ?? {}).some((t) => Object.keys(t.scores ?? {}).length);
    if (!window.confirm(`Remove ${s.name}${hasScores ? " and all of its scores" : ""} from this class?`)) return;
    update((data) => {
      data.subjects = data.subjects.filter((x) => x.id !== s.id);
      delete data.records?.[s.id];
    });
  }
  function addSubject() {
    update((data) => {
      data.subjects = [...(data.subjects ?? []), { id: newId(), name: "New subject", weights: { ww: 20, pt: 50, ex: 30 }, exMode: "st+te" }];
    });
  }

  async function deleteClass() {
    if (!window.confirm(`Delete ${cls.grade_level} – ${cls.section}? Its learners, scores, and attendance are deleted for good.`)) return;
    setDeleting(true);
    const { error } = await getSupabase().from("classes").delete().eq("id", cls.id);
    setDeleting(false);
    if (error) return window.alert(`The class could not be deleted: ${error.message}`);
    router.push("/dashboard/classes");
  }

  return (
    <div className="space-y-5">
      <section className="card space-y-4">
        <h2 className="font-semibold">Class</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field id="cs-grade" label="Grade level">
            <input id="cs-grade" className="input bg-papel" value={cls.grade_level} readOnly />
          </Field>
          <Field id="cs-section" label="Section">
            <input id="cs-section" className="input" maxLength={80} value={cls.section}
              onChange={(e) => update((_, c) => (c.section = e.target.value))} />
          </Field>
          <Field id="cs-sy" label="School year">
            <input id="cs-sy" className="input" maxLength={20} value={cls.school_year}
              onChange={(e) => update((_, c) => (c.school_year = e.target.value))} />
          </Field>
        </div>
      </section>

      <section className="card space-y-4">
        <div>
          <h2 className="font-semibold">School details on the forms</h2>
          <p className="text-sm text-tinta/60">Shown at the top of the class record, SF2, and SF9.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {[
            ["region", "Region", "Region VIII – Eastern Visayas"],
            ["division", "Schools division", "Schools Division of Calbayog City"],
            ["district", "District", "Calbayog District I"],
            ["school_name", "School", "Sample Elementary School"],
            ["school_id", "School ID", "123456"],
            ["adviser", "Adviser / teacher", "Juan Dela Cruz"],
            ["school_head", "School head", "Maria Santos"],
          ].map(([key, label, placeholder]) => (
            <Field key={key} id={`cs-${key}`} label={label}>
              <input id={`cs-${key}`} className="input" maxLength={120} placeholder={placeholder} value={d[key] ?? ""}
                onChange={(e) => setField(key, key === "school_id" ? e.target.value.replace(/\D/g, "").slice(0, 6) : e.target.value)} />
            </Field>
          ))}
        </div>
      </section>

      <section className="card space-y-4">
        <div>
          <h2 className="font-semibold">School calendar and grading</h2>
          <p className="text-sm text-tinta/60">
            SY 2026–2027 runs from June 8, 2026 to April 8, 2027. Mark holidays and class suspensions on the Attendance tab.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field id="cs-start" label="First day of classes">
            <input id="cs-start" type="date" className="input" value={cal.start}
              onChange={(e) => update((data) => (data.calendar = { ...calendarOf(cls), start: e.target.value }))} />
          </Field>
          <Field id="cs-end" label="Last day of classes">
            <input id="cs-end" type="date" className="input" value={cal.end}
              onChange={(e) => update((data) => (data.calendar = { ...calendarOf(cls), end: e.target.value }))} />
          </Field>
          {usesNumericGrades(cls.grade_level) && (
            <Field id="cs-grading" label="Term grades">
              <select id="cs-grading" className="input" value={d.grading ?? "auto"}
                onChange={(e) => setField("grading", e.target.value === "auto" ? undefined : e.target.value)}>
                <option value="auto">By school year ({grading === "zero" ? "zero-based" : "adjusted transmutation"})</option>
                <option value="adjusted">Adjusted transmutation (SY 2026–2027)</option>
                <option value="zero">Zero-based, no transmutation (SY 2027–2028)</option>
              </select>
            </Field>
          )}
        </div>
        {d.calendar && (
          <button type="button" className="btn-ghost px-0" onClick={() => update((data) => delete data.calendar)}>
            Reset to {defaultCalendar(cls.school_year).start} – {defaultCalendar(cls.school_year).end}
          </button>
        )}
      </section>

      {usesNumericGrades(cls.grade_level) && (
        <section className="card space-y-4">
          <div>
            <h2 className="font-semibold">Subjects and weights</h2>
            <p className="text-sm text-tinta/60">
              Filled in from DepEd Order No. 015, s. 2026. Grades 4–10: 20/50/30 for most learning areas, 20/60/20 for EPP/TLE and MAPEH. Check the
              weights for other grade levels against your school&apos;s guidance. Subjects marked MAPEH are averaged into one MAPEH grade on the SF9.
            </p>
          </div>
          <ul className="space-y-3">
            {subjects.map((s, i) => {
              const total = weightTotal(s);
              return (
                <li key={s.id} className="rounded-md border border-tinta/10 p-3">
                  <div className="grid gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1.6fr)_repeat(3,64px)_auto]">
                    <Field id={`sub-${s.id}`} label="Subject">
                      <input id={`sub-${s.id}`} className={small} maxLength={80} value={s.name} onChange={(e) => setSubject(s.id, { name: e.target.value })} />
                    </Field>
                    <Field id={`pre-${s.id}`} label="Weights preset">
                      <select id={`pre-${s.id}`} className={small} value=""
                        onChange={(e) => applyPreset(s.id, e.target.value)}>
                        <option value="">Choose a preset…</option>
                        {WEIGHT_PRESETS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                      </select>
                    </Field>
                    {["ww", "pt", "ex"].map((k) => (
                      <Field key={k} id={`${k}-${s.id}`} label={`${k.toUpperCase()} %`}>
                        <input id={`${k}-${s.id}`} className={small} inputMode="numeric" value={s.weights?.[k] ?? ""}
                          onChange={(e) => setSubject(s.id, { weights: { ...s.weights, [k]: Number(e.target.value.replace(/\D/g, "").slice(0, 3)) || 0 } })} />
                      </Field>
                    ))}
                    <div className="flex items-end gap-1">
                      <button type="button" className="btn-ghost" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${s.name} up`}>↑</button>
                      <button type="button" className="btn-ghost" onClick={() => move(i, 1)} disabled={i === subjects.length - 1} aria-label={`Move ${s.name} down`}>↓</button>
                      <button type="button" className="btn-ghost text-gumamela" onClick={() => removeSubject(s)} aria-label={`Remove ${s.name}`}>Remove</button>
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-4 text-sm">
                    <label className="flex items-center gap-2">
                      <span className="text-tinta/60">Examinations:</span>
                      <select className="rounded-[3px] border border-tinta/15 px-2 py-1 text-sm" value={s.exMode ?? "st+te"}
                        onChange={(e) => setSubject(s.id, { exMode: e.target.value })}>
                        <option value="st+te">2 summative tests + term exam (30/30/40)</option>
                        <option value="te">Term exam only</option>
                        <option value="none">No exams</option>
                      </select>
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={s.group === "MAPEH"} onChange={(e) => setSubject(s.id, { group: e.target.checked ? "MAPEH" : undefined })} />
                      Part of MAPEH
                    </label>
                    <span className={`ml-auto text-xs font-semibold ${total === 100 ? "text-tinta/50" : "text-gumamela"}`}>Total {total}%</span>
                  </div>
                </li>
              );
            })}
          </ul>
          <button type="button" className="btn-secondary" onClick={addSubject}>Add subject</button>
        </section>
      )}

      <section className="card flex flex-wrap items-center justify-between gap-3 border-gumamela/30">
        <div>
          <h2 className="font-semibold text-gumamela">Delete this class</h2>
          <p className="text-sm text-tinta/60">Removes the class list, scores, attendance, and ratings. This can&apos;t be undone.</p>
        </div>
        <button type="button" className="btn-secondary border-gumamela text-gumamela" onClick={deleteClass} disabled={deleting}>
          {deleting ? "Deleting…" : "Delete class"}
        </button>
      </section>
    </div>
  );
}
