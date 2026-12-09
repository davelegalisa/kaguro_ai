"use client";
// Worksheets: ready-made files in folders, grade level → subject → term.
// Every logged-in teacher can browse and download. Admins (see supabase/worksheets.sql) can also upload,
// rename, and delete. The folder lists live in lib/worksheetFolders.js.
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { publicPath } from "@/lib/worksheetPaths";
import { useSearchParams } from "next/navigation";
import { getSupabase } from "@/lib/supabaseClient";
import { ChevronRightIcon, DownloadIcon, FolderIcon, UploadIcon } from "@/components/Icons";
import {
  MAX_WORKSHEET_BYTES,
  WORKSHEET_ACCEPT,
  WORKSHEET_GRADES,
  WORKSHEET_TERMS,
  WORKSHEET_TYPES,
  fileSizeLabel,
  safeFileName,
  slug,
  subjectsFor,
  titleFromFileName,
} from "@/lib/worksheetFolders";

const BUCKET = "worksheets";

// Some phones send Word or PowerPoint files without a type, so fall back to the file extension.
const TYPE_BY_EXTENSION = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
};
const typeOf = (file) =>
  WORKSHEET_TYPES[file.type] ? file.type : TYPE_BY_EXTENSION[file.name.split(".").pop()?.toLowerCase()] ?? "";

// Badge colors by file kind, in the flag's colors.
const BADGE = {
  PDF: "bg-gumamela-light text-gumamela",
  DOC: "bg-pisara-light text-pisara",
  DOCX: "bg-pisara-light text-pisara",
  PPT: "bg-banig-light text-banig-dark",
  PPTX: "bg-banig-light text-banig-dark",
  XLS: "bg-[#e7f6ec] text-[#1d7a3e]",
  XLSX: "bg-[#e7f6ec] text-[#1d7a3e]",
  PNG: "bg-tinta/5 text-tinta/70",
  JPG: "bg-tinta/5 text-tinta/70",
};

const GROUPS = [
  { label: "Key Stage 1 · Kindergarten to Grade 3", grades: WORKSHEET_GRADES.slice(0, 4) },
  { label: "Key Stage 2 · Grades 4 to 6", grades: WORKSHEET_GRADES.slice(4, 7) },
  { label: "Junior High School · Grades 7 to 10", grades: WORKSHEET_GRADES.slice(7, 11) },
  { label: "Senior High School · Grades 11 and 12", grades: WORKSHEET_GRADES.slice(11) },
];

const link = (params) => "/dashboard/worksheets" + (Object.keys(params).length ? "?" + new URLSearchParams(params) : "");
const countLabel = (n) => (n === 1 ? "1 worksheet" : `${n} worksheets`);

function ComingSoon() {
  return (
    <span className="inline-block rounded-[3px] bg-banig-light px-1.5 py-0.5 text-[11px] font-semibold text-banig-dark">
      Coming soon
    </span>
  );
}
const dateLabel = (iso) => new Date(iso).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" });

// Every worksheet's details (not the files). ok is false when supabase/worksheets.sql hasn't been run yet.
async function fetchWorksheets() {
  const { data, error } = await getSupabase()
    .from("worksheets")
    .select("id, grade_level, subject, term, title, file_path, file_name, file_size, mime_type, created_at");
  return { list: error ? [] : data ?? [], ok: !error };
}

export default function WorksheetsPage() {
  // useSearchParams() needs a <Suspense> boundary around it.
  return (
    <Suspense fallback={null}>
      <Worksheets />
    </Suspense>
  );
}

function Worksheets() {
  const params = useSearchParams();
  const gradeParam = params.get("grade");
  const grade = WORKSHEET_GRADES.includes(gradeParam) ? gradeParam : null;
  const subject = grade && subjectsFor(grade).includes(params.get("subject")) ? params.get("subject") : null;
  const term = subject && WORKSHEET_TERMS.includes(params.get("term")) ? params.get("term") : null;

  const [rows, setRows] = useState(null);
  const [notSetUp, setNotSetUp] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [message, setMessage] = useState("");

  const show = useCallback(({ list, ok }) => {
    setNotSetUp(!ok);
    setRows(list);
  }, []);
  const load = useCallback(() => fetchWorksheets().then(show), [show]);

  useEffect(() => {
    let active = true;
    fetchWorksheets().then((result) => active && show(result));
    getSupabase()
      .rpc("is_admin")
      .then(({ data }) => active && setIsAdmin(data === true));
    return () => {
      active = false;
    };
  }, [show]);

  const inFolder = (r) =>
    (!grade || r.grade_level === grade) && (!subject || r.subject === subject) && (!term || r.term === term);
  const count = (filter) => (rows ?? []).filter((r) => Object.entries(filter).every(([k, v]) => r[k] === v)).length;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold">Worksheets</h1>
          <p className="mt-1 text-tinta/60">Ready-to-print worksheets for every grade level, subject, and term.</p>
        </div>
        <Link href={publicPath(grade, subject, term)} target="_blank" className="btn-ghost" title="The page anyone can find and share">
          Public page ↗
        </Link>
      </div>

      <Breadcrumb grade={grade} subject={subject} term={term} />

      {message && <p className="alert-error">{message}</p>}
      {notSetUp && (
        <div className="alert-info">
          Worksheets will appear here soon.
          <span className="mt-1 block text-xs text-tinta/60">
            Setting up KaGuro AI? Run supabase/worksheets.sql in the Supabase SQL Editor.
          </span>
        </div>
      )}

      {rows === null ? (
        <p className="text-sm text-tinta/60">Loading…</p>
      ) : !grade ? (
        <div className="space-y-7">
          {GROUPS.map((group) => (
            <section key={group.label}>
              <h2 className="mb-3 text-xs font-bold uppercase tracking-wide text-tinta/50">{group.label}</h2>
              <FolderGrid
                items={group.grades.map((g) => ({ name: g, href: link({ grade: g }), n: count({ grade_level: g }) }))}
              />
            </section>
          ))}
        </div>
      ) : !subject ? (
        <FolderGrid
          items={subjectsFor(grade).map((s) => ({
            name: s,
            href: link({ grade, subject: s }),
            n: count({ grade_level: grade, subject: s }),
          }))}
        />
      ) : !term ? (
        <FolderGrid
          items={WORKSHEET_TERMS.map((t) => ({
            name: t,
            href: link({ grade, subject, term: t }),
            n: count({ grade_level: grade, subject, term: t }),
          }))}
        />
      ) : (
        <TermFolder
          grade={grade}
          subject={subject}
          term={term}
          files={(rows ?? []).filter(inFolder)}
          isAdmin={isAdmin}
          notSetUp={notSetUp}
          onChange={load}
          onError={setMessage}
        />
      )}

      {isAdmin && !term && !notSetUp && (
        <p className="text-xs text-tinta/50">You&apos;re an admin. Open a term folder to upload worksheets.</p>
      )}
    </div>
  );
}

function Breadcrumb({ grade, subject, term }) {
  const parts = [{ label: "All grades", href: link({}) }];
  if (grade) parts.push({ label: grade, href: link({ grade }) });
  if (subject) parts.push({ label: subject, href: link({ grade, subject }) });
  if (term) parts.push({ label: term, href: link({ grade, subject, term }) });
  return (
    <nav aria-label="Folders" className="flex flex-wrap items-center gap-1 text-sm">
      {parts.map((p, i) => (
        <span key={p.href} className="inline-flex items-center gap-1">
          {i > 0 && <ChevronRightIcon size={14} className="text-tinta/35" />}
          {i === parts.length - 1 ? (
            <span className="font-semibold text-tinta">{p.label}</span>
          ) : (
            <Link href={p.href} className="font-semibold text-pisara hover:underline">{p.label}</Link>
          )}
        </span>
      ))}
    </nav>
  );
}

function FolderGrid({ items }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="card @container block p-4 transition hover:border-pisara/40 hover:shadow-md"
        >
          {/* Narrow cards (phones) put the icon above the name; wider cards put it beside. */}
          <span className="flex flex-col gap-2.5 @min-[10.5rem]:flex-row @min-[10.5rem]:items-start @min-[10.5rem]:gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-banig-light text-banig-dark">
              <FolderIcon size={24} strokeWidth={1.8} />
            </span>
            <span className="min-w-0">
              <span className="block break-words font-semibold leading-snug">{item.name}</span>
              {item.n ? (
                <span className="mt-0.5 block text-xs text-pisara">{countLabel(item.n)}</span>
              ) : (
                <span className="mt-1 block"><ComingSoon /></span>
              )}
            </span>
          </span>
        </Link>
      ))}
    </div>
  );
}

function TermFolder({ grade, subject, term, files, isAdmin, notSetUp, onChange, onError }) {
  const sorted = [...files].sort((a, b) => a.title.localeCompare(b.title, "en", { numeric: true }));

  async function download(ws) {
    onError("");
    const { data, error } = await getSupabase()
      .storage.from(BUCKET)
      .createSignedUrl(ws.file_path, 120, { download: ws.file_name });
    if (error || !data?.signedUrl) return onError("The worksheet could not be downloaded. Please try again.");
    window.location.href = data.signedUrl;
  }

  async function rename(ws) {
    const title = window.prompt("New name for this worksheet:", ws.title)?.trim();
    if (!title || title === ws.title) return;
    const { error } = await getSupabase().from("worksheets").update({ title: title.slice(0, 200) }).eq("id", ws.id);
    if (error) return onError("The worksheet could not be renamed.");
    onChange();
  }

  async function remove(ws) {
    if (!window.confirm(`Delete "${ws.title}"? Teachers will no longer see it.`)) return;
    const supabase = getSupabase();
    const { error } = await supabase.from("worksheets").delete().eq("id", ws.id);
    if (error) return onError("The worksheet could not be deleted.");
    await supabase.storage.from(BUCKET).remove([ws.file_path]);
    onChange();
  }

  return (
    <div className="space-y-4">
      {isAdmin && !notSetUp && <UploadPanel grade={grade} subject={subject} term={term} onDone={onChange} />}

      {sorted.length === 0 ? (
        <div className="card flex flex-col items-center gap-2 py-10 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-md bg-banig-light text-banig-dark">
            <FolderIcon size={26} strokeWidth={1.8} />
          </span>
          <p className="font-display text-lg">Coming soon</p>
          <p className="max-w-sm text-sm text-tinta/60">
            {isAdmin
              ? "Teachers see this note until you upload the first worksheet above."
              : `Worksheets for ${subject}, ${term} are on the way. Please check back soon.`}
          </p>
        </div>
      ) : (
        <ul className="card divide-y divide-tinta/10 p-0">
          {sorted.map((ws) => {
            const kind = WORKSHEET_TYPES[ws.mime_type] ?? ws.file_name.split(".").pop()?.toUpperCase() ?? "FILE";
            return (
              <li key={ws.id} className="flex flex-wrap items-center gap-3 px-4 py-3 sm:flex-nowrap sm:px-5">
                <span className={`flex h-10 w-12 shrink-0 items-center justify-center rounded-[4px] text-[11px] font-bold ${BADGE[kind] ?? "bg-tinta/5 text-tinta/70"}`}>
                  {kind}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold leading-snug">{ws.title}</span>
                  <span className="block text-xs text-tinta/50">
                    {[fileSizeLabel(ws.file_size), dateLabel(ws.created_at)].filter(Boolean).join(" · ")}
                  </span>
                </span>
                <span className="flex w-full items-center justify-end gap-2 sm:w-auto">
                  {isAdmin && (
                    <>
                      <button type="button" className="btn-ghost" onClick={() => rename(ws)}>Rename</button>
                      <button type="button" className="btn-ghost text-gumamela" onClick={() => remove(ws)}>Delete</button>
                    </>
                  )}
                  <button type="button" className="btn-secondary" onClick={() => download(ws)}>
                    <DownloadIcon size={16} /> Download
                  </button>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function UploadPanel({ grade, subject, term, onDone }) {
  const input = useRef(null);
  const [jobs, setJobs] = useState([]); // { name, status: "uploading" | "done" | "error", note }
  const [dragging, setDragging] = useState(false);
  const busy = jobs.some((j) => j.status === "uploading");

  async function uploadAll(fileList) {
    const files = Array.from(fileList ?? []);
    if (!files.length) return;
    const supabase = getSupabase();
    setJobs(files.map((f) => ({ name: f.name, status: "uploading", note: "" })));
    const update = (i, patch) => setJobs((all) => all.map((j, k) => (k === i ? { ...j, ...patch } : j)));

    for (const [i, file] of files.entries()) {
      const type = typeOf(file);
      if (!type) {
        update(i, { status: "error", note: "Only PDF, Word, PowerPoint, Excel, PNG, or JPG files." });
        continue;
      }
      if (file.size > MAX_WORKSHEET_BYTES) {
        update(i, { status: "error", note: "Larger than 25 MB." });
        continue;
      }
      const path = `${slug(grade)}/${slug(subject)}/${slug(term)}/${crypto.randomUUID()}-${safeFileName(file.name)}`;
      const uploaded = await supabase.storage.from(BUCKET).upload(path, file, { contentType: type, upsert: false });
      if (uploaded.error) {
        update(i, { status: "error", note: "Upload failed. Check your connection and try again." });
        continue;
      }
      const saved = await supabase.from("worksheets").insert({
        grade_level: grade,
        subject,
        term,
        title: titleFromFileName(file.name),
        file_path: path,
        file_name: file.name,
        file_size: file.size,
        mime_type: type,
      });
      if (saved.error) {
        await supabase.storage.from(BUCKET).remove([path]);
        update(i, { status: "error", note: "Saved the file but not its details. Try again." });
        continue;
      }
      update(i, { status: "done" });
    }
    if (input.current) input.current.value = "";
    onDone();
  }

  return (
    <div
      className={`card border-dashed ${dragging ? "border-pisara bg-pisara-light" : "border-tinta/25"}`}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        if (!busy) uploadAll(e.dataTransfer.files);
      }}
    >
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn-primary" disabled={busy} onClick={() => input.current?.click()}>
          <UploadIcon size={16} /> {busy ? "Uploading…" : "Upload worksheets"}
        </button>
        <p className="text-xs text-tinta/60">
          Admin only. Drop files here or choose several at once: PDF, Word, PowerPoint, Excel, PNG, or JPG, up to 25 MB
          each. The file name becomes the worksheet&apos;s name.
        </p>
        <input
          ref={input}
          type="file"
          multiple
          accept={WORKSHEET_ACCEPT}
          className="hidden"
          aria-label="Choose worksheet files"
          onChange={(e) => uploadAll(e.target.files)}
        />
      </div>
      {jobs.length > 0 && (
        <ul className="mt-3 space-y-1 text-sm">
          {jobs.map((j, i) => (
            <li key={i} className="flex flex-wrap gap-x-2">
              <span className="font-semibold">{j.name}</span>
              <span className={j.status === "error" ? "text-gumamela" : j.status === "done" ? "text-pisara" : "text-tinta/50"}>
                {j.status === "uploading" ? "uploading…" : j.status === "done" ? "uploaded ✓" : j.note}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
