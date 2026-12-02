import { describe, expect, it } from "vitest";

import { ageOn, fightSeconds, formatHeight, formatRecord } from "./fighters";

describe("fightSeconds", () => {
  it("adds the full rounds before the finish to the clock in the finishing round", () => {
    // Prochazka vs Stirling: KO at R2 4:58 of a five-round fight.
    expect(
      fightSeconds({ finish_round: 2, finish_time: "4:58", round_lengths_seconds: [300, 300, 300, 300, 300] })
    ).toBe(300 + 298);
  });

  it("counts a first-round finish from zero", () => {
    expect(fightSeconds({ finish_round: 1, finish_time: "0:24", round_lengths_seconds: [300, 300, 300] })).toBe(24);
  });

  it("returns null when the timing is missing", () => {
    expect(fightSeconds({ finish_round: null, finish_time: "4:58", round_lengths_seconds: [300] })).toBeNull();
    expect(fightSeconds({ finish_round: 2, finish_time: null, round_lengths_seconds: [300, 300] })).toBeNull();
    expect(fightSeconds({ finish_round: 2, finish_time: "4:58", round_lengths_seconds: null })).toBeNull();
    expect(fightSeconds({ finish_round: 2, finish_time: "", round_lengths_seconds: [300, 300] })).toBeNull();
    expect(fightSeconds({ finish_round: 2, finish_time: "--", round_lengths_seconds: [300, 300] })).toBeNull();
  });
});

describe("ageOn", () => {
  const today = new Date(2026, 11, 2); // Dec 2, 2026 (local time)

  it("counts a birthday that has already happened this year", () => {
    expect(ageOn("1992-10-14", today)).toBe(34);
  });

  it("doesn't count a birthday later this year", () => {
    expect(ageOn("1992-12-25", today)).toBe(33);
  });

  it("counts a birthday that is today", () => {
    expect(ageOn("1992-12-02", today)).toBe(34);
  });

  it("returns null without a date of birth", () => {
    expect(ageOn(null, today)).toBeNull();
  });
});

describe("formatHeight", () => {
  it("formats inches as feet and inches", () => {
    expect(formatHeight(75)).toBe(`6' 3"`);
    expect(formatHeight(72)).toBe(`6' 0"`);
  });

  it("returns an empty string without a height", () => {
    expect(formatHeight(null)).toBe("");
  });
});

describe("formatRecord", () => {
  it("formats wins-losses-draws", () => {
    expect(formatRecord(31, 5, 1, 0)).toBe("31-5-1");
  });

  it("adds no contests when there are any", () => {
    expect(formatRecord(20, 3, 0, 2)).toBe("20-3-0 (2 NC)");
  });

  it("treats missing draws as zero", () => {
    expect(formatRecord(10, 2, null, 0)).toBe("10-2-0");
  });

  it("returns an empty string when there's no record at all", () => {
    expect(formatRecord(null, null, null, null)).toBe("");
  });
});
