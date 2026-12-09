"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import Logo from "@/components/Logo";
import { getSupabase } from "@/lib/supabaseClient";
import { safeNext } from "@/lib/worksheetPaths";
import { PLAN_LIMITS } from "@/lib/plans";

// useSearchParams() needs a <Suspense> boundary around it.
export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  // Open the sign-up tab when the URL ends with ?mode=signup
  const [mode, setMode] = useState(searchParams.get("mode") === "signup" ? "signup" : "login");
  // Where to go after logging in, e.g. back to a public worksheet page (?next=/worksheets/...).
  const next = safeNext(searchParams.get("next")) ?? "/dashboard";
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Already logged in? Go straight to the dashboard.
  useEffect(() => {
    getSupabase().auth.getSession().then(({ data }) => {
      if (data.session) router.replace(next);
    });
  }, [router, next]);

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    const supabase = getSupabase();

    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setError(error.message);
      else router.replace(next);
    } else {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
          emailRedirectTo: `${window.location.origin}${next}`,
        },
      });
      if (error) setError(error.message);
      else if (data.session) router.replace(next);
      else setNotice("Check your email and click the confirmation link to finish creating your account.");
    }
    setBusy(false);
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-6 py-12">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-8 inline-block"><Logo showTagline /></Link>

        <div className="card p-7">
          {next.startsWith("/worksheets") && (
            <p className="alert-info mb-5 text-sm">
              Log in or create a free account to download worksheets. You&apos;ll go back to the worksheet right after.
            </p>
          )}
          <div className="mb-6 grid grid-cols-2 rounded-md bg-papel p-1 text-sm font-semibold">
            {["login", "signup"].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`rounded-[4px] py-2 transition ${mode === m ? "bg-white text-pisara shadow-sm" : "text-tinta/60"}`}
              >
                {m === "login" ? "Log in" : "Create account"}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signup" && (
              <div>
                <label className="label" htmlFor="fullName">Full name</label>
                <input id="fullName" className="input" required value={fullName}
                  onChange={(e) => setFullName(e.target.value)} placeholder="Juan Dela Cruz" />
              </div>
            )}
            <div>
              <label className="label" htmlFor="email">Email</label>
              <input id="email" type="email" className="input" required value={email}
                onChange={(e) => setEmail(e.target.value)} placeholder="you@deped.gov.ph" />
            </div>
            <div>
              <label className="label" htmlFor="password">Password</label>
              <input id="password" type="password" className="input" required minLength={8} value={password}
                onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" />
            </div>

            {error && <p className="alert-error">{error}</p>}
            {notice && <p className="alert-info">{notice}</p>}

            <button type="submit" className="btn-primary w-full py-3" disabled={busy}>
              {busy ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}
            </button>
          </form>

          {mode === "signup" && (
            <p className="mt-4 text-xs text-tinta/60">
              KaGuro AI is free to use. Each account gets {PLAN_LIMITS.free} generations a month.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
