import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/site/site-chrome";
import { GstCalculator } from "@/components/tools/gst-calculator";

export const metadata: Metadata = {
  title: "GST calculator: add or remove GST (inclusive and exclusive)",
  description:
    "Free GST calculator for India. Add GST to a price or take it out of a GST-inclusive price at 5%, 18%, 40% or any rate, with the CGST, SGST and IGST split.",
  alternates: { canonical: "/tools/gst-calculator" },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "AsliRate GST calculator",
  url: "https://www.aslirate.in/tools/gst-calculator",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Any",
  offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
};

export default function GstCalculatorPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <p className="text-sm font-semibold tracking-wide text-brand uppercase">Free tool</p>
          <h1 className="mt-2 max-w-[24ch] text-[2.2rem] leading-[1.1] font-bold tracking-[-0.02em] text-balance text-ink sm:text-[2.6rem]">
            GST calculator
          </h1>
          <p className="mt-3 max-w-[64ch] text-lg leading-relaxed text-ink-2">
            Add GST to a price, or take the GST out of a price that already includes it. See the CGST, SGST or IGST split.
            No sign-up needed.
          </p>
          <div className="mt-8">
            <GstCalculator />
          </div>

          <section className="prose-guide mt-14 max-w-[72ch]">
            <h2>How to add GST to a price</h2>
            <p>
              Multiply the price by the GST rate to get the tax, then add it on. At 18%, a price of ₹1,000 has ₹180 of GST,
              so the buyer pays ₹1,180. A quote that says <strong>exclusive of GST</strong>, <strong>plus GST</strong> or{" "}
              <strong>GST extra</strong> works this way: the tax is added on top of the rate you see.
            </p>
            <h2>How to remove GST from an inclusive price</h2>
            <p>
              Divide the price by 1 plus the rate. At 18%, divide by 1.18: a price of ₹1,180 <strong>inclusive of GST</strong>{" "}
              is ₹1,000 before tax, with ₹180 of GST inside it. A common mistake is to take 18% off the inclusive price,
              which gives ₹967.60 and understates the price.
            </p>
            <h2>CGST, SGST and IGST</h2>
            <p>
              When the seller and buyer are in the same state, the GST is split in half: one half is CGST for the central
              government and the other is SGST for the state. On an 18% item that is 9% each. When they are in different
              states, the full amount is charged as IGST. The total you pay is the same either way.
            </p>
            <h2>Which GST rate applies?</h2>
            <p>
              Since September 2025 most goods and services are taxed at 5% or 18%, with 40% for a short list of luxury and
              sin goods. A few items have special rates, such as 3% on gold and silver and 0.25% on rough diamonds; choose
              Other to enter those. The rate depends on the item&rsquo;s HSN or SAC code, so check it on the supplier&rsquo;s
              invoice.
            </p>
            <h2>If you are buying for a business</h2>
            <p>
              A GST-registered buyer can usually claim the GST back as{" "}
              <Link href="/blog/input-tax-credit-on-purchases">input tax credit</Link>, so the price before GST is the real
              cost. That is why a quote at ₹115 including GST can be cheaper than one at ₹100 plus GST. Read{" "}
              <Link href="/blog/gst-inclusive-vs-exclusive-price">GST inclusive vs exclusive prices</Link>, or use the{" "}
              <Link href="/tools/landed-cost-calculator">landed cost calculator</Link> to count freight and minimum order as
              well. This is general information, not tax advice; confirm GST treatment with your accountant.
            </p>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
