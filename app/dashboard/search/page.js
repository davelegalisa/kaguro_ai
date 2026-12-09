"use client";
// Search across KaGuro: app sections, saved work (My Library), worksheets, and your classes and learners.
import Link from "next/link";
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRightIcon, FolderIcon, LibraryIcon, SearchIcon, UsersIcon } from "@/components/Icons";
import { getSupabase } from "@/lib/supabaseClient";
import { typeLabel } from "@/lib/options";
import { classTitle, learnerName } from "@/lib/classRecord";
import { highlightParts, matchSections, matchesAll, queryReady, searchWords, snippet } from "@/lib/search";

const LIMIT = 20;

// Each word must match one of the fields (several .or() filters are combined with AND).
function wordFilters(query, words, fields) {
  for (const w of words) query = query.or(fields.map((f) => `${f}.ilike.*${w}*`).join(","));
  return query;
}

async function runSearch(text) {
  const words = searchWords(text);
  const supabase = getSupabase();
  const [library, worksheets, classes] = await Promise.all([
    wordFilters(
      supabase.from("resources").select("id, type, title, subject, grade_level, updated_at, competency:input->>competency"),
      words,
      ["title", "subject", "grade_level", "input->>competency", "input->>competencyCode"]
    )
      .order("updated_at", { ascending: false })
      .limit(LIMIT),
    wordFilters(
      supabase.from("worksheets").select("id, title, file_name, grade_level, subject, term"),
      words,
      ["title", "file_name", "grade_level", "subject", "term"]
    )
      .order("title")
      .limit(LIMIT),
    supabase.from("classes").select("id, school_year, grade_level, section, learners:data->learners").order("updated_at", { ascending: false }),
  ]);

  // Classes are few, so their learners are searched here (name or LRN).
  const classHits = [];
  const learnerHits = [];
  for (const c of classes.data ?? []) {
    if (matchesAll(words, c.grade_level, c.section, c.school_year, classTitle(c))) classHits.push(c);
    for (const l of Array.isArray(c.learners) ? c.learners : []) {
      if (matchesAll(words, l.last, l.first, l.middle, l.ext, l.lrn)) learnerHits.push({ learner: l, cls: c });
    }
  }
  return {
    words,
    sections: matchSections(words),
    library: library.data ?? [],
    worksheets: worksheets.data ?? [],
    classes: classHits,
    learners: learnerHits.slice(0, LIMIT),
    moreLearners: learnerHits.length > LIMIT,
  };
}

export default function SearchPage() {
  return (
    <Suspense fallback={null}>
      <Search />
    </Suspense>
  );
}

function Search() {
  const router = useRouter();
  const initial = useSearchParams().get("q") ?? "";
  const [text, setText] = useState(initial);
  const [result, setResult] = useState(null);
  const [searching, setSearching] = useState(false);
  const box = useRef(null);

  // Runs a moment after typing stops, and keeps the words in the address so Back returns here.
  useEffect(() => {
    if (!queryReady(text)) return;
    let active = true;
    const timer = setTimeout(() => {
      setSearching(true);
      router.replace(`/dashboard/search?q=${encodeURIComponent(text.trim())}`, { scroll: false });
      runSearch(text).then((r) => {
        if (!active) return;
        setResult(r);
        setSearching(false);
      });
    }, 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [text, router]);

  const ready = queryReady(text);
  const shown = ready ? result : null;
  const total = shown ? shown.sections.length + shown.library.length + shown.worksheets.length + shown.classes.length + shown.learners.length : 0;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-3xl">Search</h1>
        <p className="mt-1 text-tinta/60">Find saved lessons and tests, worksheets, item analysis reports, classes, and learners.</p>
      </div>

      <form
        className="relative"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          box.current?.blur();
        }}
      >
        <SearchIcon size={20} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-tinta/40" />
        <input
          ref={box}
          data-search-page
          type="search"
          autoFocus
          className="input h-12 pl-11 text-base"
          placeholder="Try “photosynthesis”, “Grade 4 Science”, “SF2”, or a learner's name"
          aria-label="Search KaGuro"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </form>

      {!ready ? (
        <p className="text-sm text-tinta/55">Type at least 2 letters.</p>
      ) : !shown || (searching && !total) ? (
        <p className="text-sm text-tinta/55" role="status">Searching…</p>
      ) : total === 0 ? (
        <div className="card text-sm text-tinta/70" role="status">
          No results for <b>“{text.trim()}”</b>. Check the spelling, or try fewer words.
        </div>
      ) : (
        <div className="space-y-6" role="status" aria-live="polite">
          <p className="sr-only">{total} results</p>
          {shown.sections.length > 0 && (
            <Group title="Go to">
              {shown.sections.map((s) => (
                <Row key={s.label} href={s.href} icon={<ArrowRightIcon size={18} />} title={s.label} words={shown.words} />
              ))}
            </Group>
          )}
          {shown.library.length > 0 && (
            <Group title="My Library" more={shown.library.length === LIMIT && { href: "/dashboard/library", label: "Open My Library" }}>
              {shown.library.map((r) => (
                <Row
                  key={r.id}
                  href={r.type === "item_analysis" ? `/dashboard/item-analysis?id=${r.id}` : `/dashboard/library?open=${r.id}`}
                  icon={<LibraryIcon size={18} />}
                  title={r.title}
                  meta={[typeLabel(r.type), r.subject, r.grade_level, new Date(r.updated_at).toLocaleDateString("en-PH")].filter(Boolean).join(" · ")}
                  extra={!matchesAll(shown.words, r.title, r.subject, r.grade_level) && r.competency ? `Competency: ${snippet(r.competency, shown.words)}` : ""}
                  words={shown.words}
                />
              ))}
            </Group>
          )}
          {shown.worksheets.length > 0 && (
            <Group title="Worksheets">
              {shown.worksheets.map((w) => (
                <Row
                  key={w.id}
                  href={`/dashboard/worksheets?grade=${encodeURIComponent(w.grade_level)}&subject=${encodeURIComponent(w.subject)}&term=${encodeURIComponent(w.term)}`}
                  icon={<FolderIcon size={18} />}
                  title={w.title}
                  meta={[w.grade_level, w.subject, w.term].join(" · ")}
                  words={shown.words}
                />
              ))}
            </Group>
          )}
          {(shown.classes.length > 0 || shown.learners.length > 0) && (
            <Group title="My Classes">
              {shown.classes.map((c) => (
                <Row key={c.id} href={`/dashboard/classes?id=${c.id}`} icon={<UsersIcon size={18} />} title={classTitle(c)}
                  meta={`SY ${c.school_year} · ${Array.isArray(c.learners) ? c.learners.length : 0} learners`} words={shown.words} />
              ))}
              {shown.learners.map(({ learner, cls }) => (
                <Row
                  key={`${cls.id}-${learner.id}`}
                  href={`/dashboard/classes?id=${cls.id}&tab=learners`}
                  icon={<span className={`text-xs font-bold ${learner.sex === "F" ? "text-gumamela" : "text-pisara"}`}>{learner.sex === "F" ? "F" : "M"}</span>}
                  title={learnerName(learner)}
                  meta={[`${classTitle(cls)} · SY ${cls.school_year}`, learner.lrn && `LRN ${learner.lrn}`].filter(Boolean).join(" · ")}
                  words={shown.words}
                />
              ))}
              {shown.moreLearners && <li className="px-4 py-2 text-xs text-tinta/55">More learners match. Add another word, such as the last name.</li>}
            </Group>
          )}
        </div>
      )}
    </div>
  );
}

function Group({ title, more, children }) {
  return (
    <section>
      <h2 className="mb-2 text-xs font-bold uppercase tracking-wide text-tinta/50">{title}</h2>
      <ul className="card divide-y divide-tinta/10 p-0">{children}</ul>
      {more && (
        <Link href={more.href} className="btn-ghost mt-1 px-0">
          {more.label} →
        </Link>
      )}
    </section>
  );
}

function Row({ href, icon, title, meta, extra, words }) {
  return (
    <li>
      <Link href={href} className="flex items-center gap-3 px-4 py-3 transition hover:bg-papel">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-pisara-light text-pisara">{icon}</span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 font-semibold sm:line-clamp-1"><Highlight text={title} words={words} /></span>
          {meta && <span className="block truncate text-xs text-tinta/55"><Highlight text={meta} words={words} /></span>}
          {extra && <span className="mt-0.5 line-clamp-2 text-xs text-tinta/70"><Highlight text={extra} words={words} /></span>}
        </span>
        <ArrowRightIcon size={16} className="shrink-0 text-tinta/30" />
      </Link>
    </li>
  );
}

function Highlight({ text, words }) {
  return highlightParts(text, words).map((p, i) =>
    p.hit ? (
      <mark key={i} className="rounded-[2px] bg-banig-light px-0.5 text-inherit">
        {p.text}
      </mark>
    ) : (
      <span key={i}>{p.text}</span>
    )
  );
}
