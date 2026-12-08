"use client";
// Shows the right editor for a resource, plus Save and Download buttons.
import { useState } from "react";
import { useSession } from "./SessionProvider";
import AssessmentEditor from "./AssessmentEditor";
import LessonPlanEditor from "./LessonPlanEditor";
import SlidesEditor from "./SlidesEditor";
import UnpackingEditor from "./UnpackingEditor";
import ReportButton from "./ReportButton";
import { getSupabase } from "@/lib/supabaseClient";
import { typeLabel } from "@/lib/options";
import { normalizeLessonPlan } from "@/lib/lessonPlan";
import { downloadAnswerKey, downloadLessonPlan, downloadTestPaper, downloadTos, downloadUnpacking } from "@/lib/exportWord";
import { downloadSlides } from "@/lib/exportPptx";

export function titleOf(type, content) {
  return (type === "lesson_plan" ? content.lessonTitle : content.title) || "Untitled";
}

export default function ResourceEditor({ resource, onBack, backLabel = "← Back" }) {
  const { user, profile } = useSession();
  const { type, input } = resource;
  const [content, setContent] = useState(() =>
    type === "lesson_plan" ? normalizeLessonPlan(resource.content) : resource.content
  );
  const [id, setId] = useState(resource.id ?? null);
  const [status, setStatus] = useState(resource.id ? "Saved" : "Not saved yet");
  const [busy, setBusy] = useState("");

  function handleChange(next) {
    setContent(next);
    setStatus("Unsaved changes");
  }

  async function save() {
    setBusy("save");
    const row = {
      type,
      title: titleOf(type, content),
      grade_level: input.gradeLevel,
      subject: input.subject,
      language: input.language,
      input,
      content,
    };
    const supabase = getSupabase();
    const { data, error } = id
      ? await supabase.from("resources").update(row).eq("id", id).select("id").single()
      : await supabase.from("resources").insert({ ...row, user_id: user.id }).select("id").single();
    setBusy("");
    if (error) return setStatus(`Could not save: ${error.message}`);
    setId(data.id);
    setStatus("Saved to My Library");
  }

  async function exportFile(name, makeFile) {
    setBusy(name);
    try {
      await makeFile();
    } catch (error) {
      console.error(error);
      setStatus(`Download failed: ${error.message}`);
    }
    setBusy("");
  }

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="card sticky top-2 z-10 flex flex-wrap items-center gap-3 py-3">
        {onBack && (
          <button
            onClick={onBack}
            className="inline-flex items-center rounded-xl bg-banig px-4 py-2.5 text-sm font-semibold text-tinta shadow-sm transition hover:brightness-95"
          >
            {backLabel}
          </button>
        )}
        <div className="mr-auto">
          <p className="text-xs font-semibold uppercase tracking-wide text-tinta/50">
            {typeLabel(type)}
            {input?.engine && <span className="font-normal normal-case tracking-normal"> · by {input.engine}</span>}
          </p>
          <p className="font-semibold">{titleOf(type, content)}</p>
          <p className="text-xs text-tinta/60">{status}</p>
        </div>
        <button className="btn-primary" onClick={save} disabled={busy === "save"}>
          {busy === "save" ? "Saving…" : "Save"}
        </button>
        {type === "assessment" && (
          <>
            <button className="btn-secondary" disabled={!!busy}
              onClick={() => exportFile("test", () => downloadTestPaper(content, input, profile))}>Click here to download test paper</button>
            <button className="btn-secondary" disabled={!!busy}
              onClick={() => exportFile("key", () => downloadAnswerKey(content, input, profile))}>Click here to download answer key</button>
            <button className="btn-secondary" disabled={!!busy}
              onClick={() => exportFile("tos", () => downloadTos(content, input, profile))}>Click here to download TOS</button>
          </>
        )}
        {type === "lesson_plan" && (
          <button className="btn-secondary" disabled={!!busy}
            onClick={() => exportFile("plan", () => downloadLessonPlan(content, input, profile))}>Click here to download document</button>
        )}
        {type === "unpacking" && (
          <button className="btn-secondary" disabled={!!busy}
            onClick={() => exportFile("unpack", () => downloadUnpacking(content, input, profile))}>Click here to download document</button>
        )}
        {type === "slides" && (
          <button className="btn-secondary" disabled={!!busy}
            onClick={() => exportFile("pptx", () => downloadSlides(content, input))}>Click here to download slides</button>
        )}
      </div>

      <div className="alert-info flex flex-wrap items-center justify-between gap-2">
        <span>Review every part before using it in class. AI can make mistakes, especially with facts, translations, and answer keys.</span>
        <ReportButton type={type} title={titleOf(type, content)} content={content} />
      </div>

      {type === "assessment" && <AssessmentEditor content={content} input={input} onChange={handleChange} />}
      {type === "lesson_plan" && <LessonPlanEditor content={content} onChange={handleChange} />}
      {type === "slides" && <SlidesEditor content={content} onChange={handleChange} />}
      {type === "unpacking" && <UnpackingEditor content={content} onChange={handleChange} />}
    </div>
  );
}
