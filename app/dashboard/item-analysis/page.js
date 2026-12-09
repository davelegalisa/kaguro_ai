"use client";
// Item Analysis and MPS: the teacher types how many learners got each item right.
// KaGuro works out each item's difficulty, the Mean Percentage Score, and the mastery level,
// then saves the report to My Library and downloads it as an Excel file.
import Link from "next/link";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "@/components/SessionProvider";
import { ChartIcon, DownloadIcon } from "@/components/Icons";
import { getSupabase } from "@/lib/supabaseClient";
import { GRADE_LEVELS, SUBJECTS, TERMS } from "@/lib/options";
import { subjectsFor } from "@/lib/worksheetFolders";
import {
  analyze,
  LEAST_LEARNED_BELOW,
  MASTERY_LEVELS,
  MAX_ITEMS,
  newReport,
  problemsWith,
  reportTitle,
} from "@/lib/itemAnalysis";

const TYPE = "item_analysis";
const DEFAULTS_KEY = "kaguro.itemAnalysis.defaults"; // remembers district and position on this device

function rememberedDefaults() {
  try {
    return JSON.parse(window.localStorage.getItem(DEFAULTS_KEY) || "{}");
  } catch {
    return {};
  }
}
function rememberDefaults(report) {
  try {
    window.localStorage.setItem(DEFAULTS_KEY, JSON.stringify({ district: report.district, position: report.position }));
  } catch {
    // Private browsing: nothing to remember.
  }
}

async function fetchReport(id) {
  const { data } = await getSupabase().from("resources").select("id, type, content").eq("id", id).maybeSingle();
  return data?.type === TYPE ? data : null;
}
async function fetchSaved() {
  const { data } = await getSupabase()
    .from("resources")
    .select("id, title, subject, updated_at")
    .eq("type", TYPE)
    .order("updated_at", { ascending: false })
    .limit(6);
  return data ?? [];
}

// Colors for each mastery level, using the flag palette.
const LEVEL_STYLE = {
  M: "bg-pisara text-white",
  CAM: "bg-pisara-light text-pisara",
  MTM: "bg-pisara-light text-pisara",
  AM: "bg-banig-light text-banig-dark",
  LM: "bg-gumamela-light text-gumamela",
  VLM: "bg-gumamela-light text-gumamela",
  ANM: "bg-gumamela text-white",
};
const BAR_COLOR = (percent) => (percent >= LEAST_LEARNED_BELOW ? "bg-pisara" : percent >= 35 ? "bg-banig" : "bg-gumamela");

export default function ItemAnalysisPage() {
  return (
    <Suspense fallback={null}>
      <ItemAnalysis />
    </Suspense>
  );
}

function ItemAnalysis() {
  const id = useSearchParams().get("id");
  const [fresh, setFresh] = useState(0);
  const [savedHere, setSavedHere] = useState(null); // a new report that was just saved on this screen
  const [prevId, setPrevId] = useState(id);
  if (id !== prevId) {
    // The address changed. Leaving the just-saved report means it's an ordinary saved report again.
    setPrevId(id);
    if (savedHere && prevId === savedHere) setSavedHere(null);
  }
  // A new key starts a blank report or loads another saved one. Saving a new report
  // puts its id in the address but keeps the same editor, so nothing reloads.
  const key = `${id && id !== savedHere ? id : "new"}-${fresh}`;
  return (
    <ReportEditor
      key={key}
      id={id && id !== savedHere ? id : null}
      onSavedNew={setSavedHere}
      onNew={() => setFresh((n) => n + 1)}
    />
  );
}

function ReportEditor({ id: openId, onNew, onSavedNew }) {
  const router = useRouter();
  const [id] = useState(openId); // the report this editor opened with (null for a new one)
  const { user, profile } = useSession();
  const [report, setReport] = useState(() => ({ ...newReport(profile), ...rememberedDefaults() }));
  const [savedId, setSavedId] = useState(id);
  const [loading, setLoading] = useState(Boolean(id));
  const [status, setStatus] = useState(id ? "" : "Not saved yet");
  const [busy, setBusy] = useState("");
  const [saved, setSaved] = useState([]);

  useEffect(() => {
    let active = true;
    fetchSaved().then((list) => active && setSaved(list));
    if (id)
      fetchReport(id).then((row) => {
        if (!active) return;
        if (row) {
          setReport((blank) => ({ ...blank, ...row.content }));
          setStatus("Saved");
        } else setStatus("That report could not be found. You can start a new one.");
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const update = useCallback((patch) => {
    setReport((r) => ({ ...r, ...patch }));
    setStatus((s) => (s === "Saved" || s === "Saved to My Library" ? "Unsaved changes" : s));
  }, []);

  const problems = useMemo(() => problemsWith(report), [report]);
  const result = useMemo(() => (problems.length ? null : analyze(report)), [report, problems]);
  const learners = (Number(report.boys) || 0) + (Number(report.girls) || 0);

  async function save() {
    if (!String(report.exam).trim()) return setStatus("Type the exam name first.");
    setBusy("save");
    rememberDefaults(report);
    const row = {
      type: TYPE,
      title: reportTitle(report),
      grade_level: report.grade_level,
      subject: report.subject?.trim() || null,
      language: null,
      input: {},
      content: report,
    };
    const supabase = getSupabase();
    const { data, error } = savedId
      ? await supabase.from("resources").update(row).eq("id", savedId).select("id").single()
      : await supabase.from("resources").insert({ ...row, user_id: user.id }).select("id").single();
    setBusy("");
    if (error) {
      const notSetUp = error.code === "23514" || /check constraint/i.test(error.message);
      return setStatus(
        notSetUp
          ? "Saving isn't turned on yet (run supabase/item-analysis.sql in Supabase). You can still download the Excel file."
          : `Could not save: ${error.message}`
      );
    }
    setStatus("Saved to My Library");
    fetchSaved().then(setSaved);
    if (!savedId) {
      setSavedId(data.id);
      onSavedNew(data.id);
      window.history.replaceState(null, "", `/dashboard/item-analysis?id=${data.id}`);
    }
  }

  async function download() {
    if (problems.length) return setStatus("Fix the items marked in red first.");
    setBusy("download");
    rememberDefaults(report);
    try {
      const { downloadItemAnalysis } = await import("@/lib/exportItemAnalysis");
      await downloadItemAnalysis(report);
    } catch (error) {
      console.error(error);
      setStatus(`Download failed: ${error.message}`);
    }
    setBusy("");
  }

  function startNew() {
    if (status === "Unsaved changes" || (!savedId && report.items.some((v) => v !== "")))
      if (!window.confirm("Start a new report? Changes you haven't saved will be lost.")) return;
    onNew();
    if (savedId) router.push("/dashboard/item-analysis");
  }

  if (loading) return <p className="text-sm text-tinta/60">Loading report…</p>;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-display text-3xl">Item Analysis &amp; MPS</h1>
        <p className="mt-1 text-tinta/60">
          Type how many learners got each item right. KaGuro works out each item&apos;s difficulty, the Mean Percentage
          Score, and the mastery level, ready for your reports.
        </p>
      </div>

      {/* Toolbar */}
      {/* On phones: status on its own line, then one row of short buttons. */}
      <div className="card sticky top-[4.5rem] z-10 md:top-2 flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 sm:px-5">
        <p className="w-full min-w-0 text-sm text-tinta/60 sm:mr-auto sm:w-auto" role="status">{status}</p>
        <button type="button" className="btn-ghost" onClick={startNew}>
          New<span className="hidden sm:inline"> report</span>
        </button>
        <button type="button" className="btn-secondary ml-auto px-3 sm:ml-0 sm:px-4" onClick={download} disabled={busy !== ""}>
          <DownloadIcon size={16} />
          {busy === "download" ? "Preparing…" : <span>Download<span className="hidden sm:inline"> Excel</span></span>}
        </button>
        <button type="button" className="btn-primary px-3 sm:px-4" onClick={save} disabled={busy !== ""}>
          {busy === "save" ? "Saving…" : <span>Save<span className="hidden sm:inline"> to My Library</span></span>}
        </button>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          <ExamDetails report={report} update={update} />
          <LearnersAndItems report={report} update={update} learners={learners} />
          <ItemCounts report={report} update={update} learners={learners} />
          <HeaderAndSignatures report={report} update={update} />
        </div>
        <aside className="space-y-6 lg:sticky lg:top-24">
          <ResultsSummary result={result} problems={problems} />
          {saved.length > 0 && <SavedReports saved={saved} current={savedId} />}
        </aside>
      </div>

      {result && <ItemTable result={result} />}
    </div>
  );
}

// ---------- Form sections ----------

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

function ExamDetails({ report, update }) {
  const subjects = [...new Set([...subjectsFor(report.grade_level), ...SUBJECTS])];
  return (
    <section className="card space-y-4">
      <h2 className="font-semibold">Exam details</h2>
      <Field id="ia-exam" label="Exam name">
        <input id="ia-exam" className="input" value={report.exam} maxLength={150}
          placeholder="First Term Examination in Science 4" onChange={(e) => update({ exam: e.target.value })} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Field id="ia-grade" label="Grade level">
          <select id="ia-grade" className="input" value={report.grade_level} onChange={(e) => update({ grade_level: e.target.value })}>
            {GRADE_LEVELS.map((g) => <option key={g}>{g}</option>)}
          </select>
        </Field>
        <Field id="ia-section" label="Section">
          <input id="ia-section" className="input" value={report.section} maxLength={60} placeholder="Sampaguita"
            onChange={(e) => update({ section: e.target.value })} />
        </Field>
        <Field id="ia-subject" label="Subject">
          <input id="ia-subject" className="input" list="ia-subjects" value={report.subject} maxLength={80} placeholder="Science"
            onChange={(e) => update({ subject: e.target.value })} />
          <datalist id="ia-subjects">{subjects.map((s) => <option key={s} value={s} />)}</datalist>
        </Field>
        <Field id="ia-term" label="Term">
          <select id="ia-term" className="input" value={report.term} onChange={(e) => update({ term: e.target.value })}>
            {TERMS.map((t) => <option key={t}>{t}</option>)}
          </select>
        </Field>
        <Field id="ia-sy" label="School year">
          <input id="ia-sy" className="input" value={report.school_year} maxLength={20}
            onChange={(e) => update({ school_year: e.target.value })} />
        </Field>
      </div>
    </section>
  );
}

const wholeNumber = (text) => text.replace(/[^\d]/g, "").slice(0, 4);

function LearnersAndItems({ report, update, learners }) {
  const [itemText, setItemText] = useState(String(report.items.length));

  function setItemCount(text) {
    const clean = wholeNumber(text).slice(0, 3);
    setItemText(clean);
    const n = Number(clean);
    if (n >= 1 && n <= MAX_ITEMS) {
      const items = report.items.slice(0, n);
      while (items.length < n) items.push("");
      update({ items });
    }
  }
  const itemCountBad = !(Number(itemText) >= 1 && Number(itemText) <= MAX_ITEMS);

  return (
    <section className="card space-y-4">
      <h2 className="font-semibold">Learners and items</h2>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Field id="ia-boys" label="Boys who took the test">
          <input id="ia-boys" className="input" inputMode="numeric" value={report.boys}
            onChange={(e) => update({ boys: wholeNumber(e.target.value) })} />
        </Field>
        <Field id="ia-girls" label="Girls who took the test">
          <input id="ia-girls" className="input" inputMode="numeric" value={report.girls}
            onChange={(e) => update({ girls: wholeNumber(e.target.value) })} />
        </Field>
        <div>
          <p className="label">Total learners</p>
          <p className="flex h-[42px] items-center font-display text-2xl text-pisara">{learners || "–"}</p>
        </div>
        <Field id="ia-items" label="Number of items">
          <input id="ia-items" className={`input ${itemCountBad ? "border-gumamela" : ""}`} inputMode="numeric"
            value={itemText} onChange={(e) => setItemCount(e.target.value)}
            onBlur={() => itemCountBad && setItemText(String(report.items.length))} />
        </Field>
      </div>
      {itemCountBad && <p className="text-xs text-gumamela">Type a number from 1 to {MAX_ITEMS}.</p>}
    </section>
  );
}

function ItemCounts({ report, update, learners }) {
  const boxes = useRef([]);

  function setItem(i, value) {
    const items = [...report.items];
    items[i] = wholeNumber(value);
    update({ items });
  }

  // Pasting a column or row of numbers (for example from Excel) fills the next items.
  function paste(i, event) {
    const numbers = event.clipboardData.getData("text").split(/[\s,;]+/).filter(Boolean);
    if (numbers.length < 2) return;
    event.preventDefault();
    const items = [...report.items];
    numbers.slice(0, items.length - i).forEach((n, k) => (items[i + k] = wholeNumber(n)));
    update({ items });
  }

  function next(i, event) {
    if (event.key !== "Enter") return;
    event.preventDefault();
    boxes.current[i + 1]?.focus();
    boxes.current[i + 1]?.select();
  }

  const filled = report.items.filter((v) => v !== "").length;

  return (
    <section className="card space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-semibold">How many learners got each item right?</h2>
        <p className="text-xs text-tinta/50">{filled} of {report.items.length} filled in</p>
      </div>
      <p className="text-sm text-tinta/60">
        Press Enter to go to the next item. You can also paste a column of numbers from Excel into any box.
      </p>
      <div className="grid grid-cols-5 gap-2 sm:grid-cols-8 md:grid-cols-10">
        {report.items.map((value, i) => {
          const bad = value !== "" && learners > 0 && Number(value) > learners;
          return (
            <label key={i} className="block text-center">
              <span className="mb-1 block text-[11px] font-semibold text-tinta/50">{i + 1}</span>
              <input
                ref={(el) => {
                  boxes.current[i] = el;
                }}
                className={`input px-1 py-1.5 text-center ${bad ? "border-gumamela bg-gumamela-light text-gumamela" : ""}`}
                inputMode="numeric"
                aria-label={`Item ${i + 1}: learners who got it right`}
                value={value}
                onChange={(e) => setItem(i, e.target.value)}
                onPaste={(e) => paste(i, e)}
                onKeyDown={(e) => next(i, e)}
              />
            </label>
          );
        })}
      </div>
    </section>
  );
}

function HeaderAndSignatures({ report, update }) {
  const fields = [
    ["region", "Region", "Region VIII – Eastern Visayas"],
    ["division", "Schools division", "Schools Division of Calbayog City"],
    ["district", "District", "Calbayog District I"],
    ["school", "School", "Sample Elementary School"],
    ["prepared_by", "Prepared by (teacher)", "Juan Dela Cruz"],
    ["position", "Position", "Teacher III"],
    ["noted_by", "Noted by (school head)", "Maria Santos"],
  ];
  return (
    <details className="card group">
      <summary className="cursor-pointer list-none font-semibold">
        Report header and signatures <span className="text-sm font-normal text-tinta/50 group-open:hidden">(tap to edit)</span>
      </summary>
      <p className="mt-2 text-sm text-tinta/60">
        Filled in from your school details on the Dashboard. Changes here apply to this report.
      </p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {fields.map(([key, label, placeholder]) => (
          <Field key={key} id={`ia-${key}`} label={label}>
            <input id={`ia-${key}`} className="input" value={report[key] ?? ""} placeholder={placeholder} maxLength={120}
              onChange={(e) => update({ [key]: e.target.value })} />
          </Field>
        ))}
      </div>
    </details>
  );
}

// ---------- Results ----------

function LevelBadge({ level, className = "" }) {
  return (
    <span className={`inline-block rounded-[3px] px-2 py-0.5 text-xs font-semibold ${LEVEL_STYLE[level.code]} ${className}`}>
      {level.label} ({level.code})
    </span>
  );
}

function ResultsSummary({ result, problems }) {
  if (!result)
    return (
      <section className="card space-y-3">
        <h2 className="flex items-center gap-2 font-semibold"><ChartIcon size={18} className="text-pisara" /> Results</h2>
        <p className="text-sm text-tinta/60">The MPS and mastery level appear here once everything is filled in.</p>
        <ul className="space-y-1 text-sm text-gumamela">
          {problems.slice(0, 4).map((p) => <li key={p}>• {p}</li>)}
        </ul>
      </section>
    );

  const { mps, mastery, mean, itemCount, learners, boys, girls, totalRight, leastLearned, byDifficulty } = result;
  return (
    <section className="card space-y-5">
      <div>
        <p className="text-xs font-bold uppercase tracking-wide text-tinta/50">Mean Percentage Score</p>
        <p className="font-display text-5xl text-pisara">{mps.toFixed(2)}%</p>
        <LevelBadge level={mastery} className="mt-2" />
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-tinta/10">
          <div className={`h-full ${BAR_COLOR(mps)}`} style={{ width: `${mps}%` }} />
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-3 text-sm">
        <Stat label="Learners" value={learners} note={`${boys} boys, ${girls} girls`} />
        <Stat label="Items" value={itemCount} />
        <Stat label="Mean score" value={mean.toFixed(2)} note={`out of ${itemCount}`} />
        <Stat label="Total correct" value={totalRight} />
      </dl>
      <div>
        <h3 className="text-sm font-semibold">
          Least learned items <span className="font-normal text-tinta/50">(below {LEAST_LEARNED_BELOW}% correct)</span>
        </h3>
        {leastLearned.length ? (
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {leastLearned.map((it) => (
              <li key={it.number} className="rounded-[3px] bg-gumamela-light px-2 py-0.5 text-xs font-semibold text-gumamela">
                Item {it.number} · {it.percent}%
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-sm text-tinta/60">None. Every item was answered correctly by at least {LEAST_LEARNED_BELOW}% of the class.</p>
        )}
      </div>
      <div>
        <h3 className="text-sm font-semibold">Items by difficulty</h3>
        <ul className="mt-2 space-y-1 text-sm">
          {byDifficulty.map((d) => (
            <li key={d.label} className="flex justify-between gap-3">
              <span className="text-tinta/70">{d.label}</span>
              <span className="font-semibold">{d.items.length}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Stat({ label, value, note }) {
  return (
    <div className="rounded-md bg-papel px-3 py-2">
      <dt className="text-xs text-tinta/55">{label}</dt>
      <dd className="font-display text-xl">{value}</dd>
      {note && <dd className="text-[11px] text-tinta/50">{note}</dd>}
    </div>
  );
}

function SavedReports({ saved, current }) {
  return (
    <section className="card">
      <h2 className="mb-2 text-sm font-semibold">Your saved reports</h2>
      <ul className="divide-y divide-tinta/10">
        {saved.map((s) => (
          <li key={s.id}>
            <Link href={`/dashboard/item-analysis?id=${s.id}`}
              className={`block py-2 text-sm hover:text-pisara ${s.id === current ? "font-semibold text-pisara" : ""}`}>
              {s.title}
              <span className="block text-xs font-normal text-tinta/50">
                {[s.subject, new Date(s.updated_at).toLocaleDateString("en-PH")].filter(Boolean).join(" · ")}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Link href="/dashboard/library" className="btn-ghost mt-1 px-0">All saved work →</Link>
    </section>
  );
}

function ItemTable({ result }) {
  return (
    <section className="card p-0">
      <div className="flex flex-wrap items-baseline justify-between gap-2 px-5 pt-5">
        <h2 className="font-semibold">Item-by-item results</h2>
        <p className="text-xs text-tinta/50">Rank 1 = least learned item</p>
      </div>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-papel text-left text-xs text-tinta/60">
            <tr>
              <th className="px-4 py-2 font-semibold">Item</th>
              <th className="px-2 py-2 text-center font-semibold">Got it right</th>
              <th className="px-2 py-2 text-center font-semibold">Got it wrong</th>
              <th className="px-2 py-2 font-semibold">% correct</th>
              <th className="px-2 py-2 text-center font-semibold">Difficulty index</th>
              <th className="px-2 py-2 font-semibold">Difficulty</th>
              <th className="px-2 py-2 font-semibold">Mastery level</th>
              <th className="px-2 py-2 text-center font-semibold">Rank</th>
              <th className="px-4 py-2 font-semibold">Remarks</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-tinta/10">
            {result.items.map((it) => (
              <tr key={it.number}>
                <td className="px-4 py-2 font-semibold">{it.number}</td>
                <td className="px-2 py-2 text-center">{it.right}</td>
                <td className="px-2 py-2 text-center">{it.wrong}</td>
                <td className="px-2 py-2">
                  <span className="flex items-center gap-2">
                    <span className="w-12 tabular-nums">{it.percent.toFixed(2)}</span>
                    <span className="hidden h-1.5 w-16 overflow-hidden rounded-full bg-tinta/10 sm:block">
                      <span className={`block h-full ${BAR_COLOR(it.percent)}`} style={{ width: `${it.percent}%` }} />
                    </span>
                  </span>
                </td>
                <td className="px-2 py-2 text-center tabular-nums">{it.p.toFixed(2)}</td>
                <td className="px-2 py-2">{it.difficulty}</td>
                <td className="px-2 py-2"><LevelBadge level={it.mastery} /></td>
                <td className="px-2 py-2 text-center">{it.rank}</td>
                <td className={`px-4 py-2 font-semibold ${it.leastLearned ? "text-gumamela" : "text-tinta/60"}`}>
                  {it.leastLearned ? "Least Learned" : "Learned"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="border-t border-tinta/10 px-5 py-4 text-xs text-tinta/55">
        <p className="font-semibold text-tinta/70">DepEd mastery level scale</p>
        <p className="mt-1">
          {MASTERY_LEVELS.map((l) => `${l.range} ${l.label} (${l.code})`).join(" · ")}
        </p>
        <p className="mt-2">
          Difficulty index = learners who got the item right ÷ learners who took the test. Items answered correctly by fewer than {LEAST_LEARNED_BELOW}% of the class are marked Least Learned.
        </p>
      </div>
    </section>
  );
}
