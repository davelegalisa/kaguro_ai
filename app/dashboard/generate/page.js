"use client";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import GeneratorForm from "@/components/GeneratorForm";
import ResourceEditor from "@/components/ResourceEditor";
import { generateResource } from "@/lib/api";
import { RESOURCE_TYPES } from "@/lib/options";

// useSearchParams() needs a <Suspense> boundary around it.
export default function GeneratePage() {
  return (
    <Suspense fallback={null}>
      <Generate />
    </Suspense>
  );
}

function Generate() {
  // Dashboard shortcuts open this page with ?type=lesson_plan, ?type=unpacking, etc.
  const typeParam = useSearchParams().get("type");
  const initialType = RESOURCE_TYPES.some((t) => t.id === typeParam) ? typeParam : "assessment";

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null); // { type, input, content }
  const [refreshKey, setRefreshKey] = useState(0); // re-checks which AIs are available after a failed try

  async function handleGenerate(form) {
    setBusy(true);
    setError("");
    try {
      const { content, input } = await generateResource(form);
      setResult({ type: input.type, input, content });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err.message);
      setRefreshKey((k) => k + 1);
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
      <GeneratorForm key={initialType} initialType={initialType} busy={busy} onSubmit={handleGenerate} refreshKey={refreshKey} />
    </div>
  );
}
