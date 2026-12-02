import { describe, expect, it } from "vitest";

import { axisTicks } from "./chartTicks";

describe("axisTicks", () => {
  it("uses round steps that cover the largest value, symmetric around zero", () => {
    expect(axisTicks(31)).toEqual([-40, -20, 0, 20, 40]);
    expect(axisTicks(120)).toEqual([-120, -60, 0, 60, 120]);
    expect(axisTicks(190)).toEqual([-200, -100, 0, 100, 200]);
  });

  it("uses the smallest step for tiny values", () => {
    expect(axisTicks(1)).toEqual([-10, -5, 0, 5, 10]);
  });

  it("falls back to an exact step beyond the largest round one", () => {
    expect(axisTicks(1000)).toEqual([-1000, -500, 0, 500, 1000]);
  });
});
