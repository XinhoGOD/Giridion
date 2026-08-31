import { describe, expect, it } from "vitest";
import { americanToImplied, delta, decimalToImplied, percentChange, toHistogram } from "@/lib/analytics";

describe("analytics", () => {
  it("converts american and decimal odds to implied probability", () => { expect(americanToImplied(150)).toBeCloseTo(.4); expect(americanToImplied(-150)).toBeCloseTo(.6); expect(decimalToImplied(2)).toBe(.5); });
  it("calculates deltas without inventing a previous value", () => { expect(delta(10, 12)).toEqual({delta:2, absoluteDelta:2}); expect(delta(null, 12).delta).toBeNull(); expect(percentChange(10, 12)).toBe(20); });
  it("creates deterministic histogram bins", () => { expect(toHistogram([-1.1,-.8,.1,.2], .5)).toEqual([{label:"-1.5–-1.0", midpoint:-1.25, count:1},{label:"-1.0–-0.5", midpoint:-.75, count:1},{label:"0.0–0.5", midpoint:.25, count:2}]); });
});
