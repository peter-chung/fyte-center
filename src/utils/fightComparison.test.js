import { describe, expect, it } from "vitest";

import { toFightStats } from "../data/fights";
import { edge, fightStatRows, headToHeadRows } from "./fightComparison";

describe("edge", () => {
  it("picks the higher value by default", () => {
    expect(edge(10, 5)).toBe("red");
    expect(edge(5, 10)).toBe("blue");
  });

  it("picks the lower value when lower is better (strikes absorbed)", () => {
    expect(edge(3.1, 4.2, "lower")).toBe("red");
  });

  it("has no edge on a tie or a missing value", () => {
    expect(edge(5, 5)).toBeNull();
    expect(edge(null, 5)).toBeNull();
    expect(edge(5, undefined)).toBeNull();
  });
});

// Builds a corner's stats the way the fight page gets them.
function corner(overrides = {}) {
  return toFightStats({
    knockdowns: 0,
    sig_str_landed: 20,
    sig_str_attempted: 50,
    total_str_landed: 30,
    total_str_attempted: 60,
    td_landed: 0,
    td_attempted: 0,
    sub_attempts: 0,
    reversals: 0,
    control_time_seconds: 0,
    head_str_landed: 10,
    head_str_attempted: 30,
    body_str_landed: 5,
    body_str_attempted: 10,
    leg_str_landed: 5,
    leg_str_attempted: 10,
    distance_str_landed: 18,
    distance_str_attempted: 45,
    clinch_str_landed: 2,
    clinch_str_attempted: 5,
    ground_str_landed: 0,
    ground_str_attempted: 0,
    ...overrides,
  });
}

const round = (number, redLanded, redAttempted, blueLanded, blueAttempted) => ({
  round: number,
  red: { landed: redLanded, attempted: redAttempted },
  blue: { landed: blueLanded, attempted: blueAttempted },
});

const headings = (rows) => rows.filter((row) => row.heading).map((row) => row.heading);

describe("fightStatRows", () => {
  it("marks the corner that did more", () => {
    const rows = fightStatRows(corner({ knockdowns: 1 }), corner());
    const knockdowns = rows.find((row) => row.label === "Knockdowns");

    expect(knockdowns.red.text).toBe("1");
    expect(knockdowns.edge).toBe("red");
  });

  it("formats strikes as landed of attempted, and accuracy as a percentage", () => {
    const rows = fightStatRows(corner(), corner());

    expect(rows.find((row) => row.label === "Sig. strikes").red.text).toBe("20 of 50");
    expect(rows.find((row) => row.label === "Sig. strike accuracy").red.text).toBe("40%");
  });

  it("draws target and position rows as bars on one shared scale", () => {
    const rows = fightStatRows(corner(), corner({ head_str_attempted: 80 }));
    const bars = rows.filter((row) => row.bars);

    expect(bars.map((row) => row.label)).toEqual(["Head", "Body", "Leg", "Distance", "Clinch", "Ground"]);
    expect(new Set(bars.map((row) => row.scale))).toEqual(new Set([80]));
  });

  it("leaves out the round section without rounds, or for a one-round fight", () => {
    expect(headings(fightStatRows(corner(), corner()))).not.toContain("Significant strikes by round");
    expect(headings(fightStatRows(corner(), corner(), [round(1, 5, 9, 4, 8)]))).not.toContain(
      "Significant strikes by round"
    );
  });

  it("adds a round section, before the target section, with its own scale", () => {
    const rows = fightStatRows(corner(), corner(), [round(1, 11, 25, 26, 51), round(2, 12, 20, 22, 43)]);

    expect(headings(rows)).toEqual([
      "Significant strikes by round",
      "Significant strikes by target",
      "Significant strikes by position",
    ]);
    const roundRows = rows.filter((row) => row.label?.startsWith("Round "));
    expect(roundRows.map((row) => row.label)).toEqual(["Round 1", "Round 2"]);
    expect(roundRows.every((row) => row.scale === 51)).toBe(true);
    expect(roundRows[0].edge).toBe("blue");
  });
});

describe("headToHeadRows", () => {
  const fighter = (overrides = {}) => ({
    record: "20-3-0",
    ufcRecord: "10-2-0",
    age: 30,
    height: `6' 0"`,
    heightInches: 72,
    reach: `74"`,
    reachInches: 74,
    stance: "Orthodox",
    careerStats: { sigStrLandedPerMin: 4.5, sigStrAbsorbedPerMin: 3.0, tdAccPct: 40 },
    notApplicable: {},
    ...overrides,
  });

  it("gives the reach edge to the longer reach", () => {
    const rows = headToHeadRows(fighter({ reachInches: 78 }), fighter());

    expect(rows.find((row) => row.label === "Reach").edge).toBe("red");
  });

  it("gives the absorbed-strikes edge to the lower number", () => {
    const rows = headToHeadRows(fighter(), fighter({ careerStats: { sigStrAbsorbedPerMin: 2.0 } }));

    expect(rows.find((row) => row.label === "Sig. strikes absorbed / min").edge).toBe("blue");
  });

  it("doesn't compare a stat that's N/A for either fighter", () => {
    const rows = headToHeadRows(
      fighter({ notApplicable: { tdAccPct: "No takedowns attempted" } }),
      fighter()
    );
    const takedownAccuracy = rows.find((row) => row.label === "Takedown accuracy");

    expect(takedownAccuracy.red).toEqual({ text: "N/A", reason: "No takedowns attempted" });
    expect(takedownAccuracy.edge).toBeNull();
  });

  it("shows a dash for an unannounced opponent", () => {
    const rows = headToHeadRows(fighter(), null);

    expect(rows.find((row) => row.label === "Record").blue.text).toBe("–");
    expect(rows.every((row) => row.edge === null)).toBe(true);
  });
});
