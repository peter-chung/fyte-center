import { describe, expect, it } from "vitest";

import { methodCounts } from "./fightMethods";

const fight = (result, methodCategory, completed = true) => ({ result, methodCategory, completed });

describe("methodCounts", () => {
  it("counts wins and losses by how the fight ended", () => {
    const counts = methodCounts([
      fight("W", "KO/TKO"),
      fight("W", "KO/TKO"),
      fight("W", "SUB"),
      fight("L", "DEC"),
    ]);

    expect(counts.W).toEqual({ "KO/TKO": 2, SUB: 1 });
    expect(counts.L).toEqual({ DEC: 1 });
  });

  it("puts DQs and unknown methods under Other", () => {
    const counts = methodCounts([fight("W", "DQ"), fight("L", null)]);

    expect(counts.W).toEqual({ Other: 1 });
    expect(counts.L).toEqual({ Other: 1 });
  });

  it("ignores draws, no contests and booked fights", () => {
    const counts = methodCounts([fight("D", "DEC"), fight("NC", "NC"), fight(null, null, false)]);

    expect(counts).toEqual({ W: {}, L: {} });
  });
});
