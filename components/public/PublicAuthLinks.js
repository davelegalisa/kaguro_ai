"use client";
// Top-right buttons on public pages: Log in / Sign up, or Dashboard when already logged in.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLoggedIn } from "./WorksheetDownload";

export default function PublicAuthLinks() {
  const state = useLoggedIn();
  const next = encodeURIComponent(usePathname());
  if (state === "in")
    return (
      <Link href="/dashboard" className="btn-primary h-10 px-4 text-sm">
        Dashboard
      </Link>
    );
  return (
    <span className="flex items-center gap-2">
      <Link href={`/login?next=${next}`} className="btn-secondary h-10 px-3.5 text-sm">Log in</Link>
      <Link href={`/login?mode=signup&next=${next}`} className="btn-primary h-10 px-3.5 text-sm">
        <span>Sign up<span className="hidden sm:inline"> free</span></span>
      </Link>
    </span>
  );
}
