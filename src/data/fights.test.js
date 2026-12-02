import { describe, expect, it } from "vitest";

import { groupRounds, toFightStats } from "./fights";

// A fight_stats row as Supabase returns it.
const statRow = {
  knockdowns: 1,
  sig_str_landed: 48,
  sig_str_attempted: 94,
  total_str_landed: 51,
  total_str_attempted: 98,
  td_landed: 0,
  td_attempted: 0,
  sub_attempts: 0,
  reversals: 0,
  control_time_seconds: 8,
  head_str_landed: 8,
  head_str_attempted: 36,
  body_str_landed: 9,
  body_str_attempted: 16,
  leg_str_landed: 31,
  leg_str_attempted: 42,
  distance_str_landed: 43,
  distance_str_attempted: 88,
  clinch_str_landed: 3,
  clinch_str_attempted: 4,
  ground_str_landed: 2,
  ground_str_attempted: 2,
};

describe("toFightStats", () => {
  it("maps a fight_stats row to landed/attempted pairs", () => {
    const stats = toFightStats(statRow);

    expect(stats.knockdowns).toBe(1);
    expect(stats.sigStr).toEqual({ landed: 48, attempted: 94 });
    expect(stats.leg).toEqual({ landed: 31, attempted: 42 });
    expect(stats.controlSeconds).toBe(8);
  });

  it("returns null for a fight without stats (upcoming, or too old for ufcstats)", () => {
    expect(toFightStats(null)).toBeNull();
    expect(toFightStats({ ...statRow, sig_str_attempted: null })).toBeNull();
  });

  it("treats missing counts as zero once the fight has stats", () => {
    const stats = toFightStats({ ...statRow, reversals: null, head_str_landed: null });

    expect(stats.reversals).toBe(0);
    expect(stats.head.landed).toBe(0);
  });
});

describe("groupRounds", () => {
  const row = (corner, round, landed, attempted) => ({
    corner,
    round,
    sig_str_landed: landed,
    sig_str_attempted: attempted,
  });

  it("pairs both corners per round, in round order", () => {
    const rounds = groupRounds([row(2, 2, 22, 43), row(1, 1, 11, 25), row(2, 1, 26, 51), row(1, 2, 12, 20)]);

    expect(rounds).toEqual([
      { round: 1, red: { landed: 11, attempted: 25 }, blue: { landed: 26, attempted: 51 } },
      { round: 2, red: { landed: 12, attempted: 20 }, blue: { landed: 22, attempted: 43 } },
    ]);
  });

  it("drops a round that only one corner has numbers for", () => {
    expect(groupRounds([row(1, 1, 5, 9), row(2, 1, 4, 8), row(1, 2, 3, 6)]).map((r) => r.round)).toEqual([1]);
  });

  it("returns an empty list for no rows", () => {
    expect(groupRounds([])).toEqual([]);
  });
});
