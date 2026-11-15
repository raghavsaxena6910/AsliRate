import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/site/site-chrome";
import { QuickCompare } from "@/components/tools/quick-compare";

export const metadata: Metadata = {
  title: "Compare supplier quotes online, free and without sign-up",
  description:
    "Type in two to four supplier quotations and see which is really cheapest after GST credit, freight, minimum order and pack size. Free, no account needed.",
  alternates: { canonical: "/tools/quote-comparison" },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "AsliRate quick quote comparison",
  url: "https://www.aslirate.in/tools/quote-comparison",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Any",
  offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
};

export default function QuoteComparisonPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <p className="text-sm font-semibold tracking-wide text-brand uppercase">Free tool</p>
          <h1 className="mt-2 max-w-[24ch] text-[2.2rem] leading-[1.1] font-bold tracking-[-0.02em] text-balance text-ink sm:text-[2.6rem]">
            Compare supplier quotes
          </h1>
          <p className="mt-3 max-w-[64ch] text-lg leading-relaxed text-ink-2">
            Type in two to four quotations and see which one is really cheapest. The sample below is three quotes for 5,000
            boxes; change the numbers to your own. No sign-up needed, and nothing you type is saved.
          </p>
          <div className="mt-8">
            <QuickCompare />
          </div>

          <section className="prose-guide mt-14 max-w-[72ch]">
            <h2>How the ranking works</h2>
            <ol>
              <li>
                Each quote&rsquo;s quantity is rounded up to its <strong>minimum order</strong> and to whole{" "}
                <strong>packs</strong>, because that is what you would pay for.
              </li>
              <li>Freight is added to the goods, and GST is worked out on the total.</li>
              <li>
                If you are GST-registered and the supplier has a GSTIN, the GST comes off as{" "}
                <Link href="/blog/input-tax-credit-on-purchases">input tax credit</Link>. Otherwise it stays in as cost.
              </li>
              <li>The result is divided by the quantity you need, and the quotes are ranked on that real rate.</li>
            </ol>
            <p>
              This is the same calculation engine AsliRate uses for full comparisons. For the reasoning behind each step,
              read the <Link href="/blog/how-to-compare-supplier-quotations">7-point checklist for comparing quotations</Link>
              . For one quote, use the <Link href="/tools/landed-cost-calculator">landed cost calculator</Link>; to add or
              remove GST on a price, use the <Link href="/tools/gst-calculator">GST calculator</Link>. This is general
              information, not tax advice; confirm GST treatment with your accountant.
            </p>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
