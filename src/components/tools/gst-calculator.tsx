"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { track } from "@/lib/analytics";
import { calcGst, percentToBasisPoints, type GstMode } from "@/lib/engine/gst";
import { formatINR, rupeesToPaise } from "@/lib/engine/money";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Segmented } from "@/components/ui/segmented";
import { Button } from "@/components/ui/button";

type RateChoice = "5" | "18" | "40" | "other";
type Supply = "intra" | "inter";

/** Add GST to a price or take it out of one. All maths is done by the engine. */
export function GstCalculator() {
  const [amount, setAmount] = useState("1000");
  const [mode, setMode] = useState<GstMode>("add");
  const [rate, setRate] = useState<RateChoice>("18");
  const [otherRate, setOtherRate] = useState("");
  const [supply, setSupply] = useState<Supply>("intra");

  const out = useMemo(() => {
    let paise: number;
    try {
      paise = rupeesToPaise(amount);
    } catch {
      return { error: "Enter the amount as a number, like 1000 or 1,18,000.50." };
    }
    if (paise < 0) return { error: "Enter an amount of zero or more." };
    let bp: number;
    try {
      bp = percentToBasisPoints(rate === "other" ? otherRate : rate);
    } catch {
      return { error: "Enter the GST rate as a percentage, like 3 or 0.25." };
    }
    try {
      return { result: calcGst(paise, bp, mode), ratePercent: bp / 100 };
    } catch {
      return { error: "That amount is too large to calculate." };
    }
  }, [amount, mode, rate, otherRate]);

  // Count one "used" event the first time someone changes any number.
  const first = useRef(true);
  const tracked = useRef(false);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (!tracked.current) {
      tracked.current = true;
      track("gst_calculator_used");
    }
  }, [out]);

  const r = "result" in out ? out.result : null;
  const pct = "ratePercent" in out ? out.ratePercent : null;

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_minmax(0,0.9fr)] lg:items-start">
      <form className="grid gap-5 rounded-2xl border border-line-2 bg-white p-6" onSubmit={(e) => e.preventDefault()} aria-label="GST details">
        <div className="min-w-0">
          <span className="mb-1.5 block text-sm font-medium text-ink-2">What do you want to do?</span>
          <Segmented
            aria-label="What do you want to do?"
            value={mode}
            onValueChange={(v) => setMode(v)}
            options={[
              { value: "add", label: "Add GST to a price" },
              { value: "remove", label: "Remove GST from a price" },
            ]}
          />
        </div>
        <div className="min-w-0">
          <Label htmlFor="gst-amount" className="mb-1.5 block">
            {mode === "add" ? "Price before GST (₹)" : "Price including GST (₹)"}
          </Label>
          <Input id="gst-amount" inputMode="decimal" className="num" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </div>
        <div className="min-w-0">
          <span className="mb-1.5 block text-sm font-medium text-ink-2">GST rate</span>
          <Segmented
            aria-label="GST rate"
            value={rate}
            onValueChange={(v) => setRate(v)}
            options={[
              { value: "5", label: "5%" },
              { value: "18", label: "18%" },
              { value: "40", label: "40%" },
              { value: "other", label: "Other" },
            ]}
          />
          {rate === "other" && (
            <div className="mt-3">
              <Label htmlFor="gst-other" className="mb-1.5 block">
                Rate (%)
              </Label>
              <Input
                id="gst-other"
                inputMode="decimal"
                className="num"
                value={otherRate}
                placeholder="For example 3 or 0.25"
                onChange={(e) => setOtherRate(e.target.value)}
              />
            </div>
          )}
        </div>
        <div className="min-w-0">
          <span className="mb-1.5 block text-sm font-medium text-ink-2">Where is the sale?</span>
          <Segmented
            aria-label="Where is the sale?"
            value={supply}
            onValueChange={(v) => setSupply(v)}
            options={[
              { value: "intra", label: "Same state" },
              { value: "inter", label: "Another state" },
            ]}
          />
          <p className="mt-1.5 text-sm text-ink-3">
            {supply === "intra"
              ? "Seller and buyer in the same state: the GST is split into CGST and SGST."
              : "Seller and buyer in different states: the whole GST is charged as IGST."}
          </p>
        </div>
      </form>

      <section aria-live="polite" aria-label="Result" className="rounded-2xl border-2 border-brand bg-white p-6 lg:sticky lg:top-24">
        {"error" in out ? (
          <p className="text-danger">{out.error}</p>
        ) : (
          r && (
            <>
              <p className="text-sm font-semibold tracking-wide text-ink-3 uppercase">
                {mode === "add" ? "Price including GST" : "Price before GST"}
              </p>
              <p className="num mt-1 text-[2.6rem] leading-none font-extrabold tracking-[-0.03em] text-brand-deep">
                {formatINR(mode === "add" ? r.total_paise : r.base_paise)}
              </p>
              <p className="mt-2 text-ink-2">
                {mode === "add"
                  ? `${formatINR(r.base_paise)} plus ${pct}% GST.`
                  : `${formatINR(r.total_paise)} with ${pct}% GST taken out.`}
              </p>
              <dl className="mt-5 divide-y divide-line border-y border-line text-[15px]">
                <Row k="Price before GST" v={formatINR(r.base_paise)} />
                {supply === "intra" ? (
                  <>
                    <Row k={`CGST at ${pct! / 2}%`} v={formatINR(r.cgst_paise)} />
                    <Row k={`SGST at ${pct! / 2}%`} v={formatINR(r.sgst_paise)} />
                  </>
                ) : (
                  <Row k={`IGST at ${pct}%`} v={formatINR(r.gst_paise)} />
                )}
                <Row k="Total GST" v={formatINR(r.gst_paise)} strong />
                <Row k="Price including GST" v={formatINR(r.total_paise)} strong />
              </dl>
              <div className="mt-6 border-t border-line pt-5">
                <p className="text-[15px] text-ink-2">
                  Comparing supplier quotes? GST is only one part of the cost. Count freight, minimum order and GST credit too.
                </p>
                <div className="mt-3 flex flex-wrap gap-3">
                  <Button asChild>
                    <Link href="/tools/landed-cost-calculator">Landed cost calculator</Link>
                  </Button>
                  <Button asChild variant="outline">
                    <Link href="/signup">Compare quotes free</Link>
                  </Button>
                </div>
              </div>
            </>
          )
        )}
      </section>
    </div>
  );
}

function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2">
      <dt className={strong ? "font-semibold text-ink" : "text-ink-2"}>{k}</dt>
      <dd className={`num text-right ${strong ? "font-semibold text-ink" : "text-ink"}`}>{v}</dd>
    </div>
  );
}
