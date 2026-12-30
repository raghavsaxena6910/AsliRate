"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Plus, Trash2 } from "lucide-react";
import { track } from "@/lib/analytics";
import { compareQuotes } from "@/lib/engine/compare";
import { formatINR, formatQty, rupeesToPaise } from "@/lib/engine/money";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Segmented } from "@/components/ui/segmented";
import { Button } from "@/components/ui/button";
import { singular } from "@/lib/units";

type YesNo = "yes" | "no";

type Row = {
  id: string;
  name: string;
  price: string;
  gstRate: string;
  gst: "extra" | "included";
  gstin: YesNo;
  freightMode: "extra" | "included";
  freight: string;
  moq: string;
  pack: string;
};

const MAX_QUOTES = 4;

const blank = (id: string, name: string): Row => ({
  id,
  name,
  price: "",
  gstRate: "18",
  gst: "extra",
  gstin: "yes",
  freightMode: "extra",
  freight: "",
  moq: "",
  pack: "",
});

// Three sample quotes so the page shows a result straight away.
const SAMPLE: Row[] = [
  { ...blank("q1", "Supplier A"), price: "18", freight: "6000" },
  { ...blank("q2", "Supplier B"), price: "19.50", gst: "included", freightMode: "included" },
  { ...blank("q3", "Supplier C"), price: "17", freight: "5000", moq: "8000" },
];

const num = (s: string) => {
  const n = Number(s.replace(/,/g, "").trim());
  return Number.isFinite(n) && n > 0 ? n : null;
};

/** Type in two to four quotes and see them ranked. Runs in the browser; nothing is saved. */
export function QuickCompare() {
  const [unit, setUnit] = useState("boxes");
  const [qty, setQty] = useState("5000");
  const [registered, setRegistered] = useState<YesNo>("yes");
  const [rows, setRows] = useState<Row[]>(SAMPLE);
  const nextId = useRef(4);

  const set = (id: string, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const add = () => {
    const n = nextId.current++;
    setRows((rs) => [...rs, blank(`q${n}`, `Supplier ${String.fromCharCode(65 + rs.length)}`)]);
  };
  const remove = (id: string) => setRows((rs) => rs.filter((r) => r.id !== id));
  const clear = () => {
    nextId.current = 3;
    setRows([blank("q1", "Supplier A"), blank("q2", "Supplier B")]);
  };

  const u = unit.trim() || "units";

  const out = useMemo(() => {
    const need = num(qty);
    if (!need) return { error: "Enter the quantity you need." };
    const quotes = [];
    for (const r of rows) {
      const label = r.name.trim() || "This supplier";
      if (!r.price.trim()) return { error: `Enter a price for ${label}.` };
      let pricePaise: number;
      try {
        pricePaise = rupeesToPaise(r.price);
      } catch {
        return { error: `${label}: enter the price as a number, like 18 or 19.50.` };
      }
      let freightPaise: number | null = null;
      if (r.freightMode === "extra" && r.freight.trim()) {
        try {
          freightPaise = rupeesToPaise(r.freight);
        } catch {
          return { error: `${label}: enter freight as a rupee amount, like 6000.` };
        }
      }
      quotes.push({
        id: r.id,
        supplier_name: label,
        unit_price_paise: pricePaise,
        price_basis: 1,
        gst_treatment: r.gst,
        gst_rate_percent: Number(r.gstRate),
        supplier_gstin: null,
        tax_invoice_confirmed: r.gstin === "yes",
        freight_treatment: r.freightMode === "extra" ? (freightPaise == null ? ("not_mentioned" as const) : ("extra" as const)) : ("included" as const),
        freight_paise: freightPaise,
        moq: num(r.moq),
        pack_size: num(r.pack),
      });
    }
    try {
      return {
        result: compareQuotes({
          item_description: "Quick comparison",
          unit: u,
          qty_needed: Math.round(need * 1000) / 1000,
          buyer_gst_registered: registered === "yes",
          as_of: "2026-01-01", // only used for validity and deadline checks, which this page skips
          quotes,
        }),
      };
    } catch {
      return { error: "Some of the numbers can't be used. Use at most 3 decimal places for quantities." };
    }
  }, [qty, u, registered, rows]);

  // Count one "used" event the first time someone changes anything.
  const first = useRef(true);
  const tracked = useRef(false);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (!tracked.current) {
      tracked.current = true;
      track("quick_compare_used");
    }
  }, [out]);

  // Hide the phone summary bar once the full result is on screen.
  const resultRef = useRef<HTMLElement>(null);
  const [resultSeen, setResultSeen] = useState(false);
  useEffect(() => {
    const el = resultRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setResultSeen(e.isIntersecting || e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const res = "result" in out ? out.result : null;
  const best = res?.results[0];
  const lowestQuoted = useMemo(() => {
    let min: { id: string; paise: number } | null = null;
    for (const r of rows) {
      try {
        const p = rupeesToPaise(r.price);
        if (!min || p < min.paise) min = { id: r.id, paise: p };
      } catch {
        // ignore rows without a usable price
      }
    }
    return min?.id ?? null;
  }, [rows]);

  return (
    <div className="grid min-w-0 gap-8 lg:grid-cols-[minmax(0,1fr)_23.5rem] lg:items-start">
      <form className="grid min-w-0 gap-6" onSubmit={(e) => e.preventDefault()} aria-label="Your quotes">
        <fieldset className="grid gap-5 rounded-2xl border border-line-2 bg-white p-6 sm:grid-cols-3">
          <legend className="sr-only">What you are buying</legend>
          <Field id="qc-qty" label="Quantity you need">
            <Input id="qc-qty" inputMode="decimal" className="num" value={qty} onChange={(e) => setQty(e.target.value)} />
          </Field>
          <Field id="qc-unit" label="Unit">
            <Input id="qc-unit" value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="pieces, kg, boxes" />
          </Field>
          <Group label="You are GST-registered">
            <Segmented
              aria-label="You are GST-registered"
              value={registered}
              onValueChange={(v) => setRegistered(v)}
              options={[
                { value: "yes", label: "Yes" },
                { value: "no", label: "No" },
              ]}
            />
          </Group>
        </fieldset>

        <div className="grid gap-5 md:grid-cols-2">
          {rows.map((r, i) => (
            <fieldset key={r.id} className="grid min-w-0 content-start gap-4 rounded-2xl border border-line-2 bg-white p-5">
              <legend className="sr-only">Quote {i + 1}</legend>
              <div className="flex items-end gap-2">
                <div className="min-w-0 flex-1">
                  <Label htmlFor={`${r.id}-name`} className="mb-1.5 block">
                    Supplier
                  </Label>
                  <Input id={`${r.id}-name`} value={r.name} onChange={(e) => set(r.id, { name: e.target.value })} />
                </div>
                {rows.length > 2 && (
                  <Button type="button" variant="ghost" size="icon" aria-label={`Remove ${r.name || `quote ${i + 1}`}`} onClick={() => remove(r.id)}>
                    <Trash2 className="size-4" aria-hidden />
                  </Button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Field id={`${r.id}-price`} label="Price per unit (₹)">
                  <Input id={`${r.id}-price`} inputMode="decimal" className="num" value={r.price} onChange={(e) => set(r.id, { price: e.target.value })} />
                </Field>
                <Field id={`${r.id}-rate`} label="GST rate">
                  <select
                    id={`${r.id}-rate`}
                    value={r.gstRate}
                    onChange={(e) => set(r.id, { gstRate: e.target.value })}
                    className="h-11 w-full rounded-md border border-input bg-white px-3 text-base text-ink sm:text-[15px]"
                  >
                    {["0", "5", "18", "40"].map((x) => (
                      <option key={x} value={x}>
                        {x}%
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Group label="GST in the price">
                  <Segmented
                    aria-label={`GST in the price, ${r.name}`}
                    value={r.gst}
                    onValueChange={(v) => set(r.id, { gst: v })}
                    options={[
                      { value: "extra", label: "Extra" },
                      { value: "included", label: "Included" },
                    ]}
                  />
                </Group>
                <Group label="Has a GSTIN">
                  <Segmented
                    aria-label={`Supplier has a GSTIN, ${r.name}`}
                    value={r.gstin}
                    onValueChange={(v) => set(r.id, { gstin: v })}
                    options={[
                      { value: "yes", label: "Yes" },
                      { value: "no", label: "No" },
                    ]}
                  />
                </Group>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Group label="Freight">
                  <Segmented
                    aria-label={`Freight, ${r.name}`}
                    value={r.freightMode}
                    onValueChange={(v) => set(r.id, { freightMode: v })}
                    options={[
                      { value: "extra", label: "Extra" },
                      { value: "included", label: "Included" },
                    ]}
                  />
                </Group>
                {r.freightMode === "extra" ? (
                  <Field id={`${r.id}-freight`} label="Freight (₹)">
                    <Input
                      id={`${r.id}-freight`}
                      inputMode="decimal"
                      className="num"
                      value={r.freight}
                      placeholder="Not given"
                      onChange={(e) => set(r.id, { freight: e.target.value })}
                    />
                  </Field>
                ) : (
                  <span />
                )}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Field id={`${r.id}-moq`} label="Minimum order">
                  <Input id={`${r.id}-moq`} inputMode="decimal" className="num" value={r.moq} placeholder="None" onChange={(e) => set(r.id, { moq: e.target.value })} />
                </Field>
                <Field id={`${r.id}-pack`} label="Pack size">
                  <Input id={`${r.id}-pack`} inputMode="decimal" className="num" value={r.pack} placeholder="Any" onChange={(e) => set(r.id, { pack: e.target.value })} />
                </Field>
              </div>
            </fieldset>
          ))}
        </div>

        <div className="flex flex-wrap gap-3">
          {rows.length < MAX_QUOTES && (
            <Button type="button" variant="outline" onClick={add}>
              <Plus className="size-4" aria-hidden /> Add another quote
            </Button>
          )}
          <Button type="button" variant="ghost" onClick={clear}>
            Clear the sample and start blank
          </Button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-2xl bg-paper-2 p-6">
          <p className="max-w-[46ch] leading-relaxed text-ink-2">
            With a free account you can upload PDF, Excel and Word quotes instead of typing, then save, share and export the
            comparison.
          </p>
          <Button asChild>
            <Link href="/signup?ref=quick-compare">Create a free account</Link>
          </Button>
        </div>
      </form>

      <section
        ref={resultRef}
        id="result"
        aria-label="Result"
        className="min-w-0 scroll-mt-20 rounded-2xl border-2 border-brand bg-white p-5 sm:p-6 lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto"
      >
        {"error" in out ? (
          <p role="status" className="text-ink-2">
            {out.error}
          </p>
        ) : (
          res &&
          best && (
            <>
              <div aria-live="polite">
                <h2 className="t-h3 text-[1.45rem] leading-tight break-words">{best.supplier_name} is cheapest for you</h2>
                <p className="mt-2 leading-relaxed text-ink-2">
                  {res.results.length > 1 && res.savings_vs_runner_up_paise > 0
                    ? `${formatINR(res.savings_vs_runner_up_paise)} less on this order than ${res.results[1].supplier_name}. `
                    : ""}
                  {lowestQuoted && lowestQuoted !== best.quote_id
                    ? "The lowest rate on paper is not the cheapest once everything is counted."
                    : ""}
                </p>
              </div>

              <ol className="mt-5 border-t border-line" aria-label="Ranked quotes">
                {res.results.map((q) => (
                  <li key={q.quote_id} className="border-b border-line py-3.5">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="min-w-0 font-semibold break-words text-ink">
                        <span className="num text-ink-3">{q.rank}.</span> {q.supplier_name}
                      </span>
                      <span className={`num shrink-0 text-lg font-bold ${q.rank === 1 ? "text-brand" : "text-ink"}`}>
                        {formatINR(q.effective_per_unit_paise)}
                      </span>
                    </div>
                    <p className="num mt-1 text-sm leading-relaxed text-ink-2">
                      Buy {formatQty(q.purchase_qty_milli)}, pay {formatINR(q.cash_outlay_paise)}
                      {q.gst_credit_paise > 0 && `, get ${formatINR(q.gst_credit_paise)} GST back`}
                    </p>
                    <p className="num text-sm text-ink-2">
                      Real cost {formatINR(q.effective_cost_paise)}
                      {q.rank > 1 && <span className="text-ink-3">, {formatINR(q.difference_from_best_paise)} above the best</span>}
                    </p>
                  </li>
                ))}
              </ol>
              <p className="mt-3 text-[13px] leading-relaxed text-ink-3">
                Rates are per {singular(u)}, for the {formatQty(res.qty_needed_milli)} {u} you need. Real cost is after GST you
                can claim back.
              </p>

              {res.results.some((q) => q.warnings.some((w) => w.code !== "LOW_CONFIDENCE")) && (
                <ul className="mt-4 space-y-2">
                  {res.results.flatMap((q) =>
                    q.warnings
                      .filter((w) => w.code !== "LOW_CONFIDENCE")
                      .map((w) => (
                        <li key={`${q.quote_id}-${w.code}`} className="flex gap-2 rounded-md bg-amber-2 px-3 py-2 text-[14px] text-amber">
                          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
                          <span>
                            <strong>{q.supplier_name}:</strong> {w.message}
                          </span>
                        </li>
                      )),
                  )}
                </ul>
              )}
            </>
          )
        )}
      </section>

      {/* Phones: the answer stays in view while the quotes are being typed. */}
      {best && !resultSeen && (
        <a
          href="#result"
          className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t border-line-2 bg-white px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-[0_-14px_28px_-20px_rgba(15,31,23,0.45)] lg:hidden"
        >
          <span className="min-w-0">
            <span className="block truncate font-semibold text-ink">{best.supplier_name} is cheapest</span>
            <span className="num text-sm text-ink-2">
              {formatINR(best.effective_per_unit_paise)} per {singular(u)}
            </span>
          </span>
          <span className="shrink-0 font-semibold text-brand underline underline-offset-4">See ranking</span>
        </a>
      )}
    </div>
  );
}

function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <Label htmlFor={id} className="mb-1.5 block">
        {label}
      </Label>
      {children}
    </div>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <span className="mb-1.5 block text-sm font-medium text-ink-2">{label}</span>
      {children}
    </div>
  );
}
