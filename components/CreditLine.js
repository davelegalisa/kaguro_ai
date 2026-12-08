"use client";
// The small "Developed by" line. Change the text here and it updates on every page.
import { usePathname } from "next/navigation";

export const CREDIT = "Developed by Francis Dave L.";

export function Credit({ className = "" }) {
  return <p className={`text-center text-xs text-tinta/45 ${className}`}>{CREDIT}</p>;
}

// Shown at the bottom of every page except the dashboard,
// which places the same line at the bottom of its own main column.
export default function SiteCredit() {
  const pathname = usePathname();
  if (pathname?.startsWith("/dashboard")) return null;
  return (
    <footer className="pb-6 pt-2">
      <Credit />
    </footer>
  );
}