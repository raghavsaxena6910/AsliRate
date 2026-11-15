import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/site/site-chrome";

export const metadata: Metadata = {
  title: "Free tools for buyers: quote comparison, landed cost and GST calculators",
  description:
    "Free calculators for Indian businesses that buy from suppliers: compare quotations, work out landed cost per unit, and add or remove GST. No sign-up.",
  alternates: { canonical: "/tools" },
};

const TOOLS = [
  {
    href: "/tools/quote-comparison",
    name: "Compare supplier quotes",
    text: "Type in two to four quotations and see them ranked on real cost, after GST credit, freight, minimum order and pack size.",
  },
  {
    href: "/tools/landed-cost-calculator",
    name: "Landed cost calculator",
    text: "Enter one quote and see what each unit really costs you once everything is counted.",
  },
  {
    href: "/tools/gst-calculator",
    name: "GST calculator",
    text: "Add GST to a price or take it out of an inclusive price, with the CGST, SGST and IGST split.",
  },
];

export default function ToolsPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
          <p className="text-sm font-semibold tracking-wide text-brand uppercase">Free tools</p>
          <h1 className="mt-2 text-[2.2rem] leading-[1.1] font-bold tracking-[-0.02em] text-ink sm:text-[2.6rem]">
            Calculators for buyers
          </h1>
          <p className="mt-3 max-w-[60ch] text-lg leading-relaxed text-ink-2">
            Free to use, with no sign-up. They run on the same calculation engine as AsliRate.
          </p>
          <ul className="mt-8 divide-y divide-line border-y border-line">
            {TOOLS.map((t) => (
              <li key={t.href} className="py-6">
                <h2 className="text-xl font-bold text-ink">
                  <Link href={t.href} className="hover:underline">
                    {t.name}
                  </Link>
                </h2>
                <p className="mt-1.5 max-w-[62ch] text-ink-2">{t.text}</p>
                <Link href={t.href} className="mt-3 inline-flex items-center gap-1.5 font-semibold text-brand underline">
                  Open <span className="sr-only">{t.name}</span> <ArrowRight className="size-4" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
