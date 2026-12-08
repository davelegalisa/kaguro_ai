// Public page (no login needed) where anyone can request account deletion.
// Google Play asks for this link in the Data safety form.
import Link from "next/link";
import Logo from "@/components/Logo";
import { SUPPORT_EMAIL, deletionRequestLink } from "@/lib/support";

export const metadata = { title: "Delete your account · KaGuro AI" };

export default function DeleteAccountPage() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <Link href="/"><Logo /></Link>
      <h1 className="mt-10 font-display text-3xl font-semibold">Delete your KaGuro AI account</h1>
      <p className="mt-3 text-tinta/70">
        You can ask us to delete your account at any time. Deleting it removes all of your data from KaGuro AI.
      </p>

      <div className="card mt-8 space-y-3">
        <h2 className="font-semibold">What is deleted</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm text-tinta/80">
          <li>Your account: email address and login</li>
          <li>Your profile: name and school details</li>
          <li>Every lesson plan, test, and slide deck you saved</li>
          <li>Your usage records</li>
        </ul>
        <p className="text-sm text-tinta/60">
          Files you already downloaded to your phone or computer stay with you.
        </p>
      </div>

      <div className="card mt-5 space-y-3">
        <h2 className="font-semibold">How to request deletion</h2>
        <ol className="list-decimal space-y-1 pl-5 text-sm text-tinta/80">
          <li>Send an email from the address you signed up with, using the button below.</li>
          <li>We delete your account and all of its data within 7 days.</li>
          <li>We reply to confirm when it is done.</li>
        </ol>
        {SUPPORT_EMAIL ? (
          <a href={deletionRequestLink()} className="btn-primary mt-2">Email a deletion request</a>
        ) : (
          <p className="alert-error">The support email is not set yet. Add NEXT_PUBLIC_SUPPORT_EMAIL to the environment variables.</p>
        )}
        {SUPPORT_EMAIL && <p className="text-xs text-tinta/60">Or write to {SUPPORT_EMAIL}.</p>}
      </div>

      <p className="mt-8 text-sm text-tinta/60">
        See also our <Link href="/privacy" className="font-semibold text-pisara">Privacy Policy</Link>.
      </p>
    </div>
  );
}
