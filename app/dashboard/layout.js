"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Logo from "@/components/Logo";
import SessionProvider, { useSession } from "@/components/SessionProvider";
import { Credit } from "@/components/CreditLine";
import InstallAppButton from "@/components/InstallAppButton";
import {
  ChartIcon,
  CloseIcon,
  FolderIcon,
  HomeIcon,
  LibraryIcon,
  LogOutIcon,
  MenuIcon,
  SearchIcon,
  SparkIcon,
  UserIcon,
  UsersIcon,
} from "@/components/Icons";
import { getSupabase } from "@/lib/supabaseClient";

const NAV = [
  { href: "/dashboard", label: "Dashboard", Icon: HomeIcon },
  { href: "/dashboard/generate", label: "Generate", Icon: SparkIcon },
  { href: "/dashboard/library", label: "My Library", Icon: LibraryIcon },
  { href: "/dashboard/classes", label: "My Classes", Icon: UsersIcon },
  { href: "/dashboard/worksheets", label: "Worksheets", Icon: FolderIcon },
  { href: "/dashboard/item-analysis", label: "Item Analysis & MPS", Icon: ChartIcon },
  { href: "/dashboard/account", label: "Account", Icon: UserIcon },
];

export default function DashboardLayout({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const menuButton = useRef(null);
  const searchBox = useRef(null);

  // "/" or Ctrl+K (⌘K on Mac) jumps to search from anywhere in the dashboard.
  useEffect(() => {
    const onKey = (event) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(event.target?.tagName) || event.target?.isContentEditable;
      const slash = event.key === "/" && !typing && !event.ctrlKey && !event.metaKey && !event.altKey;
      const cmdK = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k";
      if (!slash && !cmdK) return;
      event.preventDefault();
      const pageBox = document.querySelector("[data-search-page]");
      if (pageBox) pageBox.focus();
      else if (searchBox.current && searchBox.current.offsetParent !== null) searchBox.current.focus();
      else router.push("/dashboard/search");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  function goSearch(event) {
    event.preventDefault();
    const q = searchBox.current?.value.trim() ?? "";
    router.push(q ? `/dashboard/search?q=${encodeURIComponent(q)}` : "/dashboard/search");
    if (searchBox.current) searchBox.current.value = "";
    searchBox.current?.blur();
  }

  // Close the phone menu whenever the page changes (a menu link, or the Back button).
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setMenuOpen(false);
  }

  async function signOut() {
    await getSupabase().auth.signOut();
    router.replace("/login");
  }

  return (
    <SessionProvider>
      <div className="min-h-screen md:flex">
        {/* Phones: a slim bar with the menu button. Computers: the sidebar. */}
        <aside
          inert={menuOpen}
          className="sticky top-0 z-30 border-b border-tinta/10 bg-white md:h-screen md:w-60 md:shrink-0 md:border-b-0 md:border-r"
        >
          <div className="flex items-center gap-2 px-3 py-3 md:block md:px-5 md:py-6">
            <button
              ref={menuButton}
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              aria-expanded={menuOpen}
              aria-controls="phone-menu"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-tinta hover:bg-tinta/5 md:hidden"
            >
              <MenuIcon size={22} />
            </button>
            <Link href="/dashboard" className="shrink-0"><Logo size={32} /></Link>
            <Link
              href="/dashboard/search"
              aria-label="Search"
              className="ml-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-tinta hover:bg-tinta/5 md:hidden"
            >
              <SearchIcon size={21} />
            </Link>
          </div>
          {pathname !== "/dashboard/search" && (
            <form role="search" onSubmit={goSearch} className="hidden px-3 pb-3 md:block">
              <div className="relative">
                <SearchIcon size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-tinta/40" />
                <input
                  ref={searchBox}
                  type="search"
                  name="q"
                  placeholder="Search"
                  aria-label="Search KaGuro (press / )"
                  className="w-full rounded-md border border-tinta/15 bg-papel py-2 pl-9 pr-8 text-sm placeholder:text-tinta/45 focus:border-pisara focus:bg-white focus:outline-none"
                />
                <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded border border-tinta/15 bg-white px-1.5 text-[11px] text-tinta/45">/</kbd>
              </div>
            </form>
          )}
          <nav className="hidden flex-col gap-1 px-3 md:flex">
            {NAV.map((item) => (
              <NavLink key={item.href} item={item} active={pathname === item.href} />
            ))}
          </nav>
          <div className="hidden px-3 pt-6 md:block">
            <InstallAppButton className="btn-secondary w-full" />
          </div>
          <button onClick={signOut} className="btn-ghost absolute bottom-6 left-5 hidden md:inline-flex">
            Log out
          </button>
        </aside>

        <PhoneMenu
          open={menuOpen}
          onClose={closeMenu}
          returnFocusTo={menuButton}
          pathname={pathname}
          onSignOut={signOut}
        />

        <main inert={menuOpen} className="flex flex-1 flex-col px-5 py-6 md:min-h-screen md:px-10 md:py-8">
          <div className="flex-1">{children}</div>
          <Credit className="mt-12" />
        </main>
      </div>
    </SessionProvider>
  );
}

function NavLink({ item, active, large = false, onClick }) {
  return (
    <Link
      href={item.href}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={`flex items-center whitespace-nowrap rounded-md font-semibold transition ${
        large ? "gap-3 px-3 py-3 text-base" : "gap-2.5 px-3 py-2 text-sm"
      } ${active ? "bg-pisara-light text-pisara" : "text-tinta/75 hover:bg-tinta/5 hover:text-tinta"}`}
    >
      <item.Icon size={large ? 20 : 18} className="shrink-0" />
      {item.label}
    </Link>
  );
}

// Phones only: the menu slides in from the left over a dimmed page.
function PhoneMenu({ open, onClose, returnFocusTo, pathname, onSignOut }) {
  const { user, profile } = useSession();
  const closeButton = useRef(null);
  const wasOpen = useRef(false);

  useEffect(() => {
    if (!open) {
      // Put focus back on the menu button after closing.
      if (wasOpen.current) returnFocusTo.current?.focus();
      wasOpen.current = false;
      return;
    }
    wasOpen.current = true;
    closeButton.current?.focus();
    const onKey = (event) => event.key === "Escape" && onClose();
    const wide = window.matchMedia("(min-width: 768px)"); // e.g. a tablet turned sideways shows the sidebar
    const onWide = () => wide.matches && onClose();
    const scroll = document.body.style.overflow;
    document.body.style.overflow = "hidden"; // the page behind doesn't scroll
    window.addEventListener("keydown", onKey);
    wide.addEventListener("change", onWide);
    return () => {
      window.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
      document.body.style.overflow = scroll;
    };
  }, [open, onClose, returnFocusTo]);

  const name = profile?.full_name?.trim();
  const itemClass = "flex w-full items-center gap-3 rounded-md px-3 py-3 text-base font-semibold transition hover:bg-tinta/5";

  return (
    <div className={`fixed inset-0 z-40 md:hidden ${open ? "" : "pointer-events-none"}`} inert={!open} aria-hidden={!open}>
      <div
        className={`absolute inset-0 bg-tinta/40 transition-opacity duration-200 ${open ? "opacity-100" : "opacity-0"}`}
        onClick={onClose}
      />
      {/* Slides with "left" (not transform) so the Download App help window still covers the whole screen. */}
      <div
        id="phone-menu"
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        className={`absolute inset-y-0 flex w-80 max-w-[85vw] flex-col bg-white shadow-xl transition-[left] duration-200 ease-out ${
          open ? "left-0" : "-left-80"
        }`}
      >
        <div className="h-1 shrink-0 bg-[linear-gradient(90deg,var(--color-pisara)_0_50%,var(--color-gumamela)_50%_100%)]" />
        <div className="flex items-center justify-between gap-2 border-b border-tinta/10 px-4 py-3">
          <Link href="/dashboard" onClick={onClose}><Logo size={32} /></Link>
          <button
            ref={closeButton}
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="flex h-10 w-10 items-center justify-center rounded-md text-tinta/70 hover:bg-tinta/5 hover:text-tinta"
          >
            <CloseIcon size={22} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-3">
          {(name || user?.email) && (
            <div className="mb-3 rounded-md bg-papel px-3 py-2.5">
              <p className="text-xs text-tinta/55">Signed in as</p>
              {name && <p className="truncate font-semibold">{name}</p>}
              <p className="truncate text-sm text-tinta/60">{user?.email}</p>
            </div>
          )}
          <nav className="flex flex-col gap-1">
            {NAV.map((item) => (
              <NavLink key={item.href} item={item} large active={pathname === item.href} onClick={onClose} />
            ))}
          </nav>
          <div className="my-3 border-t border-tinta/10" />
          <InstallAppButton className={`${itemClass} text-tinta/75 hover:text-tinta [&>svg]:mx-px`} />
          <button type="button" onClick={onSignOut} className={`${itemClass} text-gumamela`}>
            <LogOutIcon size={20} className="shrink-0" /> Log out
          </button>
        </div>
        <p className="border-t border-tinta/10 px-5 py-3 text-xs text-tinta/45">KaGuro AI · Your partner in teaching</p>
      </div>
    </div>
  );
}
