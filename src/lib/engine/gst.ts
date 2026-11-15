import { divRound, toSafeNumber, type Paise } from "./money";

/**
 * Plain GST arithmetic for the free GST calculator.
 * Rates are held in basis points (18% = 1800, 0.25% = 25) so every step stays in integers.
 */

export type GstMode = "add" | "remove";

export type GstBreakdown = {
  /** Price before GST. */
  base_paise: Paise;
  /** GST amount. */
  gst_paise: Paise;
  /** Price including GST. */
  total_paise: Paise;
  /** Within a state the GST is split into two halves. An odd paisa goes to SGST. */
  cgst_paise: Paise;
  sgst_paise: Paise;
};

/** "18" → 1800, "0.25" → 25. Accepts up to 2 decimal places, from 0% to 100%. */
export function percentToBasisPoints(input: string): number {
  const match = /^(\d{1,3})(?:\.(\d{1,2}))?$/.exec(input.trim().replace(/%$/, "").trim());
  if (!match) throw new Error(`"${input}" is not a valid GST rate`);
  const bp = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  if (bp > 10000) throw new Error("A GST rate can't be more than 100%");
  return bp;
}

/**
 * add:    the amount is the price before GST; GST is added on top.
 * remove: the amount already includes GST; the GST inside it is taken out.
 */
export function calcGst(amountPaise: Paise, rateBasisPoints: number, mode: GstMode): GstBreakdown {
  if (!Number.isInteger(amountPaise) || amountPaise < 0) throw new Error("Amount must be a non-negative number of paise");
  if (!Number.isInteger(rateBasisPoints) || rateBasisPoints < 0 || rateBasisPoints > 10000) {
    throw new Error("GST rate must be between 0% and 100%");
  }
  const amount = BigInt(amountPaise);
  const bp = BigInt(rateBasisPoints);
  let base: bigint;
  let gst: bigint;
  if (mode === "add") {
    base = amount;
    gst = divRound(amount * bp, 10000n);
  } else {
    base = divRound(amount * 10000n, 10000n + bp);
    gst = amount - base;
  }
  const cgst = gst / 2n;
  return {
    base_paise: toSafeNumber(base),
    gst_paise: toSafeNumber(gst),
    total_paise: toSafeNumber(base + gst),
    cgst_paise: toSafeNumber(cgst),
    sgst_paise: toSafeNumber(gst - cgst),
  };
}
