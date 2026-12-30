"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Pencil, RotateCcw } from "lucide-react";
import { compareQuotes } from "@/lib/engine/compare";
import { formatINR, formatQty, rupeesToPaise } from "@/lib/engine/money";
import type { ComparisonInput, QuoteInput } from "@/lib/engine/schema";
import { SAMPLE_UNIT, sampleComparison } from "@/lib/demo/sample-quotes";
import { describeQuotedRate, quotedUnitPrice } from "@/lib/format";
import { track } from "@/lib/analytics";
import { Segmented } from "@/components/ui/segmented";
import { cn } from "@/lib/utils";

type Mode = "quoted" | "asli";

/** What a visitor can change on each sample quote. Kept as typed text so half-typed numbers don't jump. */
type Draft = { price: string; gst: "extra" | "included"; freight: string; moq: string };

const ROW_H = 100;
const AS_OF = "2026-10-17";

const toRupees = (paise: number | null | undefined) => (paise == null ? "" : paise % 100 ? (paise / 100).toFixed(2) : String(paise / 100));

function draftsFrom(quotes: QuoteInput[]): Record<string, Draft> {
  return Object.fromEntries(
    quotes.map((q) => [
      q.id,
      {
        price: toRupees(q.unit_price_paise),
        gst: q.gst_treatment === "included" ? "included" : "extra",
        freight: q.freight_treatment === "extra" ? toRupees(q.freight_paise) : "",
        moq: q.moq == null ? "" : String(q.moq),
      } satisfies Draft,
    ]),
  );
}

/** Apply the visitor's numbers to the sample input. Returns an error message instead of throwing. */
function applyDrafts(base: ComparisonInput, drafts: Record<string, Draft>): { input: ComparisonInput } | { error: string } {
  const quotes: QuoteInput[] = [];
  for (const q of base.quotes) {
    const d = drafts[q.id];
    let price: number;
    try {
      price = rupeesToPaise(d.price);
      if (price <= 0) throw new Error("zero");
    } catch {
      return { error: `Enter a rate for ${q.supplier_name}, like 18 or 19.50.` };
    }
    let freight: number | null = null;
    if (d.freight.trim()) {
      try {
        freight = rupeesToPaise(d.freight);
      } catch {
        return { error: `Freight for ${q.supplier_name} should be a rupee amount, like 6000.` };
      }
    }
    const moqNum = d.moq.trim() ? Number(d.moq.replace(/,/g, "")) : null;
    if (moqNum != null && (!Number.isFinite(moqNum) || moqNum < 0)) {
      return { error: `Minimum order for ${q.supplier_name} should be a number of boxes.` };
    }
    quotes.push({
      ...q,
      unit_price_paise: price,
      gst_treatment: d.gst,
      freight_treatment: freight && freight > 0 ? "extra" : "included",
      freight_paise: freight && freight > 0 ? freight : null,
      moq: moqNum && moqNum > 0 ? Math.round(moqNum) : null,
    });
  }
  return { input: { ...base, quotes } };
}

/** Engine output for the three sample suppliers. Only ever called with numbers applyDrafts accepted. */
function useLedger(drafts: Record<string, Draft>) {
  return useMemo(() => {
    const applied = applyDrafts(sampleComparison(AS_OF), drafts);
    if ("error" in applied) throw new Error(applied.error);
    const result = compareQuotes(applied.input);
    const rows = result.input.quotes.map((q) => {
      const r = result.results.find((x) => x.quote_id === q.id)!;
      let reason: string;
      if (r.excess_qty_milli > 0) {
        reason = `Minimum order ${formatQty(r.purchase_qty_milli)}: you pay for ${formatQty(r.excess_qty_milli)} ${SAMPLE_UNIT} you don't need`;
      } else if (q.gst_treatment === "included" && r.gst_credit_eligible) {
        reason = `Includes ${formatINR(r.gst_paise)} GST you claim back`;
      } else if (r.freight_paise > 0) {
        reason = `${formatINR(r.freight_paise)} freight on top`;
      } else {
        reason = "No extra costs";
      }
      return {
        id: q.id,
        name: q.supplier_name,
        quotedAs: describeQuotedRate(q, SAMPLE_UNIT),
        quoted: formatINR(q.unit_price_paise),
        quotedSort: quotedUnitPrice(q),
        asli: formatINR(r.effective_per_unit_paise),
        asliRank: r.rank,
        reason,
      };
    });
    const top = result.results[0];
    return { rows, winner: top.supplier_name, winnerRate: formatINR(top.effective_per_unit_paise) };
  }, [drafts]);
}

export function RateLedger() {
  const initial = useMemo(() => draftsFrom(sampleComparison(AS_OF).quotes), []);
  const [drafts, setDrafts] = useState(initial);
  const [editing, setEditing] = useState(false);
  // The last set of numbers that could be calculated, so the ranking stays put while one is half-typed.
  const [valid, setValid] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const { rows, winner, winnerRate } = useLedger(valid);

  const [mode, setMode] = useState<Mode>("quoted");
  // The mode whose re-sort animation has finished; the stamp lands after that.
  const [settledMode, setSettledMode] = useState<Mode | null>(null);
  const settled = mode === "asli" && settledMode === "asli";
  const touched = useRef(false);
  const editorId = useId();
  const changed = JSON.stringify(drafts) !== JSON.stringify(initial);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const flip = window.setTimeout(
      () => {
        if (!touched.current) setMode("asli");
      },
      reduced ? 0 : 1600,
    );
    return () => window.clearTimeout(flip);
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => setSettledMode(mode), 650);
    return () => window.clearTimeout(t);
  }, [mode]);

  const order = useMemo(() => {
    const sorted = [...rows].sort((a, b) =>
      mode === "quoted" ? a.quotedSort - b.quotedSort : a.asliRank - b.asliRank,
    );
    return new Map(sorted.map((r, i) => [r.id, i]));
  }, [rows, mode]);

  const update = (id: string, patch: Partial<Draft>) => {
    touched.current = true;
    if (!changed) track("hero_ledger_edited");
    setMode("asli");
    const next = { ...drafts, [id]: { ...drafts[id], ...patch } };
    setDrafts(next);
    const applied = applyDrafts(sampleComparison(AS_OF), next);
    if ("error" in applied) setError(applied.error);
    else {
      setError(null);
      setValid(next);
    }
  };

  const reset = () => {
    setDrafts(initial);
    setValid(initial);
    setError(null);
  };

  return (
    <figure className="relative">
      <div className="overflow-hidden rounded-[20px] border border-line-2 bg-white shadow-[0_1px_0_var(--line),0_30px_60px_-34px_rgba(5,77,39,0.5)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-paper-2 px-4 py-3">
          <p className="text-sm font-semibold text-ink">5,000 shipping boxes, three quotes</p>
          <Segmented
            aria-label="Sort suppliers by"
            value={mode}
            onValueChange={(v) => {
              touched.current = true;
              setMode(v);
            }}
            options={[
              { value: "quoted", label: "As quoted" },
              { value: "asli", label: "Asli rate" },
            ]}
            className="w-auto"
          />
        </div>

        <div className="grid grid-cols-[1.25rem_1fr_3.6rem_4.4rem] items-end gap-x-2.5 border-b border-line px-3.5 pt-3 pb-2 text-xs font-medium text-ink-3 sm:grid-cols-[2.5rem_1fr_5.5rem_5.5rem] sm:gap-x-3 sm:px-4">
          <span className="sr-only">Rank</span>
          <span className="col-start-2 pl-1.5 sm:pl-1">Supplier</span>
          <span className={cn("text-right transition-colors", mode === "quoted" && "text-ink")}>
            Quoted<span className="hidden sm:inline"> / box</span>
          </span>
          <span className={cn("text-right transition-colors", mode === "asli" && "text-stamp")}>
            Asli rate<span className="hidden sm:inline"> / box</span>
          </span>
        </div>

        <ol className="relative" style={{ height: ROW_H * rows.length }}>
          {/* The bill-book margin rule. */}
          <span aria-hidden className="absolute inset-y-0 left-[2.15rem] w-px bg-margin-rule sm:left-[3.4rem]" />
          {rows.map((row) => {
            const pos = order.get(row.id)!;
            const isWinner = mode === "asli" && row.asliRank === 1;
            return (
              <li
                key={row.id}
                className="absolute inset-x-0 grid grid-cols-[1.25rem_1fr_3.6rem_4.4rem] items-center gap-x-2.5 border-b border-line px-3.5 transition-transform duration-[600ms] ease-[cubic-bezier(.2,.8,.2,1)] last:border-b-0 sm:grid-cols-[2.5rem_1fr_5.5rem_5.5rem] sm:gap-x-3 sm:px-4"
                style={{ height: ROW_H, transform: `translateY(${pos * ROW_H}px)` }}
              >
                <span className="num text-[18px] font-semibold text-ink-3 sm:text-[22px]">{pos + 1}</span>
                <span className="min-w-0 pl-1.5 sm:pl-1">
                  <span className="block text-[14px] leading-tight font-semibold text-ink sm:truncate sm:text-[15px]">{row.name}</span>
                  <span className="mt-0.5 line-clamp-2 text-[12px] leading-snug text-ink-2 sm:text-[13px]">
                    {mode === "quoted" ? row.quotedAs : row.reason}
                  </span>
                </span>
                <span
                  className={cn(
                    "num text-right text-[15px] transition-colors",
                    mode === "quoted" ? "font-semibold text-ink" : "text-ink-3 line-through decoration-ink-3/50",
                  )}
                >
                  {row.quoted}
                </span>
                <span
                  className={cn(
                    "num text-right text-[17px] font-bold transition-colors",
                    mode === "asli" ? (isWinner ? "text-stamp" : "text-ink") : "text-ink-3",
                  )}
                >
                  {row.asli}
                </span>
                {isWinner && (
                  <span
                    aria-hidden
                    className={cn(
                      "pointer-events-none absolute top-1.5 right-3 hidden -rotate-[6deg] rounded-md border-2 border-stamp px-2 py-0.5 text-[11px] leading-tight font-bold text-stamp transition-all duration-200 sm:block",
                      settled ? "scale-100 opacity-90" : "scale-150 opacity-0",
                    )}
                  >
                    Lowest real cost
                  </span>
                )}
              </li>
            );
          })}
        </ol>

        <p className="sr-only" aria-live="polite">
          {changed ? `${winner} is cheapest at ${winnerRate} a box.` : ""}
        </p>

        <div className="border-t border-line bg-paper-2/60">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
            <button
              type="button"
              aria-expanded={editing}
              aria-controls={editorId}
              onClick={() => setEditing((e) => !e)}
              className="inline-flex min-h-10 items-center gap-2 rounded-md px-2 text-sm font-semibold text-brand-deep hover:bg-white"
            >
              <Pencil className="size-4" aria-hidden />
              {editing ? "Done changing" : "Change the numbers"}
            </button>
            {changed && (
              <button
                type="button"
                onClick={reset}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-md px-2 text-sm font-medium text-ink-2 hover:bg-white hover:text-ink"
              >
                <RotateCcw className="size-3.5" aria-hidden /> Reset sample
              </button>
            )}
          </div>
          <div
            id={editorId}
            className={cn(
              "grid transition-[grid-template-rows] duration-300 ease-out",
              editing ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
            )}
          >
            <div className="overflow-hidden" inert={!editing}>
              <LedgerEditor drafts={drafts} now={Object.fromEntries(rows.map((r) => [r.id, r]))} onChange={update} />
              {error && (
                <p role="alert" className="px-4 pb-3 text-[13px] font-medium text-danger">
                  {error}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
      <figcaption className="mt-3 text-[13px] leading-relaxed text-ink-3">
        Buyer is GST-registered; boxes carry 18% GST. Asli rate counts GST credit, freight and minimum order, divided by the
        5,000 boxes you need.
      </figcaption>
    </figure>
  );
}

const cell =
  "h-11 w-full min-w-0 rounded-md border border-input bg-white px-2 text-base sm:h-10 sm:text-[14px] text-ink num focus-visible:border-carbon focus-visible:outline-2 focus-visible:outline-carbon/30";

function LedgerEditor({
  drafts,
  now,
  onChange,
}: {
  drafts: Record<string, Draft>;
  now: Record<string, { name: string; asli: string; asliRank: number }>;
  onChange: (id: string, patch: Partial<Draft>) => void;
}) {
  return (
    <div className="px-4 pb-4">
      <p className="mb-3 text-[13px] text-ink-2">Type over any number. The ranking above updates as you go.</p>
      <div className="grid gap-3">
        {Object.entries(drafts).map(([id, d]) => (
          <fieldset key={id} className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_5.2rem_6.4rem_5.6rem_5.6rem] sm:items-end">
            <legend className="col-span-2 mb-1 text-[13px] font-semibold text-ink sm:sr-only">
              {now[id].name}
              <span className="num font-medium text-brand-deep sm:hidden">
                , now {now[id].asli} (rank {now[id].asliRank})
              </span>
            </legend>
            <span aria-hidden className="hidden self-center text-[13px] leading-tight font-semibold text-ink sm:block">
              {now[id].name}
            </span>
            <label className="grid gap-1 text-[12px] text-ink-3">
              Rate (₹)
              <input className={cell} inputMode="decimal" value={d.price} onChange={(e) => onChange(id, { price: e.target.value })} />
            </label>
            <label className="grid gap-1 text-[12px] text-ink-3">
              GST
              <select className={cell} value={d.gst} onChange={(e) => onChange(id, { gst: e.target.value as Draft["gst"] })}>
                <option value="extra">18% extra</option>
                <option value="included">Included</option>
              </select>
            </label>
            <label className="grid gap-1 text-[12px] text-ink-3">
              Freight (₹)
              <input
                className={cell}
                inputMode="decimal"
                placeholder="Included"
                value={d.freight}
                onChange={(e) => onChange(id, { freight: e.target.value })}
              />
            </label>
            <label className="grid gap-1 text-[12px] text-ink-3">
              Min. order
              <input
                className={cell}
                inputMode="numeric"
                placeholder="None"
                value={d.moq}
                onChange={(e) => onChange(id, { moq: e.target.value })}
              />
            </label>
          </fieldset>
        ))}
      </div>
    </div>
  );
}
