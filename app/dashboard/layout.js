"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Logo from "@/components/Logo";
import SessionProvider from "@/components/SessionProvider";
import { Credit } from "@/components/CreditLine";
import { getSupabase } from "@/lib/supabaseClient";

const NAV = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/dashboard/generate", label: "Generate" },
  { href: "/dashboard/library", label: "My Library" },
  { href: "/dashboard/account", label: "Account" },
];

export default function DashboardLayout({ children }) {
  const pathname = usePathname();
  const router = useRouter();

  async function signOut() {
    await getSupabase().auth.signOut();
    router.replace("/login");
  }

  return (
    <SessionProvider>
      <div className="min-h-screen md:flex">
        <aside className="border-b border-tinta/10 bg-white md:sticky md:top-0 md:h-screen md:w-60 md:shrink-0 md:border-b-0 md:border-r">
          <div className="flex items-center justify-between px-5 py-4 md:block md:py-6">
            <Link href="/dashboard"><Logo size={32} /></Link>
            <button onClick={signOut} className="btn-ghost md:hidden">Log out</button>
          </div>
          <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:pb-0">
            {NAV.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`whitespace-nowrap rounded-xl px-3 py-2 text-sm font-semibold transition ${
                    active ? "bg-pisara-light text-pisara" : "text-tinta/70 hover:bg-tinta/5"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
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
