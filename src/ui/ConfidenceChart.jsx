import { Bar, CartesianGrid, ComposedChart, LabelList, Line, ReferenceLine, XAxis, YAxis } from "recharts";

import { ChartContainer, ChartTooltip } from "@/components/ui/chart";

const chartConfig = {
  favoriteWon: { label: "Actually won", color: "hsl(var(--chart-1))" },
  predicted: { label: "Model's odds", color: "hsl(var(--foreground))" },
  coinFlip: { label: "Coin flip", color: "hsl(var(--chart-3))" },
};

const asPercent = (value) => `${Math.round(value * 100)}%`;

// A short horizontal mark across the bar at the model's average prediction.
function PredictionMark({ cx, cy }) {
  if (cx == null || cy == null) {
    return null;
  }

  return (
    <line
      stroke="var(--color-predicted)"
      strokeLinecap="round"
      strokeWidth={2.5}
      x1={cx - 14}
      x2={cx + 14}
      y1={cy}
      y2={cy}
    />
  );
}

function BucketTooltip({ active, payload }) {
  // All series share one data row per bucket, so any entry's payload works.
  const bucket = active ? payload?.[0]?.payload : null;

  if (!bucket) {
    return null;
  }

  return (
    <div className="rounded-lg border border-border bg-background px-3 py-2 text-xs shadow-md">
      <p className="font-semibold">Favorite at {bucket.label}</p>
      <p className="text-muted-foreground">{bucket.fights.toLocaleString()} fights</p>
      <p className="pt-1">
        Model&apos;s odds <span className="font-semibold">{asPercent(bucket.predicted)}</span>
      </p>
      <p>
        Actually won <span className="font-semibold">{asPercent(bucket.favoriteWon)}</span>
      </p>
    </div>
  );
}

// How often the model's pick won at each confidence level. The mark on each
// bar is what the model predicted for those fights, so a bar reaching its
// mark means the percentages on the site can be taken at face value.
function ConfidenceChart({ buckets }) {
  const data = buckets.map((bucket) => ({
    ...bucket,
    labelAt: Math.max(bucket.favoriteWon, bucket.predicted),
  }));

  return (
    <div>
      <ChartContainer className="aspect-auto h-64 w-full sm:h-72" config={chartConfig}>
        <ComposedChart data={data} margin={{ top: 20, right: 8, bottom: 20, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="label"
            label={{
              value: "How sure the model was",
              position: "insideBottom",
              offset: -12,
              fontSize: 12,
            }}
            tickLine={false}
          />
          <YAxis
            domain={[0, 1]}
            tickFormatter={asPercent}
            ticks={[0, 0.25, 0.5, 0.75, 1]}
            width={44}
          />
          <ReferenceLine stroke="var(--color-coinFlip)" strokeDasharray="6 4" y={0.5} />
          <ChartTooltip content={<BucketTooltip />} cursor={{ fill: "hsl(var(--muted))" }} />
          <Bar
            dataKey="favoriteWon"
            fill="var(--color-favoriteWon)"
            isAnimationActive={false}
            maxBarSize={56}
            radius={[4, 4, 0, 0]}
          />
          <Line
            activeDot={false}
            dataKey="predicted"
            dot={<PredictionMark />}
            isAnimationActive={false}
            stroke="none"
          />
          {/* Invisible line along max(bar, mark) that carries the bar's
              percentage, so the label never sits on top of the mark. */}
          <Line
            activeDot={false}
            dataKey="labelAt"
            dot={false}
            isAnimationActive={false}
            stroke="none"
          >
            <LabelList
              className="fill-foreground"
              dataKey="favoriteWon"
              fontSize={12}
              fontWeight={600}
              formatter={asPercent}
              offset={8}
              position="top"
            />
          </Line>
        </ComposedChart>
      </ChartContainer>
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 pt-1 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden className="h-2.5 w-2.5 rounded-sm bg-chart-1" />
          How often the pick actually won
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden className="w-4 border-t-[2.5px] border-foreground" />
          Model&apos;s odds
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden className="w-4 border-t-2 border-dashed border-chart-3" />
          Coin flip
        </span>
      </div>
    </div>
  );
}

export default ConfidenceChart;
