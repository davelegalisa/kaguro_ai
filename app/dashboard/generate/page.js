"use client";
import { useState } from "react";
import GeneratorForm from "@/components/GeneratorForm";
import ResourceEditor from "@/components/ResourceEditor";
import { generateResource } from "@/lib/api";
import { RESOURCE_TYPES } from "@/lib/options";

// Dashboard shortcuts open this page with ?type=lesson_plan, etc.
// (Dashboard pages render only in the browser, after the login check, so window is available.)
function typeFromUrl() {
  const type = new URLSearchParams(window.location.search).get("type");
  return RESOURCE_TYPES.some((t) => t.id === type) ? type : "assessment";
}

export default function GeneratePage() {
  const [initialType] = useState(typeFromUrl);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null); // { type, input, content }

  async function handleGenerate(form) {
    setBusy(true);
    setError("");
    try {
      const { content, input } = await generateResource(form);
      setResult({ type: input.type, input, content });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  if (result) {
    return (
      <div className="mx-auto max-w-5xl">
        <ResourceEditor resource={result} onBack={() => setResult(null)} backLabel="Generate more" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold">Generate</h1>
        <p className="mt-1 text-tinta/60">Start from a learning competency. You can edit everything afterward.</p>
      </div>
      {error && <p className="alert-error">{error}</p>}
      <GeneratorForm initialType={initialType} busy={busy} onSubmit={handleGenerate} />
    </div>
  );
}
