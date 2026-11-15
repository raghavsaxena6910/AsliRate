import { describe, expect, it } from "vitest";
import { calcGst, percentToBasisPoints } from "./gst";

describe("percentToBasisPoints", () => {
  it("reads whole and decimal rates", () => {
    expect(percentToBasisPoints("18")).toBe(1800);
    expect(percentToBasisPoints("5")).toBe(500);
    expect(percentToBasisPoints("0.25")).toBe(25);
    expect(percentToBasisPoints("1.5")).toBe(150);
    expect(percentToBasisPoints("18%")).toBe(1800);
    expect(percentToBasisPoints("0")).toBe(0);
  });
  it("rejects nonsense", () => {
    expect(() => percentToBasisPoints("")).toThrow();
    expect(() => percentToBasisPoints("abc")).toThrow();
    expect(() => percentToBasisPoints("18.555")).toThrow();
    expect(() => percentToBasisPoints("101")).toThrow();
    expect(() => percentToBasisPoints("-5")).toThrow();
  });
});

describe("calcGst", () => {
  it("adds 18% to ₹100", () => {
    expect(calcGst(10000, 1800, "add")).toEqual({
      base_paise: 10000,
      gst_paise: 1800,
      total_paise: 11800,
      cgst_paise: 900,
      sgst_paise: 900,
    });
  });
  it("removes 18% from ₹118", () => {
    const r = calcGst(11800, 1800, "remove");
    expect(r.base_paise).toBe(10000);
    expect(r.gst_paise).toBe(1800);
    expect(r.total_paise).toBe(11800);
  });
  it("matches the guide: ₹115 including 18% is ₹97.46 before GST", () => {
    const r = calcGst(11500, 1800, "remove");
    expect(r.base_paise).toBe(9746);
    expect(r.gst_paise).toBe(1754);
  });
  it("base and GST always add back to the inclusive amount", () => {
    for (const amount of [1, 99, 12345, 999999, 18100000]) {
      for (const bp of [25, 300, 500, 1800, 4000]) {
        const r = calcGst(amount, bp, "remove");
        expect(r.base_paise + r.gst_paise).toBe(amount);
        expect(r.cgst_paise + r.sgst_paise).toBe(r.gst_paise);
      }
    }
  });
  it("rounds half up on the paisa", () => {
    // 5% of ₹0.50 is 2.5 paise → 3 paise
    expect(calcGst(50, 500, "add").gst_paise).toBe(3);
  });
  it("gives an odd paisa to SGST", () => {
    const r = calcGst(50, 500, "add");
    expect(r.cgst_paise).toBe(1);
    expect(r.sgst_paise).toBe(2);
  });
  it("handles 0% and 0.25%", () => {
    expect(calcGst(10000, 0, "add").total_paise).toBe(10000);
    expect(calcGst(10000000, 25, "add").gst_paise).toBe(25000);
  });
  it("rejects bad input", () => {
    expect(() => calcGst(-1, 1800, "add")).toThrow();
    expect(() => calcGst(100.5, 1800, "add")).toThrow();
    expect(() => calcGst(100, 10001, "add")).toThrow();
  });
});
