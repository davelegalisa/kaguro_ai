"use client";
// "Report a problem" for an AI result. Google Play requires apps that generate content with AI
// to let users flag offensive content without leaving the app.
// Reports are saved in the Supabase "reports" table, where only you (the owner) can read them.
import { useState } from "react";
import { getSupabase } from "@/lib/supabaseClient";

const REASONS = [
  "Offensive or harmful content",
  "Wrong or inaccurate information",
  "Not aligned with the curriculum",
  "Something else",
];

export default function ReportButton({ type, title, content }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState(REASONS[0]);
  const [details, setDetails] = useState("");
  const [state, setState] = useState("idle"); // idle | sending | sent | error

  function close() {
    setOpen(false);
    setState("idle");
    setDetails("");
    setReason(REASONS[0]);
  }

  async function send(event) {
    event.preventDefault();
    setState("sending");
    const { error } = await getSupabase()
      .from("reports")
      .insert({ resource_type: type, title: String(title || "").slice(0, 200), reason, details: details.slice(0, 2000), content });
    setState(error ? "error" : "sent");
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="btn-ghost text-gumamela">
        ⚑ Report a problem with this result
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-tinta/40 p-4 sm:items-center" onClick={close}>
          <div role="dialog" aria-modal="true" aria-labelledby="report-title"
            className="w-full max-w-md rounded-2xl bg-white p-6 text-tinta shadow-xl" onClick={(e) => e.stopPropagation()}>
            {state === "sent" ? (
              <>
                <h2 id="report-title" className="font-display text-xl font-semibold">Thank you</h2>
                <p className="mt-3 text-sm text-tinta/70">Your report was sent. We use reports to improve KaGuro AI.</p>
                <div className="mt-6 flex justify-end">
                  <button type="button" onClick={close} className="btn-primary">Close</button>
                </div>
              </>
            ) : (
              <form onSubmit={send}>
                <h2 id="report-title" className="font-display text-xl font-semibold">Report a problem</h2>
                <p className="mt-1 text-sm text-tinta/60">Tell us what is wrong with this result.</p>
                <fieldset className="mt-4 space-y-2">
                  {REASONS.map((r) => (
                    <label key={r} className="flex items-center gap-2 text-sm">
                      <input type="radio" name="reason" className="accent-pisara" checked={reason === r} onChange={() => setReason(r)} />
                      {r}
                    </label>
                  ))}
                </fieldset>
                <label className="mt-4 block">
                  <span className="label">Details (optional)</span>
                  <textarea className="input min-h-20" value={details} onChange={(e) => setDetails(e.target.value)}
                    placeholder="e.g. Item 4 has the wrong answer." />
                </label>
                {state === "error" && <p className="alert-error mt-3">The report could not be sent. Please try again.</p>}
                <div className="mt-6 flex justify-end gap-3">
                  <button type="button" onClick={close} className="btn-secondary">Cancel</button>
                  <button type="submit" className="btn-primary" disabled={state === "sending"}>
                    {state === "sending" ? "Sending…" : "Send report"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
