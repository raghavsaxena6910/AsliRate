"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Plus, Trash2, Trophy } from "lucide-react";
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
    <div className="grid min-w-0 gap-8">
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

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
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
                    className="h-11 w-full rounded-md border border-input bg-white px-3 text-[15px] text-ink"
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
      </form>

      <section aria-live="polite" aria-label="Result" className="min-w-0 rounded-2xl border-2 border-brand bg-white p-6">
        {"error" in out ? (
          <p className="text-ink-2">{out.error}</p>
        ) : (
          res &&
          best && (
            <>
              <p className="text-sm font-semibold tracking-wide text-ink-3 uppercase">Cheapest for you</p>
              <p className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="text-[2rem] leading-tight font-extrabold tracking-[-0.02em] text-brand-deep">{best.supplier_name}</span>
                <span className="num text-xl font-semibold text-ink">
                  {formatINR(best.effective_per_unit_paise)} per {singular(u)}
                </span>
              </p>
              <p className="mt-2 max-w-[70ch] text-ink-2">
                {res.results.length > 1 && res.savings_vs_runner_up_paise > 0
                  ? `${formatINR(res.savings_vs_runner_up_paise)} cheaper on this order than ${res.results[1].supplier_name}. `
                  : ""}
                {lowestQuoted && lowestQuoted !== best.quote_id
                  ? "The lowest rate on paper is not the cheapest once everything is counted."
                  : ""}
              </p>

              <div className="mt-5 overflow-x-auto" tabIndex={0} role="region" aria-label="Ranked quotes">
                <table className="w-full min-w-[640px] text-left text-[15px]">
                  <thead>
                    <tr className="border-b border-line text-sm text-ink-3">
                      <th scope="col" className="py-2 pr-3 font-medium">
                        Rank
                      </th>
                      <th scope="col" className="py-2 pr-3 font-medium">
                        Supplier
                      </th>
                      <th scope="col" className="py-2 pr-3 text-right font-medium">
                        You buy
                      </th>
                      <th scope="col" className="py-2 pr-3 text-right font-medium">
                        You pay
                      </th>
                      <th scope="col" className="py-2 pr-3 text-right font-medium">
                        Real cost
                      </th>
                      <th scope="col" className="py-2 pr-3 text-right font-medium">
                        Per {singular(u)}
                      </th>
                      <th scope="col" className="py-2 text-right font-medium">
                        Above best
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {res.results.map((q) => (
                      <tr key={q.quote_id} className={q.rank === 1 ? "bg-brand-2/50" : ""}>
                        <td className="num py-2.5 pr-3">
                          {q.rank === 1 ? <Trophy className="inline size-4 text-brand" aria-label="Best" /> : q.rank}
                        </td>
                        <td className="py-2.5 pr-3 font-semibold text-ink">{q.supplier_name}</td>
                        <td className="num py-2.5 pr-3 text-right">{formatQty(q.purchase_qty_milli)}</td>
                        <td className="num py-2.5 pr-3 text-right">{formatINR(q.cash_outlay_paise)}</td>
                        <td className="num py-2.5 pr-3 text-right">{formatINR(q.effective_cost_paise)}</td>
                        <td className="num py-2.5 pr-3 text-right font-semibold text-ink">{formatINR(q.effective_per_unit_paise)}</td>
                        <td className="num py-2.5 text-right">{q.rank === 1 ? "" : `+ ${formatINR(q.difference_from_best_paise)}`}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-2 text-sm text-ink-3">
                Real cost is what the order costs you after GST you can claim back. Per {singular(u)} is the real cost
                divided by the {formatQty(res.qty_needed_milli)} {u} you need.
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

              <div className="mt-6 border-t border-line pt-5">
                <p className="max-w-[70ch] text-[15px] text-ink-2">
                  Don&rsquo;t want to type? With a free account you upload the quotations as PDFs, Excel sheets or photos and
                  AsliRate reads them for you. You can save the comparison, share it and export it to Excel.
                </p>
                <Button asChild className="mt-3">
                  <Link href="/signup?ref=quick-compare">Create a free account</Link>
                </Button>
              </div>
            </>
          )
        )}
      </section>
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
