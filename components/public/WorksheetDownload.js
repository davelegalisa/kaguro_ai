"use client";
// Download button on the public worksheet pages.
// Visitors see "Log in to download"; after logging in they come back to this page and can download.
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { DownloadIcon } from "@/components/Icons";
import { getSupabase } from "@/lib/supabaseClient";

export function useLoggedIn() {
  const [state, setState] = useState("checking"); // checking | in | out
  useEffect(() => {
    const supabase = getSupabase();
    let active = true;
    supabase.auth.getSession().then(({ data }) => active && setState(data.session ? "in" : "out"));
    const { data: listener } = supabase.auth.onAuthStateChange((_e, session) => active && setState(session ? "in" : "out"));
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);
  return state;
}

export default function WorksheetDownload({ id, compact = false, title }) {
  const state = useLoggedIn();
  const here = usePathname();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const next = encodeURIComponent(here);

  async function download() {
    setBusy(true);
    setProblem("");
    const supabase = getSupabase();
    const { data: row, error } = await supabase.from("worksheets").select("file_path, file_name").eq("id", id).maybeSingle();
    const signed = row && !error ? await supabase.storage.from("worksheets").createSignedUrl(row.file_path, 120, { download: row.file_name }) : null;
    setBusy(false);
    if (!signed?.data?.signedUrl) return setProblem("The worksheet could not be downloaded. Please try again.");
    window.location.href = signed.data.signedUrl;
  }

  if (state === "in")
    return (
      <span className={compact ? "" : "block space-y-2"}>
        <button type="button" onClick={download} disabled={busy} className={compact ? "btn-secondary px-3" : "btn-primary w-full sm:w-auto"}
          aria-label={compact && title ? `Download ${title}` : undefined}>
          <DownloadIcon size={16} /> {busy ? "Preparing…" : "Download"}
        </button>
        {problem && <span className="block text-xs text-gumamela">{problem}</span>}
      </span>
    );

  if (state === "checking")
    return (
      <button type="button" disabled className={compact ? "btn-secondary px-3" : "btn-primary w-full sm:w-auto"}>
        <DownloadIcon size={16} /> Download
      </button>
    );

  if (compact)
    return (
      <Link href={`/login?next=${next}`} className="btn-secondary px-3" aria-label={title ? `Log in to download ${title}` : undefined}>
        <DownloadIcon size={16} /> Log in to download
      </Link>
    );

  return (
    <span className="block space-y-3">
      <span className="flex flex-wrap gap-2">
        <Link href={`/login?mode=signup&next=${next}`} className="btn-primary">Sign up free to download</Link>
        <Link href={`/login?next=${next}`} className="btn-secondary">Log in</Link>
      </span>
      <span className="block text-sm text-tinta/60">
        Downloading worksheets needs a free KaGuro AI account. You&apos;ll come right back here after logging in.
      </span>
    </span>
  );
}

// "Are you a teacher?" box, hidden from teachers who are already logged in.
export function SignupPrompt() {
  const state = useLoggedIn();
  if (state !== "out") return null;
  return (
    <section className="card flex flex-wrap items-center justify-between gap-4 border-pisara/20 bg-pisara-light/40">
      <div>
        <h2 className="font-semibold">Are you a teacher?</h2>
        <p className="text-sm text-tinta/65">KaGuro AI also makes MATATAG lesson plans, tests with TOS, slides, and class records. Free to start.</p>
      </div>
      <Link href="/login?mode=signup" className="btn-primary">Sign up free</Link>
    </section>
  );
}
