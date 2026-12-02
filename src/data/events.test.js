import { describe, expect, it } from "vitest";

import { resultSummary } from "./events";

describe("resultSummary", () => {
  it("describes a finish with its detail and timing", () => {
    expect(
      resultSummary({
        method: "KO/TKO",
        method_category: "KO/TKO",
        details: "Punch to Head At Distance",
        finish_round: 2,
        finish_time: "4:58",
      })
    ).toBe("KO/TKO (Punch to Head At Distance) · R2 4:58");
  });

  it("names the decision and flips judges' scores to winner-first", () => {
    // ufcstats writes each score loser-first.
    expect(
      resultSummary({
        method: "Decision - Unanimous",
        method_category: "DEC",
        details: "Judge A 27 - 30. Judge B 27 - 30. Judge C 28 - 29.",
      })
    ).toBe("Unanimous Decision (30-27, 30-27, 29-28)");
  });

  it("falls back to a plain label when a decision has no scores", () => {
    expect(resultSummary({ method: "Decision - Split", method_category: "DEC", details: "" })).toBe(
      "Split Decision"
    );
  });

  it("uses only the first line of multi-line details", () => {
    expect(
      resultSummary({
        method: "Submission",
        method_category: "SUB",
        details: "Rear Naked Choke\nsecond line",
        finish_round: 1,
        finish_time: "3:12",
      })
    ).toBe("Submission (Rear Naked Choke) · R1 3:12");
  });

  it("returns an empty string for a fight without a result", () => {
    expect(resultSummary({ method: null })).toBe("");
  });
});
