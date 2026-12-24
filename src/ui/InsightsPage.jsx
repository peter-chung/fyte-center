import { useEffect, useState } from "react";
import { Code, ExternalLink } from "lucide-react";

import FinishTrendChart from "./FinishTrendChart";
import Loader from "./Loader";
import { getInsights } from "../data/insights";
import {
  byFinishRate,
  byYear,
  decisionTrend,
  edgeExtremes,
  edgeRows,
  overallVolumeWinPct,
  volumeRows,
} from "../utils/insightSummaries";

const TABLEAU = "https://public.tableau.com/app/profile/peter.chung3936/viz/UFCExplorer/UFCExplorer";
const SQL_BASE = "https://github.com/peter-chung/ufc-data-pipeline/blob/master/dbt/models/marts/insights";

const pct = (value) => `${Math.round(value)}%`;
// "5+ in" → "5+ inches", "9+ yrs" → "9+ years", for use in a sentence.
const spelledOut = (bucket) => bucket.replace(/ in$/, " inches").replace(/ yrs$/, " years");
const fightsText = (rows) => `${rows.reduce((sum, row) => sum + row.fights, 0).toLocaleString()} fights`;

function SqlLink({ model, children = "View the SQL" }) {
  return (
    <a
      className="inline-flex items-center gap-1 hover:text-red-600 hover:underline dark:hover:text-red-400"
      href={`${SQL_BASE}/${model}.sql`}
      rel="noreferrer"
      target="_blank"
    >
      <Code aria-hidden="true" className="h-3.5 w-3.5" />
      {children}
    </a>
  );
}

function Story({ number, question, headline, children, footer }) {
  return (
    <section className="mx-auto max-w-2xl border-t border-neutral-200 pt-8 text-left dark:border-neutral-700">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-600 dark:text-red-400">
        Question {number}
      </p>
      <h3 className="pt-1 text-xl font-semibold">{question}</h3>
      {headline ? <p className="pt-2 text-neutral-700 dark:text-neutral-200">{headline}</p> : null}
      <div className="space-y-6 pt-5">{children}</div>
      <p className="flex flex-wrap gap-x-3 pt-4 text-xs text-neutral-500 dark:text-neutral-400">{footer}</p>
    </section>
  );
}

function ChartTitle({ children, note }) {
  return (
    <div className="pb-2">
      <h4 className="text-sm font-semibold">{children}</h4>
      {note ? <p className="text-xs text-neutral-500 dark:text-neutral-400">{note}</p> : null}
    </div>
  );
}

// Labeled horizontal bars on a 0–100% scale, optionally with a dashed 50%
// "coin flip" line. One hue per chart; the numbers are printed beside each bar.
function PercentBars({ rows, label, value, fill, coinFlip = false, labelWidth = "w-28" }) {
  return (
    <div>
      <ul className="space-y-1.5">
        {rows.map((row) => (
          <li className="flex items-center gap-2" key={label(row)}>
            <span className={`${labelWidth} shrink-0 text-sm leading-tight`}>
              {label(row)}
              <span className="block text-xs text-neutral-500 dark:text-neutral-400">
                {row.fights.toLocaleString()} fights
              </span>
            </span>
            <div
              aria-label={`${label(row)}: ${value(row)}%`}
              className="relative h-5 flex-1 rounded-sm bg-neutral-100 dark:bg-neutral-700"
              role="img"
            >
              <div className={`h-full rounded-sm ${fill}`} style={{ width: `${value(row)}%` }} />
              {coinFlip ? (
                <div
                  aria-hidden
                  className="absolute inset-y-[-3px] left-1/2 border-l border-dashed border-neutral-500 dark:border-neutral-400"
                />
              ) : null}
            </div>
            <span className="w-12 shrink-0 text-right text-sm font-semibold tabular-nums">{value(row)}%</span>
          </li>
        ))}
      </ul>
      {coinFlip ? (
        <p className="pt-1.5 text-xs text-neutral-500 dark:text-neutral-400">Dashed line: 50%, a coin flip</p>
      ) : null}
    </div>
  );
}

const winFill = "bg-[#257de0] dark:bg-[#338ced]";
const neutralFill = "bg-neutral-500 dark:bg-neutral-400";

function FinishStory({ years, divisions }) {
  const trend = decisionTrend(years);
  const sortedDivisions = byFinishRate(divisions);
  const most = sortedDivisions[0];
  const fewest = sortedDivisions.at(-1);
  const current = trend?.current;

  return (
    <Story
      footer={
        <>
          <span>{fightsText(years)} since 2001 that ended in a KO/TKO, submission or decision</span>
          <SqlLink model="insight_finish_methods_by_year">SQL: by year</SqlLink>
          <SqlLink model="insight_finish_rate_by_division">SQL: by division</SqlLink>
        </>
      }
      headline={
        trend ? (
          <>
            <strong>
              {pct(trend.recentPct)} of fights went to the judges in {trend.recentFrom}–{trend.recentTo}
            </strong>
            , up from {pct(trend.earlyPct)} in 2001–2008.
            {current ? (
              <>
                {" "}
                {current.year} so far breaks the pattern: {pct(current.decisionPct)} decisions and a{" "}
                {pct(current.koPct)} knockout rate, the highest
                {current.koHighestSince ? ` since ${current.koHighestSince}` : " on record"}.
              </>
            ) : null}
          </>
        ) : null
      }
      number={1}
      question="Are more fights going to the judges?"
    >
      <div>
        <ChartTitle note="Share of fights ending each way, by year">How fights ended</ChartTitle>
        <FinishTrendChart rows={years} />
        <details className="pt-2">
          <summary className="cursor-pointer text-sm text-neutral-500 hover:text-red-600 dark:text-neutral-400 dark:hover:text-red-400">
            Show the numbers
          </summary>
          <table className="mt-2 w-full text-sm">
            <thead>
              <tr className="text-xs text-neutral-500 dark:text-neutral-400">
                <th className="py-1.5 text-left font-normal">Year</th>
                <th className="py-1.5 text-right font-normal">Fights</th>
                <th className="py-1.5 text-right font-normal">KO/TKO</th>
                <th className="py-1.5 text-right font-normal">Submission</th>
                <th className="py-1.5 text-right font-normal">Decision</th>
              </tr>
            </thead>
            <tbody>
              {[...years].reverse().map((row) => (
                <tr className="border-t border-neutral-200 tabular-nums dark:border-neutral-700" key={row.year}>
                  <td className="py-1.5">{row.year}{row.is_partial_year ? " (so far)" : ""}</td>
                  <td className="py-1.5 text-right">{row.fights.toLocaleString()}</td>
                  <td className="py-1.5 text-right">{row.ko_tko_pct}%</td>
                  <td className="py-1.5 text-right">{row.submission_pct}%</td>
                  <td className="py-1.5 text-right">{row.decision_pct}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </div>

      {sortedDivisions.length ? (
        <div>
          <ChartTitle note="Fights ending by KO/TKO or submission, last 5 years">Finish rate by division</ChartTitle>
          <PercentBars
            fill={neutralFill}
            label={(row) => row.weight_class}
            labelWidth="w-36"
            rows={sortedDivisions}
            value={(row) => row.finish_pct}
          />
          <p className="pt-2 text-sm text-neutral-700 dark:text-neutral-200">
            {most.weight_class} finishes the most fights ({pct(most.finish_pct)});{" "}
            {fewest.weight_class} goes the distance most often, finishing just {pct(fewest.finish_pct)}.
          </p>
        </div>
      ) : null}
    </Story>
  );
}

function EdgesStory({ rows }) {
  const extremes = edgeExtremes(rows);
  const reach = edgeRows(rows, "reach");
  const age = edgeRows(rows, "age");

  return (
    <Story
      footer={
        <>
          <span>Fights since 2001 with a winner where both fighters&apos; reach or birth date is known</span>
          <SqlLink model="insight_physical_edges" />
        </>
      }
      headline={
        extremes ? (
          <>
            <strong>Youth beats reach.</strong> With a reach edge of {spelledOut(extremes.reach.bucket)}, the longer
            fighter wins {pct(extremes.reach.edge_win_pct)} of the time. With an age gap of{" "}
            {spelledOut(extremes.age.bucket)}, the younger fighter wins {pct(extremes.age.edge_win_pct)}.
          </>
        ) : null
      }
      number={2}
      question="Does a longer reach or being younger matter more?"
    >
      <div>
        <ChartTitle note="By how much longer their reach was">How often the longer reach wins</ChartTitle>
        <PercentBars coinFlip fill={winFill} label={(row) => row.bucket} rows={reach} value={(row) => row.edge_win_pct} />
      </div>
      <div>
        <ChartTitle note="By how many years younger they were">How often the younger fighter wins</ChartTitle>
        <PercentBars coinFlip fill={winFill} label={(row) => row.bucket} rows={age} value={(row) => row.edge_win_pct} />
      </div>
    </Story>
  );
}

function VolumeStory({ rows }) {
  const overall = overallVolumeWinPct(rows);
  const byMethod = volumeRows(rows, "method");
  const byRounds = volumeRows(rows, "rounds");
  const submission = byMethod.find((row) => row.label === "Submission");
  const twoOfThree = byRounds.find((row) => row.sort_order === 2);

  return (
    <Story
      footer={
        <>
          <span>Fights since 2001 with a winner and strike stats</span>
          <SqlLink model="insight_striking_volume" />
        </>
      }
      headline={
        overall != null ? (
          <>
            <strong>The fighter who lands more significant strikes wins {pct(overall)} of fights.</strong>
            {submission ? ` Submissions are the exception: grapplers often win while out-struck.` : ""}
          </>
        ) : null
      }
      number={3}
      question="Does landing more strikes win the fight?"
    >
      <div>
        <ChartTitle note="How often the fighter who landed more won, by how the fight ended">
          Out-landing your opponent
        </ChartTitle>
        <PercentBars coinFlip fill={winFill} label={(row) => row.label} rows={byMethod} value={(row) => row.volume_win_pct} />
      </div>
      {byRounds.length ? (
        <div>
          <ChartTitle note="Three-round decisions with no tied rounds">Winning the rounds on strikes</ChartTitle>
          <PercentBars
            coinFlip
            fill={winFill}
            label={(row) => `${row.sort_order} of 3 rounds`}
            rows={byRounds}
            value={(row) => row.volume_win_pct}
          />
          {twoOfThree ? (
            <p className="pt-2 text-sm text-neutral-700 dark:text-neutral-200">
              Judges weigh more than strike counts: out-landing your opponent in two of three rounds wins only{" "}
              {pct(twoOfThree.volume_win_pct)} of decisions.
            </p>
          ) : null}
        </div>
      ) : null}
    </Story>
  );
}

function InsightsPage() {
  const [data, setData] = useState(null);

  useEffect(() => {
    document.title = "Insights | FyteCenter";
    let cancelled = false;
    getInsights().then((result) => !cancelled && setData(result));

    return () => {
      cancelled = true;
    };
  }, []);

  if (!data) {
    return <Loader inline />;
  }

  const { insights, syncedAt } = data;
  const years = byYear(insights.finish_methods_by_year);
  const hasData = years.length > 0;

  return (
    <div className="pt-24 md:ml-60">
      <div className="space-y-10 px-4 pb-10 text-center">
        <div className="mx-auto max-w-3xl px-6 pt-4">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-red-600 dark:text-red-400">Insights</p>
          <h2 className="pt-2 text-3xl font-semibold sm:text-4xl">What the numbers say</h2>
          <p className="pt-3 text-neutral-600 dark:text-neutral-300">
            Three questions answered with every UFC fight since 2001, recomputed each night by the same pipeline that
            feeds this site.
          </p>
          <p className="pt-2 text-sm text-neutral-500 dark:text-neutral-400">
            Want to filter by year, city or weight class?{" "}
            <a
              className="inline-flex items-center gap-1 font-semibold underline hover:text-red-600 dark:hover:text-red-400"
              href={TABLEAU}
              rel="noreferrer"
              target="_blank"
            >
              Open the Tableau dashboard
              <ExternalLink aria-hidden="true" className="h-3 w-3" />
            </a>
          </p>
        </div>

        {hasData ? (
          <>
            <FinishStory divisions={insights.finish_rate_by_division ?? []} years={years} />
            {insights.physical_edges?.length ? <EdgesStory rows={insights.physical_edges} /> : null}
            {insights.striking_volume?.length ? <VolumeStory rows={insights.striking_volume} /> : null}
            {syncedAt ? (
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Data from UFC Stats. Last updated {new Date(syncedAt).toLocaleDateString()}.
              </p>
            ) : null}
          </>
        ) : (
          <p className="text-neutral-600 dark:text-neutral-300">The insights are being computed. Check back after tonight&apos;s update.</p>
        )}
      </div>
    </div>
  );
}

export default InsightsPage;
