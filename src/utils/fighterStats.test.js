import { describe, expect, it } from "vitest";

import { careerStatDisplay, formatStat, statRows } from "./fighterStats";

const row = (key) => statRows.find((statRow) => statRow.key === key);

describe("formatStat", () => {
  it("rounds percentages and shows rates to two decimals", () => {
    expect(formatStat(47.6, true)).toBe("48%");
    expect(formatStat(4.5, false)).toBe("4.50");
  });

  it("shows a dash for a missing value", () => {
    expect(formatStat(null, true)).toBe("–");
  });
});

describe("careerStatDisplay", () => {
  it("formats the fighter's stat for its row", () => {
    const fighter = { careerStats: { sigStrAccPct: 55.2 }, notApplicable: {} };

    expect(careerStatDisplay(fighter, row("sigStrAccPct"))).toEqual({ text: "55%", reason: null });
  });

  it("shows N/A with the reason instead of a misleading 0%", () => {
    const fighter = {
      careerStats: { tdDefPct: null },
      notApplicable: { tdDefPct: "No takedowns attempted against" },
    };

    expect(careerStatDisplay(fighter, row("tdDefPct"))).toEqual({
      text: "N/A",
      reason: "No takedowns attempted against",
    });
  });
});
