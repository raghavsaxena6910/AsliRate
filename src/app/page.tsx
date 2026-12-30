import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PriceTag } from "@/components/landing/price-tag";
import { Layer } from "@/components/landing/layer";
import { RateLedger } from "@/components/landing/rate-ledger";
import { SiteFooter, SiteHeader } from "@/components/site/site-chrome";
import { AUTHOR } from "@/lib/blog/posts";
import { compareQuotes } from "@/lib/engine/compare";
import { formatINR, formatQty } from "@/lib/engine/money";
import { sampleComparison } from "@/lib/demo/sample-quotes";

/** Every rupee figure on this page comes from the engine's result for the sample quotes. */
function sampleFigures() {
  const r = compareQuotes(sampleComparison("2026-10-17"));
  const of = (id: string) => r.results.find((x) => x.quote_id === id)!;
  const boxes = r.qty_needed_milli / 1000;
  const c = of("C");
  return {
    quoted: formatINR(r.input.quotes.find((x) => x.id === "C")!.unit_price_paise),
    real: formatINR(c.effective_per_unit_paise),
    creditPerBox: formatINR(Math.round(of("B").gst_credit_paise / boxes)),
    freightPerBox: formatINR(Math.round(of("A").freight_paise / boxes)),
    spareBoxes: formatQty(c.excess_qty_milli),
  };
}

const STEPS = [
  {
    title: "Add your quotes",
    body: "Two to six suppliers for the same item. Upload PDF, Excel or Word files, or paste a WhatsApp message.",
  },
  {
    title: "Check the numbers",
    body: "Each figure is shown with the text it came from. You confirm it, or correct anything that was read wrongly.",
  },
  {
    title: "See the real ranking",
    body: "Suppliers in order of what the order really costs you, the working for each, and what to ask before you order.",
  },
];

const HOME_JSON_LD = [
  {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "AsliRate",
    url: "https://www.aslirate.in",
    logo: "https://www.aslirate.in/icon.png",
    email: "raghavjsaxena@gmail.com",
    founder: { "@type": "Person", name: "Raghav Saxena" },
    areaServed: "IN",
  },
  {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "AsliRate",
    url: "https://www.aslirate.in",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    description:
      "Compare supplier quotations by real landed cost in rupees: GST input credit, freight, minimum order and pack size included.",
    offers: [
      { "@type": "Offer", name: "Free", price: "0", priceCurrency: "INR" },
      { "@type": "Offer", name: "Pro", price: "999", priceCurrency: "INR", description: "Per month, plus GST" },
    ],
  },
];

/** Facts only: each one is true of the product today and matches the privacy policy. */
const TRUST = [
  {
    term: "Your quotes stay private",
    detail: "Files are kept in private storage in Mumbai. They're never shown to suppliers or sold.",
  },
  {
    term: "A calculator does the maths",
    detail: "The same quotes always give the same answer, to the paisa.",
  },
  {
    term: "Take your data, or delete it",
    detail: "Download everything, or delete your account and its files, from the Company page.",
  },
  {
    term: "No card to start",
    detail: "The free plan stays free. Pro is ₹999 a month plus GST, and you can cancel any time.",
  },
];

export default function Home() {
  const fig = sampleFigures();
  const leavesOut = [
    {
      term: "GST you can claim back",
      detail:
        "If you and the supplier are both GST-registered, their GST comes back to you as input tax credit. A price that includes GST can beat a lower price plus GST.",
      effect: `${fig.creditPerBox} a box back`,
      from: "Om Corrugators",
    },
    {
      term: "Freight and other charges",
      detail: "Delivery, loading and printing are added to the order. If a quote says nothing about freight, you're told to ask.",
      effect: `${fig.freightPerBox} a box more`,
      from: "Shree Balaji Packaging",
    },
    {
      term: "Minimum order and pack size",
      detail: "If you need 5,000 and the minimum is 10,000, you pay for 10,000. The extra stock is counted as cost.",
      effect: `${fig.spareBoxes} spare boxes`,
      from: "Kanha Paper Products",
    },
    {
      term: "Validity and delivery date",
      detail: "Expired quotes, and delivery times that miss your deadline, are pointed out before you order.",
      effect: "Flagged",
      from: "on any quote",
    },
    {
      term: "Whether it's the same item",
      detail: "A 5-ply box can't be compared fairly with a 3-ply one. You mark the mismatch when you check the numbers.",
      effect: "You mark it",
      from: "on any quote",
    },
  ];

  return (
    <>
      <SiteHeader />
      <main>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(HOME_JSON_LD) }} />
        <Layer index={0} className="bg-white">
          <div className="mx-auto grid max-w-6xl gap-12 px-4 pt-12 pb-16 sm:px-6 lg:grid-cols-[1fr_1.08fr] lg:items-start lg:gap-14 lg:pt-20 lg:pb-24">
            <div>
              <h1 className="t-display max-w-[13ch]">The lowest quote isn&rsquo;t always the lowest cost.</h1>
              <p className="t-lead mt-6 max-w-[46ch]">
                AsliRate counts GST credit, freight and minimum order, then ranks your suppliers by what each order really
                costs in rupees.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Button asChild size="lg">
                  <Link href="/tools/quote-comparison">Compare your quotes</Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link href="/demo">See a worked example</Link>
                </Button>
              </div>
              <p className="mt-5 max-w-[46ch] text-[15px] leading-relaxed text-ink-3">
                No sign-up needed to compare. With a free account you can upload PDF, Excel and Word quotes and run 3 comparisons a month.
              </p>
            </div>
            <RateLedger />
          </div>
        </Layer>

        <Layer index={1} className="border-t border-line bg-paper-2 md:border-t-0">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[0.8fr_1.6fr] lg:gap-16 lg:py-24">
            <div>
              <h2 className="t-h2">What a quote&rsquo;s price leaves out</h2>
              <p className="t-lead mt-4 max-w-[40ch]">
                Every supplier quotes in their own way. These five things decide which one is cheapest, and each is counted or
                checked before the ranking.
              </p>
              <Link
                href="/demo"
                className="mt-6 inline-block font-semibold text-brand underline underline-offset-4 hover:text-brand-deep"
              >
                See it on three sample quotes
              </Link>
            </div>
            <dl className="border-t-2 border-ink">
              {leavesOut.map((c) => (
                <div
                  key={c.term}
                  className="grid gap-x-8 gap-y-2 border-b border-line-2 py-5 sm:grid-cols-[1fr_11rem]"
                >
                  <dt className="t-h3">{c.term}</dt>
                  <dd className="max-w-[56ch] leading-relaxed text-ink-2 sm:col-start-1">{c.detail}</dd>
                  <dd className="sm:col-start-2 sm:row-span-2 sm:row-start-1 sm:text-right">
                    <span className="num block font-semibold text-brand-deep">{c.effect}</span>
                    <span className="text-sm text-ink-3">{c.from}</span>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </Layer>

        <Layer index={2} className="border-t border-line bg-white md:border-t-0">
          <div className="mx-auto grid max-w-6xl gap-14 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:items-center lg:gap-16 lg:py-24">
            <div className="lg:order-2">
              <h2 className="t-h2">
                {fig.quoted} on paper. {fig.real} in reality.
              </h2>
              <p className="t-lead mt-4 max-w-[46ch]">
                Kanha Paper Products has the cheapest rate of the three and the most expensive order. Its 10,000-box minimum
                doubles what you pay for the 5,000 boxes you need.
              </p>
              <p className="mt-4 max-w-[50ch] leading-relaxed text-ink-2">
                Every comparison comes with this working for each supplier, so you can show a partner or your CA why you chose
                one over another.
              </p>
            </div>
            <div className="pt-14 lg:order-1">
              <PriceTag />
            </div>
          </div>
        </Layer>

        <Layer index={3} id="how-it-works" className="scroll-mt-20 border-t border-line bg-paper-2 md:border-t-0">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
            <h2 className="t-h2">How it works</h2>
            <ol className="mt-10 grid gap-10 md:grid-cols-3 md:gap-0">
              {STEPS.map((s, i) => (
                <li key={s.title} className="md:border-t-2 md:border-brand md:pt-6 md:pr-10">
                  <h3 className="t-h3">
                    <span className="num text-brand">{i + 1}.</span> {s.title}
                  </h3>
                  <p className="mt-2 max-w-[38ch] leading-relaxed text-ink-2">{s.body}</p>
                </li>
              ))}
            </ol>
            <p className="mt-12 max-w-[70ch] leading-relaxed text-ink-2">
              Only have one quote? Use the free{" "}
              <Link href="/tools/landed-cost-calculator" className="font-semibold text-brand underline underline-offset-2">
                landed cost calculator
              </Link>{" "}
              or{" "}
              <Link href="/tools/gst-calculator" className="font-semibold text-brand underline underline-offset-2">
                GST calculator
              </Link>
              , or read the{" "}
              <Link href="/blog" className="font-semibold text-brand underline underline-offset-2">
                guides on GST credit, minimum order and freight terms
              </Link>
              .
            </p>
          </div>
        </Layer>

        <Layer index={4} className="border-t border-line bg-white md:border-t-0">
          <div className="mx-auto grid max-w-6xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_1.25fr] lg:gap-20 lg:py-24">
            <div>
              <h2 className="t-h2">Built by a former auditor</h2>
              <p className="t-lead mt-4 max-w-[44ch]">
                AsliRate is made by{" "}
                <a
                  href={AUTHOR.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-ink underline underline-offset-4 hover:text-brand"
                >
                  {AUTHOR.name}
                </a>
                , who was an audit associate at KPMG. That is why every result shows its working, and why you confirm the
                numbers before anything is ranked.
              </p>
            </div>
            <dl className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
              {TRUST.map((t) => (
                <div key={t.term}>
                  <dt className="t-h3">{t.term}</dt>
                  <dd className="mt-1.5 leading-relaxed text-ink-2">{t.detail}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Layer>

        <Layer index={5} className="bg-brand-deep text-white">
          <div className="mx-auto flex max-w-6xl flex-col items-start gap-8 px-4 py-16 sm:px-6 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="t-h2 text-white">Check your next order before you place it</h2>
              <p className="mt-3 max-w-[52ch] leading-relaxed text-white/85">
                Type in the quotes you have now and see the ranking straight away.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 md:shrink-0">
              <Button asChild size="lg" className="bg-white text-brand-deep hover:bg-brand-2">
                <Link href="/tools/quote-comparison">Compare your quotes</Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="border-white/40 bg-transparent text-white hover:bg-white/10">
                <Link href="/signup">Create a free account</Link>
              </Button>
            </div>
          </div>
        </Layer>
      </main>
      <SiteFooter />
    </>
  );
}
