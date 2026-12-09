"use client";
// My Classes: one learner list per class, shared by the class records, SF2 attendance, and SF9 report cards.
import Link from "next/link";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "@/components/SessionProvider";
import { CalendarIcon, ChartIcon, ReportCardIcon, SettingsIcon, UsersIcon } from "@/components/Icons";
import LearnersTab from "@/components/classes/LearnersTab";
import RecordsTab from "@/components/classes/RecordsTab";
import AttendanceTab from "@/components/classes/AttendanceTab";
import GradesTab from "@/components/classes/GradesTab";
import SettingsTab from "@/components/classes/SettingsTab";
import { getSupabase } from "@/lib/supabaseClient";
import { GRADE_LEVELS, classTitle, newClassData } from "@/lib/classRecord";
import { currentSchoolYear } from "@/lib/itemAnalysis";

const SETUP_NOTE = "My Classes needs a one-time setup: run supabase/classes.sql in the Supabase SQL Editor.";
const notSetUpError = (error) =>
  Boolean(error) &&
  (error.code === "PGRST205" || error.code === "42P01" || (/classes/.test(error.message ?? "") && /schema cache|does not exist/.test(error.message ?? "")));

const TABS = [
  { id: "learners", label: "Learners", Icon: UsersIcon },
  { id: "records", label: "Class Records", Icon: ChartIcon },
  { id: "attendance", label: "Attendance (SF2)", Icon: CalendarIcon },
  { id: "grades", label: "Term Grades (SF9)", Icon: ReportCardIcon },
  { id: "settings", label: "Settings", Icon: SettingsIcon },
];

export default function ClassesPage() {
  return (
    <Suspense fallback={null}>
      <Classes />
    </Suspense>
  );
}

function Classes() {
  const id = useSearchParams().get("id");
  return id ? <ClassEditor key={id} id={id} /> : <ClassList />;
}

// ---------- List of classes ----------

async function fetchClasses() {
  const { data, error } = await getSupabase()
    .from("classes")
    .select("id, school_year, grade_level, section, updated_at, learners:data->learners")
    .order("updated_at", { ascending: false });
  return { list: data ?? [], error };
}

function ClassList() {
  const router = useRouter();
  const { user, profile } = useSession();
  const [list, setList] = useState(null);
  const [problem, setProblem] = useState("");
  const [form, setForm] = useState({ grade_level: "Grade 4", section: "", school_year: currentSchoolYear() });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    fetchClasses().then(({ list, error }) => {
      if (!active) return;
      setList(list);
      if (error) setProblem(notSetUpError(error) ? SETUP_NOTE : `Your classes could not be loaded: ${error.message}`);
    });
    return () => {
      active = false;
    };
  }, []);

  async function create(event) {
    event.preventDefault();
    if (!form.section.trim()) return setProblem("Type the section name.");
    setBusy(true);
    const { data, error } = await getSupabase()
      .from("classes")
      .insert({
        user_id: user.id,
        grade_level: form.grade_level,
        section: form.section.trim(),
        school_year: form.school_year.trim(),
        data: newClassData(form.grade_level, profile),
      })
      .select("id")
      .single();
    setBusy(false);
    if (error) return setProblem(notSetUpError(error) ? SETUP_NOTE : `The class could not be made: ${error.message}`);
    router.push(`/dashboard/classes?id=${data.id}`);
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="font-display text-3xl">My Classes</h1>
        <p className="mt-1 text-tinta/60">
          Type your learners once. Their names flow into your class records, monthly SF2 attendance, and SF9 report cards.
        </p>
      </div>

      {problem && <p className={problem === SETUP_NOTE ? "alert-info" : "alert-error"}>{problem}</p>}

      <form onSubmit={create} className="card grid gap-4 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
        <div>
          <label className="label" htmlFor="nc-grade">Grade level</label>
          <select id="nc-grade" className="input" value={form.grade_level} onChange={(e) => setForm({ ...form, grade_level: e.target.value })}>
            {GRADE_LEVELS.map((g) => <option key={g}>{g}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="nc-section">Section</label>
          <input id="nc-section" className="input" maxLength={80} placeholder="Sampaguita" value={form.section}
            onChange={(e) => setForm({ ...form, section: e.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor="nc-sy">School year</label>
          <input id="nc-sy" className="input" maxLength={20} value={form.school_year} onChange={(e) => setForm({ ...form, school_year: e.target.value })} />
        </div>
        <button className="btn-primary" disabled={busy}>{busy ? "Making…" : "New class"}</button>
      </form>

      {list === null ? (
        <p className="text-sm text-tinta/60">Loading your classes…</p>
      ) : list.length === 0 ? (
        !problem && <p className="card text-sm text-tinta/60">No classes yet. Make your first one above.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((c) => {
            const n = Array.isArray(c.learners) ? c.learners.length : 0;
            const boys = Array.isArray(c.learners) ? c.learners.filter((l) => l.sex !== "F").length : 0;
            return (
              <li key={c.id}>
                <Link href={`/dashboard/classes?id=${c.id}`} className="card flex items-start gap-3 transition hover:border-pisara/40 hover:shadow-md">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-pisara-light text-pisara">
                    <UsersIcon size={22} />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold leading-snug">{classTitle(c)}</span>
                    <span className="block text-xs text-tinta/55">SY {c.school_year}</span>
                    <span className="mt-1 block text-xs text-pisara">
                      {n ? `${n} learner${n === 1 ? "" : "s"} · ${boys} boys, ${n - boys} girls` : "No learners yet"}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

// ---------- One class ----------

function ClassEditor({ id }) {
  const router = useRouter();
  const params = useSearchParams();
  const tab = TABS.some((t) => t.id === params.get("tab")) ? params.get("tab") : "learners";
  const [cls, setCls] = useState(null);
  const [problem, setProblem] = useState("");
  const [saveState, setSaveState] = useState("saved"); // saved | unsaved | saving | error
  const [changes, setChanges] = useState(0);

  useEffect(() => {
    let active = true;
    getSupabase()
      .from("classes")
      .select("*")
      .eq("id", id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setProblem(notSetUpError(error) ? SETUP_NOTE : `This class could not be opened: ${error.message}`);
        else if (!data) setProblem("This class could not be found.");
        else setCls({ ...data, data: data.data ?? {} });
      });
    return () => {
      active = false;
    };
  }, [id]);

  // Every change goes through here: mutate(draftData, draftClass) edits a fresh copy.
  const update = useCallback((mutate) => {
    setCls((c) => {
      const next = { ...c, data: structuredClone(c.data) };
      mutate(next.data, next);
      return next;
    });
    setSaveState("unsaved");
    setChanges((n) => n + 1);
  }, []);

  // Saves automatically a moment after the last change.
  useEffect(() => {
    if (!changes || !cls) return;
    const timer = setTimeout(async () => {
      setSaveState("saving");
      const { error } = await getSupabase()
        .from("classes")
        .update({ data: cls.data, section: cls.section, school_year: cls.school_year })
        .eq("id", cls.id);
      setSaveState(error ? "error" : "saved");
      if (error) setProblem(`Your latest changes could not be saved: ${error.message}. Check your connection; KaGuro will try again on your next change.`);
      else setProblem("");
    }, 900);
    return () => clearTimeout(timer);
  }, [changes, cls]);

  // Warn before leaving with changes that haven't reached the server yet.
  useEffect(() => {
    if (saveState === "saved") return;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [saveState]);

  const setTab = (next) => router.replace(`/dashboard/classes?id=${id}&tab=${next}`, { scroll: false });

  if (!cls)
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <Link href="/dashboard/classes" className="btn-ghost px-0">← My Classes</Link>
        {problem ? <p className={problem === SETUP_NOTE ? "alert-info" : "alert-error"}>{problem}</p> : <p className="text-sm text-tinta/60">Opening class…</p>}
      </div>
    );

  const learners = cls.data.learners ?? [];
  const stateText = { saved: "All changes saved", unsaved: "Saving soon…", saving: "Saving…", error: "Not saved" }[saveState];

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <Link href="/dashboard/classes" className="btn-ghost px-0">← My Classes</Link>
          <h1 className="font-display text-3xl leading-tight">{classTitle(cls)}</h1>
          <p className="text-sm text-tinta/60">
            SY {cls.school_year} · {learners.length} learner{learners.length === 1 ? "" : "s"}
          </p>
        </div>
        <p role="status" className={`text-sm ${saveState === "error" ? "font-semibold text-gumamela" : "text-tinta/55"}`}>
          {stateText}
        </p>
      </div>

      {problem && <p className="alert-error">{problem}</p>}

      <nav className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1" aria-label="Class sections">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            aria-current={tab === t.id ? "page" : undefined}
            className={`flex shrink-0 items-center gap-2 rounded-md border px-3 py-2 text-sm font-semibold transition ${
              tab === t.id ? "border-pisara bg-pisara text-white" : "border-tinta/10 bg-white text-tinta/70 hover:border-pisara/40 hover:text-pisara"
            }`}
          >
            <t.Icon size={16} /> {t.label}
          </button>
        ))}
      </nav>

      {tab === "learners" && <LearnersTab cls={cls} update={update} />}
      {tab === "records" && <RecordsTab cls={cls} update={update} goTo={setTab} />}
      {tab === "attendance" && <AttendanceTab cls={cls} update={update} goTo={setTab} />}
      {tab === "grades" && <GradesTab cls={cls} update={update} goTo={setTab} />}
      {tab === "settings" && <SettingsTab cls={cls} update={update} />}
    </div>
  );
}
