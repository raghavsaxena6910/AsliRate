import Link from "next/link";
import { signOut } from "@/lib/auth/actions";
import { MobileMenu, type NavLink } from "./mobile-menu";
import { Wordmark } from "./site-chrome";

const APP_NAV: NavLink[] = [
  { href: "/dashboard", label: "Comparisons" },
  { href: "/onboarding", label: "Company" },
  { href: "/billing", label: "Plan" },
];

/** Header for signed-in pages. Static, so it renders instantly. */
export function AppHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white">
      <div className="relative mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Wordmark />
        <nav aria-label="Main" className="hidden items-center gap-2 md:flex">
          {APP_NAV.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="rounded-md px-3 py-2 text-[15px] font-medium text-ink-2 transition-colors hover:bg-paper-2 hover:text-ink"
            >
              {l.label}
            </Link>
          ))}
          <form action={signOut}>
            <button
              type="submit"
              className="rounded-md px-3 py-2 text-[15px] font-medium text-ink-2 transition-colors hover:bg-paper-2 hover:text-ink"
            >
              Log out
            </button>
          </form>
        </nav>
        <MobileMenu links={APP_NAV}>
          <form action={signOut}>
            <button type="submit" className="flex min-h-12 w-full items-center text-[17px] font-medium text-ink">
              Log out
            </button>
          </form>
        </MobileMenu>
      </div>
    </header>
  );
}
