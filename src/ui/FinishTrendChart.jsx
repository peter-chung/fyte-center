import { CartesianGrid, LabelList, Line, LineChart, XAxis, YAxis } from "recharts";

import { ChartContainer, ChartTooltip } from "@/components/ui/chart";

// Categorical slots 1–3 of the dataviz reference palette, validated together
// for color-blind separation in both modes. The lines are also labeled
// directly, and the numbers are in a table below the chart.
const methodSeries = [
  {
    key: "decision_pct",
    label: "Decision",
    theme: { light: "#257de0", dark: "#338ced" },
    swatch: "bg-[#257de0] dark:bg-[#338ced]",
  },
  {
    key: "ko_tko_pct",
    label: "KO/TKO",
    theme: { light: "#f47230", dark: "#e76624" },
    swatch: "bg-[#f47230] dark:bg-[#e76624]",
  },
  {
    key: "submission_pct",
    label: "Submission",
    theme: { light: "#00b894", dark: "#00a888" },
    swatch: "bg-[#00b894] dark:bg-[#00a888]",
  },
];

const chartConfig = Object.fromEntries(
  methodSeries.map((series) => [series.key, { label: series.label, theme: series.theme }])
);

const yearLabel = (row) => `${row.year}${row.is_partial_year ? " (so far)" : ""}`;

function YearTooltip({ active, payload }) {
  const row = active ? payload?.[0]?.payload : null;

  if (!row) {
    return null;
  }

  return (
    <div className="rounded-lg border border-border bg-background px-3 py-2 text-left text-xs shadow-md">
      <p className="font-semibold">{yearLabel(row)}</p>
      <p className="text-muted-foreground">{row.fights.toLocaleString()} fights</p>
      {methodSeries.map((series) => (
        <p className="flex items-center gap-1.5 pt-0.5" key={series.key}>
          <span aria-hidden className={`h-2 w-2 rounded-full ${series.swatch}`} />
          {series.label} <span className="font-semibold">{row[series.key]}%</span>
        </p>
      ))}
    </div>
  );
}

// Labels whose lines end within this many points of each other are nudged
// apart so they don't overlap.
const LABEL_GAP_POINTS = 6;
const LABEL_NUDGE_PX = 6;

// Vertical nudge (px) for each series' end label: when two lines finish close
// together, the upper label moves up and the lower one down.
function labelNudges(lastRow) {
  const nudges = Object.fromEntries(methodSeries.map((series) => [series.key, 0]));
  const sorted = [...methodSeries].sort((a, b) => lastRow[b.key] - lastRow[a.key]);

  sorted.slice(1).forEach((series, index) => {
    const above = sorted[index];
    if (lastRow[above.key] - lastRow[series.key] < LABEL_GAP_POINTS) {
      nudges[above.key] -= LABEL_NUDGE_PX;
      nudges[series.key] += LABEL_NUDGE_PX;
    }
  });
  return nudges;
}

// The series name at the end of its line, in the text color.
function endLabel(series, lastIndex, nudge) {
  function EndLabel({ x, y, index }) {
    return index === lastIndex ? (
      <text className="fill-foreground" dy={4 + nudge} fontSize={11} x={x + 8} y={y}>
        {series.label}
      </text>
    ) : null;
  }
  return EndLabel;
}

// How UFC fights ended each year: one line per method, as a share of fights.
function FinishTrendChart({ rows }) {
  const lastIndex = rows.length - 1;
  const nudges = rows.length ? labelNudges(rows[lastIndex]) : {};
  const firstYear = rows[0]?.year;
  const ticks = rows.filter((row) => (row.year - firstYear) % 5 === 0).map((row) => row.year);

  return (
    <div>
      <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 pb-2 text-xs text-neutral-600 dark:text-neutral-300">
        {methodSeries.map((series) => (
          <span className="inline-flex items-center gap-1.5" key={series.key}>
            <span aria-hidden className={`h-0.5 w-4 ${series.swatch}`} />
            {series.label}
          </span>
        ))}
      </div>
      <ChartContainer className="aspect-auto h-64 w-full" config={chartConfig}>
        <LineChart accessibilityLayer data={rows} margin={{ top: 8, right: 76, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} />
          <XAxis axisLine={false} dataKey="year" tickLine={false} tickMargin={6} ticks={ticks} />
          <YAxis
            axisLine={false}
            domain={[0, 60]}
            tickFormatter={(value) => `${value}%`}
            tickLine={false}
            ticks={[0, 20, 40, 60]}
            width={40}
          />
          <ChartTooltip content={<YearTooltip />} />
          {methodSeries.map((series) => (
            <Line
              activeDot={{ r: 4 }}
              dataKey={series.key}
              dot={false}
              isAnimationActive={false}
              key={series.key}
              stroke={`var(--color-${series.key})`}
              strokeWidth={2}
              type="monotone"
            >
              <LabelList content={endLabel(series, lastIndex, nudges[series.key] ?? 0)} />
            </Line>
          ))}
        </LineChart>
      </ChartContainer>
    </div>
  );
}

export default FinishTrendChart;
