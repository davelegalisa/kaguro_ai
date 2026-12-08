"use client";
// The small "Developed by" line. Its text lives in lib/credit.js.
import { usePathname } from "next/navigation";
import { CREDIT } from "@/lib/credit";

export { CREDIT };

export function Credit({ className = "" }) {
  return <p className={`text-center text-xs text-tinta/45 ${className}`}>{CREDIT}</p>;
}

// Shown at the bottom of every page except the home page and the dashboard,
// which place the same line in their own footers.
export default function SiteCredit() {
  const pathname = usePathname();
  if (pathname === "/" || pathname?.startsWith("/dashboard")) return null;
  return (
    <footer className="pb-6 pt-2">
      <Credit />
    </footer>
  );
}
