"use client";
// Account page: who is logged in, how to install the app, privacy, and account deletion.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "@/components/SessionProvider";
import { getSupabase } from "@/lib/supabaseClient";
import { PLAN_LABELS } from "@/lib/plans";
import InstallAppButton from "@/components/InstallAppButton";

export default function AccountPage() {
  const { user, profile } = useSession();
  const router = useRouter();

  async function signOut() {
    await getSupabase().auth.signOut();
    router.replace("/login");
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="font-display text-3xl font-semibold">Account</h1>

      <div className="card space-y-1 text-sm">
        <p><span className="font-semibold">Name:</span> {profile?.full_name || "—"}</p>
        <p><span className="font-semibold">Email:</span> {user?.email}</p>
        <p><span className="font-semibold">Plan:</span> {PLAN_LABELS[profile?.plan] ?? profile?.plan}</p>
      </div>

      <div className="card space-y-3 text-sm">
        <h2 className="font-semibold">Install KaGuro AI on your phone</h2>
        <p className="text-tinta/70">Get KaGuro AI on your home screen so it opens like an app.</p>
        <InstallAppButton />
      </div>

      <div className="card flex flex-wrap gap-3">
        <Link href="/privacy" className="btn-secondary">Privacy Policy</Link>
        <Link href="/delete-account" className="btn-secondary text-gumamela">Delete my account</Link>
        <button onClick={signOut} className="btn-secondary">Log out</button>
      </div>
    </div>
  );
}
