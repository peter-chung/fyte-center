// Round tick spacing so the axis reads 0 / 20 / 40 rather than 0 / 17 / 34.
const tickSteps = [5, 10, 20, 25, 30, 40, 50, 60, 75, 100, 125, 150, 200, 250, 300];

// A symmetric axis (ahead and behind on the same scale) with two round ticks
// each way.
export function axisTicks(largest) {
  const step = tickSteps.find((candidate) => candidate * 2 >= largest) ?? Math.ceil(largest / 2);
  return [-2 * step, -step, 0, step, 2 * step];
}
