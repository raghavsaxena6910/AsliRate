import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { MobileMenu, type NavLink } from "./mobile-menu";
import mark from "@/assets/aslirate-mark.png";

/** Logo mark + two-tone wordmark, echoing the logo's "Asli" / "Rate" split. */
export function Wordmark({ className = "", size = 40 }: { className?: string; size?: number }) {
  return (
    <Link href="/" className={`inline-flex items-center gap-2 ${className}`} aria-label="AsliRate home">
      <Image src={mark} alt="" width={size} height={size} priority className="shrink-0" />
      <span className="text-[20px] leading-none font-[760] tracking-[-0.025em]">
        <span className="text-ink">Asli</span>
        <span className="text-brand">Rate</span>
      </span>
    </Link>
  );
}

const MAIN_NAV: NavLink[] = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/tools", label: "Free tools" },
  { href: "/blog", label: "Guides" },
  { href: "/pricing", label: "Pricing" },
];

const MOBILE_NAV: NavLink[] = [
  { href: "/tools/quote-comparison", label: "Compare quotes" },
  { href: "/demo", label: "Worked example" },
  ...MAIN_NAV.slice(1),
  { href: "/login", label: "Log in" },
  { href: "/signup", label: "Create a free account" },
];

/**
 * Public header. The one primary action everywhere is comparing quotes, which
 * needs no account; the guided demo sits beside it for people who want to
 * watch first.
 */
export function SiteHeader({ cta = "compare" }: { cta?: "compare" | "signup" }) {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white">
      <div className="relative mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Wordmark />
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {MAIN_NAV.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="rounded-md px-3 py-2 text-[15px] font-medium text-ink-2 transition-colors hover:bg-paper-2 hover:text-ink"
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-1.5 sm:gap-2">
          <Link
            href="/login"
            className="hidden rounded-md px-3 py-2 text-[15px] font-medium text-ink-2 transition-colors hover:bg-paper-2 hover:text-ink md:inline-block"
          >
            Log in
          </Link>
          <Button asChild size="sm" className="h-10 px-4 max-[359px]:hidden">
            {cta === "signup" ? <Link href="/signup">Sign up free</Link> : <Link href="/tools/quote-comparison">Compare quotes</Link>}
          </Button>
          <MobileMenu links={MOBILE_NAV} />
        </div>
      </div>
    </header>
  );
}

const FOOTER_GROUPS: { title: string; links: NavLink[] }[] = [
  {
    title: "Product",
    links: [
      { href: "/tools/quote-comparison", label: "Compare quotes" },
      { href: "/demo", label: "Worked example" },
      { href: "/pricing", label: "Pricing" },
      { href: "/signup", label: "Create an account" },
    ],
  },
  {
    title: "Free tools",
    links: [
      { href: "/tools/landed-cost-calculator", label: "Landed cost calculator" },
      { href: "/tools/gst-calculator", label: "GST calculator" },
      { href: "/blog", label: "Buyer guides" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/contact", label: "Contact" },
      { href: "/privacy", label: "Privacy" },
      { href: "/terms", label: "Terms" },
      { href: "/refunds", label: "Refunds" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line bg-paper-2">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-x-6 gap-y-10 px-4 pt-12 pb-10 sm:px-6 md:grid-cols-[1.3fr_repeat(3,1fr)]">
        <div className="col-span-2 max-w-[34ch] md:col-span-1">
          <Wordmark size={32} />
          <p className="mt-4 text-[15px] leading-relaxed text-ink-2">
            Compare supplier quotes on what each order really costs: GST credit, freight and minimum order counted.
          </p>
        </div>
        {FOOTER_GROUPS.map((g) => (
          <nav key={g.title} aria-label={g.title}>
            <h2 className="text-sm font-semibold text-ink">{g.title}</h2>
            <ul className="mt-3 space-y-2.5">
              {g.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-[15px] text-ink-2 transition-colors hover:text-ink hover:underline">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-line">
        <p className="mx-auto max-w-6xl px-4 py-5 text-sm text-ink-3 sm:px-6">© 2026 AsliRate</p>
      </div>
    </footer>
  );
}
