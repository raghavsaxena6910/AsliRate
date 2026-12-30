"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";

export type NavLink = { href: string; label: string };

/**
 * Phone navigation. The header only has room for the primary action, so every
 * other page sits behind this button. Closes on Escape, on outside click and
 * when a link is chosen.
 */
export function MobileMenu({ links, children }: { links: NavLink[]; children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  // Read when the menu opens; usePathname would force every dynamic page to wait on the URL.
  const [pathname, setPathname] = useState("");
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    const onDown = (e: PointerEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  return (
    <div ref={wrap} className="md:hidden">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => {
          setPathname(window.location.pathname);
          setOpen((o) => !o);
        }}
        className="grid size-11 place-items-center rounded-md text-ink hover:bg-paper-2"
      >
        {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
        <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
      </button>
      <nav
        id={id}
        aria-label="Site"
        hidden={!open}
        className="absolute inset-x-0 top-full border-b border-line bg-white px-4 pt-2 pb-5 shadow-[0_18px_30px_-22px_rgba(15,31,23,0.35)]"
      >
        <ul className="divide-y divide-line">
          {links.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                onClick={() => setOpen(false)}
                aria-current={pathname === l.href ? "page" : undefined}
                className="flex min-h-12 items-center text-[17px] font-medium text-ink aria-[current=page]:text-brand"
              >
                {l.label}
              </Link>
            </li>
          ))}
          {children && <li>{children}</li>}
        </ul>
      </nav>
    </div>
  );
}
