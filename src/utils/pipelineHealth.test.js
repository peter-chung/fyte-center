import { describe, expect, it } from "vitest";

import { dailyHistory, overallHealth, timeAgo } from "./pipelineHealth";

const now = new Date(2026, 11, 3, 9, 0); // Dec 3, 2026, 9:00 local

const hoursAgo = (hours) => new Date(now.getTime() - hours * 60 * 60 * 1000).toISOString();

const run = (overrides = {}) => ({
  startedAt: hoursAgo(4),
  finishedAt: hoursAgo(4),
  status: "success",
  trigger: "pipeline",
  dbt: { models: 13, tests_passed: 52, tests_warned: 0, tests_failed: 0, freshness: "pass" },
  ...overrides,
});

describe("timeAgo", () => {
  it("reads naturally at each scale", () => {
    expect(timeAgo(hoursAgo(0), now)).toBe("just now");
    expect(timeAgo(hoursAgo(1 / 60), now)).toBe("1 minute ago");
    expect(timeAgo(hoursAgo(0.5), now)).toBe("30 minutes ago");
    expect(timeAgo(hoursAgo(5), now)).toBe("5 hours ago");
    expect(timeAgo(hoursAgo(72), now)).toBe("3 days ago");
  });
});

describe("overallHealth", () => {
  it("is healthy after a clean nightly run", () => {
    expect(overallHealth([run()], now)).toEqual({ level: "healthy", reasons: [] });
  });

  it("is unknown before any runs are recorded", () => {
    expect(overallHealth([], now).level).toBe("unknown");
  });

  it("fails when the latest sync failed, even if an earlier one worked", () => {
    const health = overallHealth([run({ status: "failed", dbt: null, trigger: "cron" }), run()], now);

    expect(health.level).toBe("failing");
    expect(health.reasons).toContain("The latest sync failed.");
  });

  it("fails when data quality checks failed", () => {
    const health = overallHealth([run({ dbt: { tests_failed: 1, freshness: "pass" } })], now);

    expect(health.level).toBe("failing");
    expect(health.reasons).toContain("1 data quality check failed.");
  });

  it("warns when the last successful sync is over 30 hours old", () => {
    const health = overallHealth([run({ startedAt: hoursAgo(40), finishedAt: hoursAgo(40) })], now);

    expect(health.level).toBe("warning");
    expect(health.reasons).toEqual(["No successful sync in 40 hours."]);
  });

  it("warns on stale scraper data, warned checks and a partial sync", () => {
    const health = overallHealth(
      [run({ status: "partial", dbt: { tests_warned: 2, tests_failed: 0, freshness: "warn" } })],
      now
    );

    expect(health.level).toBe("warning");
    expect(health.reasons).toHaveLength(3);
  });

  it("uses the latest pipeline run's dbt results, skipping backup runs without them", () => {
    const health = overallHealth(
      [run({ trigger: "cron", dbt: null }), run({ dbt: { tests_failed: 3, freshness: "pass" } })],
      now
    );

    expect(health.reasons).toContain("3 data quality checks failed.");
  });
});

describe("dailyHistory", () => {
  it("covers the last 14 days, oldest first, ending today", () => {
    const days = dailyHistory([], now);

    expect(days).toHaveLength(14);
    expect(days[13].day).toBe("2026-12-03");
    expect(days[0].day).toBe("2026-11-20");
    expect(days.every((day) => day.status === null)).toBe(true);
  });

  it("keeps the best outcome when a day has several runs", () => {
    const days = dailyHistory(
      [
        run({ startedAt: new Date(2026, 11, 3, 5, 0).toISOString(), status: "failed" }),
        run({ startedAt: new Date(2026, 11, 3, 7, 0).toISOString(), status: "success" }),
        run({ startedAt: new Date(2026, 11, 2, 5, 0).toISOString(), status: "partial" }),
      ],
      now
    );

    expect(days[13].status).toBe("success");
    expect(days[12].status).toBe("partial");
    expect(days[11].status).toBeNull();
  });
});
