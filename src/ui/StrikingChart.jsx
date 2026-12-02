import { Bar, CartesianGrid, Cell, ComposedChart, ReferenceLine, Scatter, XAxis, YAxis } from "recharts";

import { ChartContainer, ChartTooltip } from "@/components/ui/chart";
import { formatEventDate } from "../utils/formatDate";

const chartConfig = {
  ahead: { label: "Outlanded opponent", color: "hsl(var(--chart-2))" },
  behind: { label: "Outlanded by opponent", color: "hsl(var(--chart-1))" },
};

const resultLabels = { W: "Win", L: "Loss", D: "Draw", NC: "No contest" };

// Win and loss dots: green like the W badges; losses gray so they don't
// blend into the red bars. Draws and no contests are hollow.
const resultDotColors = { W: "#16a34a", L: "#a3a3a3" };

// Round tick spacing so the axis reads 0 / 20 / 40 rather than 0 / 17 / 34.
const tickSteps = [5, 10, 20, 25, 30, 40, 50, 60, 75, 100, 125, 150, 200, 250, 300];

// A symmetric axis (ahead and behind on the same scale) with two round ticks
// each way.
function axisTicks(largest) {
  const step = tickSteps.find((candidate) => candidate * 2 >= largest) ?? Math.ceil(largest / 2);
  return [-2 * step, -step, 0, step, 2 * step];
}

const signed = (value) => (value > 0 ? `+${value}` : String(value));

function formatDuration(seconds) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

function FightTooltip({ active, payload }) {
  // The bar and the dot share one data row per fight, so either works.
  const fight = active ? payload?.[0]?.payload : null;

  if (!fight) {
    return null;
  }

  const outcome = [resultLabels[fight.result], fight.resultSummary].filter(Boolean).join(" · ");

  return (
    <div className="rounded-lg border border-border bg-background px-3 py-2 text-left text-xs shadow-md">
      <p className="font-semibold">vs {fight.opponent.name}</p>
      <p className="text-muted-foreground">
        {[fight.eventDate ? formatEventDate(fight.eventDate) : "", outcome]
          .filter(Boolean)
          .join(" · ")}
      </p>
      <p className="pt-1">
        Difference <span className="font-semibold">{signed(fight.difference)}</span>
      </p>
      <p className="text-muted-foreground">
        Landed {fight.strikes.landed} · Absorbed {fight.strikes.absorbed}
        {fight.seconds != null ? ` · ${formatDuration(fight.seconds)}` : ""}
      </p>
    </div>
  );
}

// The fight's result, drawn just across the zero line from its bar's base
// (below an up bar, above a down bar) so the two read as one mark.
// Long careers get smaller dots so neighbors don't run together on a phone.
function ResultDot({ cx, cy, payload, size }) {
  if (cx == null || cy == null) {
    return null;
  }

  const color = resultDotColors[payload.result];
  const radius = size > 30 ? 2.25 : 3.5;
  const offset = (payload.difference >= 0 ? 1 : -1) * (radius + 3.5);

  return (
    <circle
      cx={cx}
      cy={cy + offset}
      fill={color ?? "none"}
      r={radius}
      stroke={color ? "none" : resultDotColors.L}
      strokeWidth={1.5}
    />
  );
}

function LegendSwatch({ shape = "rounded-sm", colorClass, children }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden className={`h-2.5 w-2.5 ${shape} ${colorClass}`} />
      {children}
    </span>
  );
}

// Significant strikes landed minus absorbed in each UFC fight with stats,
// oldest to newest, with the result marked on each. Raw counts rather than
// per-minute rates: a 30-second knockout would otherwise spike the chart.
// The tooltip keeps the landed and absorbed totals behind each bar.
function StrikingChart({ fights }) {
  const data = fights.map((fight, index) => {
    const year = fight.eventDate?.slice(0, 4) ?? "";
    const previousYear = fights[index - 1]?.eventDate?.slice(0, 4);

    return {
      ...fight,
      index,
      difference: fight.strikes.landed - fight.strikes.absorbed,
      // The result dots are placed from the zero line.
      zero: 0,
      // Label each year once, at its first fight: '19, '21, ...
      yearLabel: year && year !== previousYear ? `'${year.slice(2)}` : "",
    };
  });
  const yearTicks = data.filter((row) => row.yearLabel).map((row) => row.index);
  const yTicks = axisTicks(Math.max(1, ...data.map((row) => Math.abs(row.difference))));

  return (
    <div>
      <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 pb-2 text-xs text-neutral-600 dark:text-neutral-300">
        <LegendSwatch colorClass="bg-blue-600 dark:bg-blue-500">Outlanded opponent</LegendSwatch>
        <LegendSwatch colorClass="bg-red-600 dark:bg-red-500">Outlanded by opponent</LegendSwatch>
        <LegendSwatch colorClass="bg-green-600" shape="rounded-full">
          Win
        </LegendSwatch>
        <LegendSwatch colorClass="bg-neutral-400" shape="rounded-full">
          Loss
        </LegendSwatch>
      </div>
      <ChartContainer className="aspect-auto h-60 w-full" config={chartConfig}>
        <ComposedChart accessibilityLayer data={data} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} />
          <XAxis
            axisLine={false}
            dataKey="index"
            // Year ticks only; Recharts drops any that would overlap the last one shown.
            interval="preserveStart"
            minTickGap={4}
            tickFormatter={(index) => data[index]?.yearLabel ?? ""}
            ticks={yearTicks}
            tickLine={false}
            tickMargin={6}
          />
          <YAxis
            axisLine={false}
            domain={[yTicks[0], yTicks[4]]}
            tickFormatter={signed}
            tickLine={false}
            ticks={yTicks}
            width={36}
          />
          <ReferenceLine stroke="hsl(var(--chart-3))" y={0} />
          <ChartTooltip content={<FightTooltip />} cursor={{ fill: "hsl(var(--muted))" }} />
          <Bar dataKey="difference" maxBarSize={28} radius={[3, 3, 0, 0]}>
            {data.map((row) => (
              <Cell
                fill={row.difference >= 0 ? "var(--color-ahead)" : "var(--color-behind)"}
                key={row.fightId}
              />
            ))}
          </Bar>
          <Scatter dataKey="zero" isAnimationActive={false} shape={<ResultDot size={data.length} />} />
        </ComposedChart>
      </ChartContainer>
    </div>
  );
}

export default StrikingChart;
