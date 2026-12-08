"use client";
// The assessment / lesson plan / slides generator form.
import { useEffect, useState } from "react";
import {
  DIFFICULTY_MIX,
  GRADE_LEVELS,
  LANGUAGES,
  QUESTION_TYPES,
  RESOURCE_TYPES,
  SUBJECTS,
  TERMS,
  TEST_TYPES,
} from "@/lib/options";

const DEFAULTS = {
  type: "assessment",
  gradeLevel: "Grade 4",
  subject: "Science",
  term: "First Term",
  week: "",
  competency: "",
  competencyCode: "",
  language: "English",
  localContext: "",
  extraInstructions: "",
  itemCount: 20,
  questionTypes: ["multiple_choice", "true_or_false", "identification"],
  difficultyMix: "60-30-10",
  testType: "Summative Test",
  ai: "",
  minutes: 50,
  slideCount: 10,
  days: 5,
};

const REMEMBERED = ["gradeLevel", "subject", "term", "language", "localContext", "ai"];

// Names and short notes shown on the "AI to use" buttons.
const AI_CHOICES = {
  gemini: { name: "Gemini", note: "Google's AI" },
  groq: { name: "Groq", note: "fast, free open models" },
  openrouter: { name: "OpenRouter", note: "many AI models" },
  zai: { name: "Z.ai", note: "free GLM models" },
};
const STORAGE_KEY = "kaguro-form";

// The teacher's usual grade, subject, and language, remembered on this device.
function savedChoices() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  } catch {
    return {};
  }
}

export default function GeneratorForm({ initialType, busy, onSubmit, refreshKey = 0 }) {
  const [form, setForm] = useState(() => {
    const saved = savedChoices();
    if (!LANGUAGES.some((l) => l.id === saved.language)) delete saved.language; // e.g. Waray, no longer offered
    return { ...DEFAULTS, ...saved, type: initialType || DEFAULTS.type };
  });
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  // Which AIs are set up (they need an API key) and which have used up their free limit for now.
  // The choice only shows when there are two. A used-up AI is greyed out until its limit resets.
  const [engines, setEngines] = useState([]);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let active = true;
    let timer;
    fetch("/api/engines", { cache: "no-store" })
      .then((response) => response.json())
      .then((data) => {
        if (!active) return;
        const list = data.engines ?? [];
        setEngines(list);
        const open = list.filter((e) => !e.blockedUntil);
        setForm((f) => {
          if (open.some((e) => e.id === f.ai)) return f;
          return { ...f, ai: open[0]?.id ?? data.default };
        });
        // Check again as soon as the first used-up AI is due back.
        const times = list.filter((e) => e.blockedUntil).map((e) => new Date(e.blockedUntil).getTime());
        if (times.length) {
          const wait = Math.max(5000, Math.min(...times) - Date.now() + 2000);
          timer = setTimeout(() => setTick((t) => t + 1), Math.min(wait, 2 ** 31 - 1));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [refreshKey, tick]);
  const usedUp = engines.filter((e) => e.blockedUntil);

  function toggleQuestionType(id) {
    set(
      "questionTypes",
      form.questionTypes.includes(id)
        ? form.questionTypes.filter((q) => q !== id)
        : QUESTION_TYPES.map((q) => q.id).filter((q) => q === id || form.questionTypes.includes(q))
    );
  }

  function handleSubmit(event) {
    event.preventDefault();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries(REMEMBERED.map((k) => [k, form[k]]))));
    } catch {}
    onSubmit(form);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* 1. What to make */}
      <fieldset className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
        <legend className="label mb-2">What do you want to make?</legend>
        {RESOURCE_TYPES.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => set("type", t.id)}
            className={`rounded-md border p-4 text-left transition ${
              form.type === t.id ? "border-pisara bg-pisara-light" : "border-tinta/15 bg-white hover:border-pisara/50"
            }`}
          >
            <span className="block font-semibold">{t.label}</span>
            <span className="mt-1 block text-xs text-tinta/60">{t.description}</span>
          </button>
        ))}
      </fieldset>

      {/* 2. Curriculum details */}
      <div className="card grid gap-4 md:grid-cols-4">
        <Select label="Grade level" value={form.gradeLevel} options={GRADE_LEVELS} onChange={(v) => set("gradeLevel", v)} />
        <Select label="Learning area" value={form.subject} options={SUBJECTS} onChange={(v) => set("subject", v)} />
        <Select label="Term" value={form.term} options={TERMS} onChange={(v) => set("term", v)} />
        <div>
          <label className="label" htmlFor="week">Week (optional)</label>
          <input id="week" className="input" value={form.week} onChange={(e) => set("week", e.target.value)} placeholder="e.g. 3" />
        </div>

        <div className="md:col-span-3">
          <label className="label" htmlFor="competency">
            {form.type === "assessment" ? "Learning competencies" : "Learning competency"}
          </label>
          <textarea id="competency" className={`input ${form.type === "assessment" ? "min-h-32" : "min-h-24"}`} required value={form.competency}
            onChange={(e) => set("competency", e.target.value)}
            placeholder={
              form.type === "assessment"
                ? "Paste one competency per line. For a periodical exam, list every competency it covers."
                : "Paste the learning competency from the MATATAG curriculum guide"
            } />
          {form.type === "assessment" && (
            <p className="mt-1 text-xs text-tinta/60">
              One competency per line. Each one becomes a row in the Table of Specifications.
            </p>
          )}
        </div>
        <div>
          <label className="label" htmlFor="code">Competency code (optional)</label>
          <input id="code" className="input" value={form.competencyCode}
            onChange={(e) => set("competencyCode", e.target.value)} placeholder="Leave blank if none" />
        </div>
      </div>

      {/* 3. Language and localization */}
      <div className="card grid gap-4 md:grid-cols-2">
        <div>
          <span className="label">Output language</span>
          <div className="flex flex-wrap gap-2">
            {LANGUAGES.map((l) => (
              <button key={l.id} type="button" onClick={() => set("language", l.id)}
                className={`rounded-[4px] border px-4 py-1.5 text-sm font-semibold transition ${
                  form.language === l.id ? "border-pisara bg-pisara text-white" : "border-tinta/15 bg-white"
                }`}>
                {l.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="label" htmlFor="local">Local context for examples</label>
          <input id="local" className="input" value={form.localContext}
            onChange={(e) => set("localContext", e.target.value)}
            placeholder="e.g. a fishing barangay in Samar" />
        </div>
        {engines.length > 1 && (
          <div className="md:col-span-2">
            <span className="label">AI to use</span>
            <div className="flex flex-wrap gap-2">
              {engines.map((e) =>
                e.blockedUntil ? (
                  <button key={e.id} type="button" disabled aria-disabled="true"
                    title={`Free limit reached. Back at ${e.backAt}.`}
                    className="cursor-not-allowed rounded-[4px] border border-dashed text-left border-tinta/20 bg-tinta/5 px-4 py-1.5 text-sm font-semibold text-tinta/35">
                    {AI_CHOICES[e.id]?.name ?? e.label}
                    <span className="ml-1.5 font-normal">· limit reached, <span className="whitespace-nowrap">back at {e.backAt}</span></span>
                  </button>
                ) : (
                  <button key={e.id} type="button" onClick={() => set("ai", e.id)}
                    className={`rounded-[4px] border px-4 py-1.5 text-sm font-semibold transition ${
                      form.ai === e.id ? "border-pisara bg-pisara text-white" : "border-tinta/15 bg-white"
                    }`}>
                    {AI_CHOICES[e.id]?.name ?? e.label}
                    <span className={`ml-1.5 font-normal ${form.ai === e.id ? "text-white/75" : "text-tinta/50"}`}>· {e.note || AI_CHOICES[e.id]?.note}</span>
                  </button>
                )
              )}
            </div>
            <p className="mt-1 text-xs text-tinta/60">
              {usedUp.length === engines.length
                ? `${engines.length === 2 ? "Both AIs have" : "All the AIs have"} reached their limit for now. Please try again later.`
                : usedUp.length
                  ? `${usedUp.map((e) => AI_CHOICES[e.id]?.name ?? e.label).join(" and ")} ${usedUp.length > 1 ? "reached their limits" : "reached its limit"} for now, so ${usedUp.length > 1 ? "they" : "it"} can't be chosen until then.`
                  : form.ai === "groq"
                    ? "Groq's free plan suits shorter results: up to about 20 test items. For longer tests, choose another AI."
                    : `${engines.length === 2 ? "Both follow" : "All follow"} the same format. Try each and keep the one you like.`}
            </p>
          </div>
        )}
      </div>

      {/* 4. Options for the chosen type */}
      <div className="card space-y-4">
        {form.type === "assessment" && (
          <>
            <div className="grid gap-4 md:grid-cols-[1fr_0.6fr_1.4fr]">
              <Select label="Type of test" value={form.testType} options={TEST_TYPES} onChange={(v) => set("testType", v)} />
              <NumberField label="Number of items" value={form.itemCount} min={5} max={50} onChange={(v) => set("itemCount", v)} />
              <Select label="Difficulty" value={form.difficultyMix}
                options={DIFFICULTY_MIX.map((d) => ({ value: d.id, label: d.label }))}
                onChange={(v) => set("difficultyMix", v)} />
            </div>
            <div>
              <span className="label">Question types (in this order)</span>
              <div className="flex flex-wrap gap-2">
                {QUESTION_TYPES.map((q) => (
                  <label key={q.id} className={`flex cursor-pointer items-center gap-2 rounded-[4px] border px-3 py-2 text-sm ${
                    form.questionTypes.includes(q.id) ? "border-pisara bg-pisara-light" : "border-tinta/15 bg-white"
                  }`}>
                    <input type="checkbox" className="accent-pisara" checked={form.questionTypes.includes(q.id)}
                      onChange={() => toggleQuestionType(q.id)} />
                    {q.label}
                  </label>
                ))}
              </div>
            </div>
          </>
        )}
        {form.type === "lesson_plan" && (
          <NumberField label="Lesson duration (minutes)" value={form.minutes} min={20} max={240} onChange={(v) => set("minutes", v)} />
        )}
        {form.type === "slides" && (
          <NumberField label="Number of content slides" value={form.slideCount} min={5} max={20} onChange={(v) => set("slideCount", v)} />
        )}
        {form.type === "unpacking" && (
          <NumberField label="Number of teaching days" value={form.days} min={1} max={10} onChange={(v) => set("days", v)} />
        )}
        <div>
          <label className="label" htmlFor="extra">Extra instructions (optional)</label>
          <textarea id="extra" className="input min-h-20" value={form.extraInstructions}
            onChange={(e) => set("extraInstructions", e.target.value)}
            placeholder="e.g. Include a sea-safety example. Avoid questions about money." />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" className="btn-primary px-6 py-3 text-base" disabled={busy}>
          {busy ? "KaGuro is drafting… (up to a minute)" : "Generate"}
        </button>
        <p className="text-xs text-tinta/60">Do not type learners&apos; names or other personal information.</p>
      </div>
    </form>
  );
}

function Select({ label, value, options, onChange }) {
  const items = options.map((o) => (typeof o === "string" ? { value: o, label: o } : o));
  return (
    <div>
      <label className="label">{label}</label>
      <select className="input" value={value} onChange={(e) => onChange(e.target.value)}>
        {items.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}

function NumberField({ label, value, min, max, onChange }) {
  return (
    <div>
      <label className="label">{label}</label>
      <input type="number" className="input" value={value} min={min} max={max}
        onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}
