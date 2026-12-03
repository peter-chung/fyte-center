import { describe, expect, it } from "vitest";

import {
  byFinishRate,
  decisionTrend,
  edgeExtremes,
  edgeRows,
  overallVolumeWinPct,
  volumeRows,
} from "./insightSummaries";

const year = (y, decision, fights = 100, partial = false) => ({
  year: y,
  fights,
  ko_tko_pct: 30,
  submission_pct: 70 - decision,
  decision_pct: decision,
  is_partial_year: partial,
});

describe("decisionTrend", () => {
  const rows = [
    year(2001, 20, 50),
    year(2008, 40, 150), // early era: (20*50 + 40*150) / 200 = 35
    ...[2021, 2022, 2023, 2024, 2025].map((y) => year(y, 50)),
    year(2020, 10), // complete but not in the last five
    year(2026, 43, 500, true),
  ];

  it("weights each era's decision share by fights", () => {
    const trend = decisionTrend(rows);

    expect(trend.earlyPct).toBeCloseTo(35);
    expect(trend.recentPct).toBeCloseTo(50);
    expect([trend.recentFrom, trend.recentTo]).toEqual([2021, 2025]);
  });

  it("reports the year in progress separately", () => {
    expect(decisionTrend(rows).current).toMatchObject({ year: 2026, decisionPct: 43, koPct: 30 });
  });

  it("finds the latest earlier year with as high a KO rate", () => {
    const koRows = [
      { ...year(2008, 30), ko_tko_pct: 42.8 },
      { ...year(2001, 30), ko_tko_pct: 44.7 },
      ...[2021, 2022, 2023, 2024, 2025].map((y) => ({ ...year(y, 50), ko_tko_pct: 32 })),
      { ...year(2026, 43, 500, true), ko_tko_pct: 39.7 },
    ];

    expect(decisionTrend(koRows).current.koHighestSince).toBe(2008);
    expect(
      decisionTrend(koRows.map((row) => (row.is_partial_year ? { ...row, ko_tko_pct: 50 } : row))).current
        .koHighestSince
    ).toBeNull();
  });

  it("is null without enough years", () => {
    expect(decisionTrend([year(2001, 20), year(2025, 50)])).toBeNull();
    expect(decisionTrend()).toBeNull();
  });
});

describe("byFinishRate", () => {
  it("sorts divisions from most to fewest finishes", () => {
    expect(
      byFinishRate([
        { weight_class: "Flyweight", finish_pct: 51 },
        { weight_class: "Light Heavyweight", finish_pct: 67.6 },
      ]).map((row) => row.weight_class)
    ).toEqual(["Light Heavyweight", "Flyweight"]);
  });
});

describe("physical edges", () => {
  const rows = [
    { edge: "age", bucket_order: 2, bucket: "3–6 yrs", fights: 2608, edge_win_pct: 57.2 },
    { edge: "reach", bucket_order: 3, bucket: "5+ in", fights: 1295, edge_win_pct: 55.8 },
    { edge: "age", bucket_order: 4, bucket: "9+ yrs", fights: 769, edge_win_pct: 68.1 },
    { edge: "reach", bucket_order: 1, bucket: "1–2 in", fights: 3454, edge_win_pct: 50.1 },
  ];

  it("splits by edge, smallest gap first", () => {
    expect(edgeRows(rows, "reach").map((row) => row.bucket)).toEqual(["1–2 in", "5+ in"]);
  });

  it("picks the biggest gap of each edge for the headline", () => {
    const { reach, age } = edgeExtremes(rows);

    expect([reach.edge_win_pct, age.edge_win_pct]).toEqual([55.8, 68.1]);
  });

  it("is null when an edge is missing", () => {
    expect(edgeExtremes(rows.filter((row) => row.edge === "age"))).toBeNull();
  });
});

describe("striking volume", () => {
  const rows = [
    { chart: "rounds", sort_order: 3, fights: 1706, volume_win_pct: 88.6 },
    { chart: "method", sort_order: 2, fights: 300, volume_win_pct: 80 },
    { chart: "method", sort_order: 1, fights: 100, volume_win_pct: 90 },
    { chart: "rounds", sort_order: 2, fights: 1580, volume_win_pct: 68.3 },
  ];

  it("orders each chart's rows", () => {
    expect(volumeRows(rows, "method").map((row) => row.sort_order)).toEqual([1, 2]);
    expect(volumeRows(rows, "rounds").map((row) => row.volume_win_pct)).toEqual([68.3, 88.6]);
  });

  it("weights the overall rate by fights across finish methods", () => {
    expect(overallVolumeWinPct(rows)).toBeCloseTo((90 * 100 + 80 * 300) / 400);
  });

  it("is null with no rows", () => {
    expect(overallVolumeWinPct([])).toBeNull();
  });
});
