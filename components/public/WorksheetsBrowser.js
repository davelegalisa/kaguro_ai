// Public worksheet pages (no login needed to look; an account is needed to download).
// Server-rendered so search engines can read every folder and worksheet name.
import Link from "next/link";
import Logo from "@/components/Logo";
import { ChevronRightIcon, FolderIcon } from "@/components/Icons";
import WorksheetDownload, { SignupPrompt } from "./WorksheetDownload";
import PublicAuthLinks from "./PublicAuthLinks";
import { WORKSHEET_GRADES, WORKSHEET_TERMS, WORKSHEET_TYPES, fileSizeLabel, subjectsFor } from "@/lib/worksheetFolders";
import { gradeFromSlug, idFromWorksheetSlug, publicPath, subjectFromSlug, termFromSlug } from "@/lib/worksheetPaths";
import { siteUrl } from "@/lib/site";

const GROUPS = [
  { label: "Key Stage 1 · Kindergarten to Grade 3", grades: WORKSHEET_GRADES.slice(0, 4) },
  { label: "Key Stage 2 · Grades 4 to 6", grades: WORKSHEET_GRADES.slice(4, 7) },
  { label: "Junior High School · Grades 7 to 10", grades: WORKSHEET_GRADES.slice(7, 11) },
  { label: "Senior High School · Grades 11 and 12", grades: WORKSHEET_GRADES.slice(11) },
];
const BADGE = {
  PDF: "bg-gumamela-light text-gumamela",
  DOC: "bg-pisara-light text-pisara",
  DOCX: "bg-pisara-light text-pisara",
  PPT: "bg-banig-light text-banig-dark",
  PPTX: "bg-banig-light text-banig-dark",
  XLS: "bg-pisara-light text-pisara-dark",
  XLSX: "bg-pisara-light text-pisara-dark",
};
const kindOf = (ws) => WORKSHEET_TYPES[ws.mime_type] ?? ws.file_name?.split(".").pop()?.toUpperCase() ?? "FILE";
const dateText = (iso) => new Date(iso).toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric", timeZone: "Asia/Manila" });
const countText = (n) => (n === 1 ? "1 worksheet" : `${n} worksheets`);

// Works out what a /worksheets/... address points to. Returns null for addresses that don't exist.
export function resolve(path, all) {
  const [g, s, t, w, ...rest] = path ?? [];
  if (rest.length) return null;
  if (!g) return { kind: "root", all };
  const grade = gradeFromSlug(g);
  if (!grade) return null;
  const inGrade = all.filter((x) => x.grade_level === grade);
  if (!s) return { kind: "grade", grade, rows: inGrade };
  const subject = subjectFromSlug(grade, s);
  if (!subject) return null;
  const inSubject = inGrade.filter((x) => x.subject === subject);
  if (!t) return { kind: "subject", grade, subject, rows: inSubject };
  const term = termFromSlug(t);
  if (!term) return null;
  const inTerm = inSubject.filter((x) => x.term === term);
  if (!w) return { kind: "term", grade, subject, term, rows: inTerm };
  const id = idFromWorksheetSlug(w);
  const ws = inTerm.find((x) => x.id === id);
  if (!ws) return null;
  return { kind: "worksheet", grade, subject, term, ws, rows: inTerm };
}

// Title, description, and whether search engines should list the page.
export function metadataFor(view) {
  const brand = "KaGuro AI";
  const site = siteUrl();
  let title, description, path, empty = false;
  switch (view.kind) {
    case "root":
      title = "Free Worksheets for Kindergarten to Grade 12";
      description = "Free printable worksheets for Filipino teachers and learners, sorted by grade level, subject, and term for the DepEd MATATAG curriculum.";
      path = "/worksheets";
      break;
    case "grade":
      title = `${view.grade} Worksheets`;
      description = `Free printable ${view.grade} worksheets for every subject and term (DepEd MATATAG curriculum). ${countText(view.rows.length)} so far.`;
      path = publicPath(view.grade);
      empty = !view.rows.length;
      break;
    case "subject":
      title = `${view.grade} ${view.subject} Worksheets`;
      description = `Free printable ${view.grade} ${view.subject} worksheets for the First, Second, and Third Terms. ${countText(view.rows.length)} so far.`;
      path = publicPath(view.grade, view.subject);
      empty = !view.rows.length;
      break;
    case "term":
      title = `${view.grade} ${view.subject} Worksheets – ${view.term}`;
      description = view.rows.length
        ? `Free printable ${view.grade} ${view.subject} worksheets for the ${view.term}: ${view.rows.slice(0, 4).map((r) => r.title).join("; ")}.`
        : `${view.grade} ${view.subject} worksheets for the ${view.term} are coming soon.`;
      path = publicPath(view.grade, view.subject, view.term);
      empty = !view.rows.length;
      break;
    default:
      title = `${view.ws.title} – ${view.grade} ${view.subject} Worksheet (${view.term})`;
      description = `Free printable ${view.grade} ${view.subject} worksheet for the ${view.term}: ${view.ws.title}. ${kindOf(view.ws)} file. Download it with a free KaGuro AI account.`;
      path = publicPath(view.grade, view.subject, view.term, view.ws);
  }
  return {
    title: `${title} | ${brand}`,
    description,
    alternates: { canonical: `${site}${path}` },
    openGraph: { title, description, url: `${site}${path}`, siteName: brand, type: "website" },
    robots: empty ? { index: false, follow: true } : { index: true, follow: true },
  };
}

export default function WorksheetsBrowser({ view }) {
  return (
    <div className="min-h-screen bg-papel">
      <header className="sticky top-0 z-30 border-b border-tinta/10 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-5">
          <Link href="/" className="shrink-0" aria-label="KaGuro AI home"><Logo size={34} /></Link>
          <nav className="hidden items-center gap-6 text-sm font-semibold sm:flex">
            <Link href="/" className="text-tinta/70 hover:text-pisara">Home</Link>
            <Link href="/worksheets" className="text-pisara">Worksheets</Link>
          </nav>
          <span className="ml-auto"><PublicAuthLinks /></span>
        </div>
      </header>
      <main className="mx-auto max-w-6xl space-y-6 px-5 py-8">
        <Breadcrumb view={view} />
        {view.kind === "root" && <Root all={view.all} />}
        {view.kind === "grade" && <Grade view={view} />}
        {view.kind === "subject" && <Subject view={view} />}
        {view.kind === "term" && <Term view={view} />}
        {view.kind === "worksheet" && <Worksheet view={view} />}
        <SignupPrompt />
      </main>
    </div>
  );
}

function Breadcrumb({ view }) {
  if (view.kind === "root") return null;
  const parts = [{ label: "Worksheets", href: "/worksheets" }];
  if (view.grade) parts.push({ label: view.grade, href: publicPath(view.grade) });
  if (view.subject) parts.push({ label: view.subject, href: publicPath(view.grade, view.subject) });
  if (view.term) parts.push({ label: view.term, href: publicPath(view.grade, view.subject, view.term) });
  if (view.ws) parts.push({ label: view.ws.title });
  const crumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: parts.filter((p) => p.href).map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.label, item: `${siteUrl()}${p.href}` })),
  };
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-sm">
      {parts.map((p, i) => (
        <span key={p.label} className="flex items-center gap-1">
          {i > 0 && <ChevronRightIcon size={14} className="text-tinta/35" />}
          {p.href && i < parts.length - 1 ? (
            <Link href={p.href} className="font-semibold text-pisara hover:underline">{p.label}</Link>
          ) : (
            <span className="font-semibold text-tinta" aria-current="page">{p.label}</span>
          )}
        </span>
      ))}
      <JsonLd data={crumbs} />
    </nav>
  );
}

function Heading({ title, text }) {
  return (
    <div>
      <h1 className="font-display text-3xl sm:text-4xl">{title}</h1>
      {text && <p className="mt-2 max-w-2xl text-tinta/65">{text}</p>}
    </div>
  );
}

function FolderGrid({ items }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {items.map((item) => (
        <li key={item.href}>
          <Link href={item.href} className="card @container block h-full p-4 transition hover:border-pisara/40 hover:shadow-md">
            <span className="flex flex-col gap-2.5 @min-[10.5rem]:flex-row @min-[10.5rem]:items-start @min-[10.5rem]:gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-banig-light text-banig-dark">
                <FolderIcon size={24} strokeWidth={1.8} />
              </span>
              <span className="min-w-0">
                <span className="block break-words font-semibold leading-snug">{item.name}</span>
                {item.n ? (
                  <span className="mt-0.5 block text-xs text-pisara">{countText(item.n)}</span>
                ) : (
                  <span className="mt-1 inline-block rounded-[3px] bg-banig-light px-1.5 py-0.5 text-[11px] font-semibold text-banig-dark">Coming soon</span>
                )}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Root({ all }) {
  return (
    <>
      <Heading
        title="Free worksheets for Filipino classrooms"
        text="Printable worksheets from Kindergarten to Grade 12, sorted by grade level, subject, and term for the DepEd MATATAG curriculum. Browse freely; downloading needs a free KaGuro AI account."
      />
      {GROUPS.map((group) => (
        <section key={group.label}>
          <h2 className="mb-3 text-xs font-bold uppercase tracking-wide text-tinta/50">{group.label}</h2>
          <FolderGrid items={group.grades.map((g) => ({ name: g, href: publicPath(g), n: all.filter((x) => x.grade_level === g).length }))} />
        </section>
      ))}
    </>
  );
}

function Grade({ view }) {
  return (
    <>
      <Heading title={`${view.grade} worksheets`} text={`Choose a subject. ${countText(view.rows.length)} in ${view.grade} so far.`} />
      <FolderGrid items={subjectsFor(view.grade).map((s) => ({ name: s, href: publicPath(view.grade, s), n: view.rows.filter((x) => x.subject === s).length }))} />
    </>
  );
}

function Subject({ view }) {
  return (
    <>
      <Heading title={`${view.grade} ${view.subject} worksheets`} text="Choose a term." />
      <FolderGrid items={WORKSHEET_TERMS.map((t) => ({ name: t, href: publicPath(view.grade, view.subject, t), n: view.rows.filter((x) => x.term === t).length }))} />
    </>
  );
}

function WorksheetRows({ rows, view, exceptId }) {
  const list = rows.filter((r) => r.id !== exceptId).sort((a, b) => a.title.localeCompare(b.title, "en", { numeric: true }));
  return (
    <ul className="card divide-y divide-tinta/10 p-0">
      {list.map((ws) => {
        const kind = kindOf(ws);
        return (
          <li key={ws.id} className="flex flex-wrap items-center gap-3 px-4 py-3 sm:flex-nowrap sm:px-5">
            <span className={`flex h-10 w-12 shrink-0 items-center justify-center rounded-[4px] text-[11px] font-bold ${BADGE[kind] ?? "bg-tinta/5 text-tinta/70"}`}>{kind}</span>
            <span className="min-w-0 flex-1">
              <Link href={publicPath(view.grade, view.subject, view.term, ws)} className="block font-semibold leading-snug hover:text-pisara hover:underline">
                {ws.title}
              </Link>
              <span className="block text-xs text-tinta/50">{[fileSizeLabel(ws.file_size), dateText(ws.created_at)].filter(Boolean).join(" · ")}</span>
            </span>
            <span className="flex w-full justify-end sm:w-auto">
              <WorksheetDownload id={ws.id} compact title={ws.title} />
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function Term({ view }) {
  return (
    <>
      <Heading title={`${view.grade} ${view.subject} worksheets · ${view.term}`} text={view.rows.length ? `${countText(view.rows.length)}. Open one for details, or download it right away.` : null} />
      {view.rows.length ? (
        <WorksheetRows rows={view.rows} view={view} />
      ) : (
        <div className="card flex flex-col items-center gap-2 py-10 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-md bg-banig-light text-banig-dark"><FolderIcon size={26} strokeWidth={1.8} /></span>
          <p className="font-display text-lg">Coming soon</p>
          <p className="max-w-sm text-sm text-tinta/60">Worksheets for {view.subject}, {view.term} are on the way. Please check back soon.</p>
        </div>
      )}
    </>
  );
}

function Worksheet({ view }) {
  const { ws } = view;
  const kind = kindOf(ws);
  const url = `${siteUrl()}${publicPath(view.grade, view.subject, view.term, ws)}`;
  const data = {
    "@context": "https://schema.org",
    "@type": "LearningResource",
    name: ws.title,
    learningResourceType: "Worksheet",
    educationalLevel: view.grade,
    about: view.subject,
    inLanguage: /filipino|makabansa|kasaysayan|araling|mabisang/i.test(view.subject) ? "fil" : "en",
    isAccessibleForFree: true,
    encodingFormat: ws.mime_type ?? undefined,
    datePublished: ws.created_at,
    url,
    provider: { "@type": "Organization", name: "KaGuro AI", url: siteUrl() },
  };
  return (
    <>
      <article className="card space-y-5 p-6 sm:p-8">
        <div className="flex items-start gap-4">
          <span className={`flex h-14 w-16 shrink-0 items-center justify-center rounded-md text-sm font-bold ${BADGE[kind] ?? "bg-tinta/5 text-tinta/70"}`}>{kind}</span>
          <div className="min-w-0">
            <h1 className="font-display text-2xl leading-tight sm:text-3xl">{ws.title}</h1>
            <p className="mt-1 text-sm text-tinta/60">
              {[view.grade, view.subject, view.term, `${kind} file`, fileSizeLabel(ws.file_size), `added ${dateText(ws.created_at)}`].filter(Boolean).join(" · ")}
            </p>
          </div>
        </div>
        <p className="text-tinta/75">
          A free printable {view.subject} worksheet for {view.grade}, {view.term}, from KaGuro AI&apos;s worksheet library for Filipino teachers and learners (DepEd
          MATATAG curriculum).
        </p>
        <WorksheetDownload id={ws.id} title={ws.title} />
        <JsonLd data={data} />
      </article>
      {view.rows.length > 1 && (
        <section className="space-y-3">
          <h2 className="font-semibold">
            More {view.grade} {view.subject} worksheets for the {view.term}
          </h2>
          <WorksheetRows rows={view.rows} view={view} exceptId={ws.id} />
        </section>
      )}
    </>
  );
}

function JsonLd({ data }) {
  // "<" is escaped so a worksheet title can never close the script tag.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
