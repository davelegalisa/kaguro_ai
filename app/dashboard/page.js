"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "@/components/SessionProvider";
import { getSupabase } from "@/lib/supabaseClient";
import { RESOURCE_TYPES, typeLabel } from "@/lib/options";
import { PLAN_LABELS, limitFor, startOfMonthManila } from "@/lib/plans";

export default function DashboardPage() {
  const { user, profile, refreshProfile } = useSession();
  const [used, setUsed] = useState(0);
  const [recent, setRecent] = useState([]);

  const plan = profile?.plan ?? "pending";
  const limit = limitFor(plan);
  const firstName = (profile?.full_name || user?.email || "").split(" ")[0];

  useEffect(() => {
    const supabase = getSupabase();
    supabase
      .from("generations")
      .select("id", { count: "exact", head: true })
      .gte("created_at", startOfMonthManila().toISOString())
      .then(({ count }) => setUsed(count ?? 0));
    supabase
      .from("resources")
      .select("id, type, title, subject, grade_level, updated_at")
      .order("updated_at", { ascending: false })
      .limit(5)
      .then(({ data }) => setRecent(data ?? []));
  }, []);

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div>
        <h1 className="font-display text-3xl font-semibold">Good day, {firstName}!</h1>
        <p className="mt-1 text-tinta/60">What are we preparing for class today?</p>
      </div>

      {plan === "pending" && (
        <p className="alert-info">
          Your account is waiting for private-beta approval. You can fill in your school details below while you wait.
        </p>
      )}

      {/* Usage meter */}
      <div className="card">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold">{PLAN_LABELS[plan]} plan</span>
          <span className="text-tinta/60">{used} of {limit} generations used this month</span>
        </div>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-papel">
          <div
            className={`h-full rounded-full ${used >= limit ? "bg-gumamela" : "bg-pisara"}`}
            style={{ width: `${limit ? Math.min(100, (used / limit) * 100) : 0}%` }}
          />
        </div>
      </div>

      {/* Quick actions */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {RESOURCE_TYPES.map((t) => (
          <Link key={t.id} href={`/dashboard/generate?type=${t.id}`}
            className="card block transition hover:-translate-y-0.5 hover:border-pisara">
            <div className="mb-3 h-1.5 w-10 rounded-full bg-banig" />
            <h2 className="font-semibold">{t.label}</h2>
            <p className="mt-1 text-sm text-tinta/60">{t.description}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent resources */}
        <div className="card">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Recent resources</h2>
            <Link href="/dashboard/library" className="btn-ghost">View all</Link>
          </div>
          {recent.length === 0 ? (
            <p className="text-sm text-tinta/60">Nothing saved yet. Generate your first resource!</p>
          ) : (
            <ul className="divide-y divide-tinta/10">
              {recent.map((r) => (
                <li key={r.id} className="py-2.5">
                  <Link href={`/dashboard/library?open=${r.id}`} className="block hover:text-pisara">
                    <p className="text-sm font-semibold">{r.title}</p>
                    <p className="text-xs text-tinta/60">
                      {typeLabel(r.type)} · {r.subject} · {r.grade_level}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <SchoolDetailsForm profile={profile} onSaved={refreshProfile} />
      </div>
    </div>
  );
}

// School details appear in the header of every exported Word file.
function SchoolDetailsForm({ profile, onSaved }) {
  const FIELDS = [
    ["full_name", "Your name (as it should appear on documents)", "Juan Dela Cruz"],
    ["school_name", "School", "Sample Elementary School"],
    ["school_head", "School head", "Maria Santos"],
    ["division", "Schools division", "Schools Division of Calbayog City"],
    ["region", "Region", "Region VIII – Eastern Visayas"],
  ];
  const [form, setForm] = useState(() =>
    Object.fromEntries(FIELDS.map(([key]) => [key, profile?.[key] ?? ""]))
  );
  const [status, setStatus] = useState("");

  async function save(event) {
    event.preventDefault();
    setStatus("Saving…");
    const { error } = await getSupabase().from("profiles").update(form).eq("id", profile.id);
    setStatus(error ? `Could not save: ${error.message}` : "Saved!");
    if (!error) onSaved();
  }

  return (
    <form onSubmit={save} className="card space-y-3">
      <h2 className="font-semibold">School details for exported files</h2>
      {FIELDS.map(([key, label, placeholder]) => (
        <div key={key}>
          <label className="label" htmlFor={key}>{label}</label>
          <input id={key} className="input" value={form[key]} placeholder={placeholder}
            onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
        </div>
      ))}
      <div className="flex items-center gap-3">
        <button className="btn-primary" type="submit">Save details</button>
        <span className="text-sm text-tinta/60">{status}</span>
      </div>
    </form>
  );
}
