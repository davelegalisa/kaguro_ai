"use client";
import Link from "next/link";
import { useCallback } from "react";
import { usePathname, useRouter } from "next/navigation";
import Logo from "@/components/Logo";
import SessionProvider from "@/components/SessionProvider";
import { Credit } from "@/components/CreditLine";
import InstallAppButton from "@/components/InstallAppButton";
import { ChartIcon, FolderIcon, HomeIcon, LibraryIcon, SparkIcon, UserIcon } from "@/components/Icons";
import { getSupabase } from "@/lib/supabaseClient";

const NAV = [
  { href: "/dashboard", label: "Dashboard", Icon: HomeIcon },
  { href: "/dashboard/generate", label: "Generate", Icon: SparkIcon },
  { href: "/dashboard/library", label: "My Library", Icon: LibraryIcon },
  { href: "/dashboard/worksheets", label: "Worksheets", Icon: FolderIcon },
  { href: "/dashboard/item-analysis", label: "Item Analysis & MPS", Icon: ChartIcon },
  { href: "/dashboard/account", label: "Account", Icon: UserIcon },
];

export default function DashboardLayout({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  // On phones the menu scrolls sideways; keep the current page's tab in view.
  // Runs when the menu first appears (after the login check) and on every page change.
  const navRef = useCallback(
    (nav) => {
      const active = nav?.querySelector(`a[href="${pathname}"]`);
      if (!active || nav.scrollWidth <= nav.clientWidth) return;
      nav.scrollLeft = Math.max(0, active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2);
    },
    [pathname]
  );

  async function signOut() {
    await getSupabase().auth.signOut();
    router.replace("/login");
  }

  return (
    <SessionProvider>
      <div className="min-h-screen md:flex">
        <aside className="border-b border-tinta/10 bg-white md:sticky md:top-0 md:h-screen md:w-60 md:shrink-0 md:border-b-0 md:border-r">
          <div className="flex items-center justify-between gap-2 px-5 py-4 md:block md:py-6">
            <Link href="/dashboard" className="shrink-0"><Logo size={32} /></Link>
            <div className="flex items-center gap-1 md:hidden">
              <InstallAppButton
                className="btn-primary whitespace-nowrap px-3 py-2 text-xs"
                showIcon={false}
                label={
                  <>
                    <span className="min-[380px]:hidden">Get App</span>
                    <span className="hidden min-[380px]:inline">Download App</span>
                  </>
                }
              />
              <button onClick={signOut} className="btn-ghost">Log out</button>
            </div>
          </div>
          <nav ref={navRef} className="relative flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:pb-0">
            {NAV.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-2.5 whitespace-nowrap rounded-md px-3 py-2 text-sm font-semibold transition ${
                    active ? "bg-pisara-light text-pisara" : "text-tinta/75 hover:bg-tinta/5 hover:text-tinta"
                  }`}
                >
                  <item.Icon size={18} className="shrink-0" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="hidden px-3 pt-6 md:block">
            <InstallAppButton className="btn-secondary w-full" />
          </div>
          <button onClick={signOut} className="btn-ghost absolute bottom-6 left-5 hidden md:inline-flex">
            Log out
          </button>
        </aside>
        <main className="flex flex-1 flex-col px-5 py-6 md:min-h-screen md:px-10 md:py-8">
          <div className="flex-1">{children}</div>
          <Credit className="mt-12" />
        </main>
      </div>
    </SessionProvider>
  );
}
