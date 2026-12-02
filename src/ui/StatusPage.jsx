import { useEffect, useState } from "react";
import { CircleCheck, CircleHelp, CircleX, ExternalLink, TriangleAlert } from "lucide-react";

import Loader from "./Loader";
import { getPipelineStatus } from "../data/pipelineStatus";
import {
  HISTORY_DAYS,
  dailyHistory,
  latestPipelineRun,
  latestSuccessfulSync,
  overallHealth,
  timeAgo,
} from "../utils/pipelineHealth";

const PIPELINE_REPO = "https://github.com/peter-chung/ufc-data-pipeline";
const SYNC_REPO = "https://github.com/peter-chung/mma-scrape";
const RECENT_RUNS = 10;

// Status colors always come with an icon and a label, never color alone.
const healthStyles = {
  healthy: {
    Icon: CircleCheck,
    label: "All systems normal",
    box: "border-green-200 bg-green-50 dark:border-green-500/30 dark:bg-green-500/10",
    icon: "text-green-600 dark:text-green-400",
  },
  warning: {
    Icon: TriangleAlert,
    label: "Needs attention",
    box: "border-amber-200 bg-amber-50 dark:border-amber-500/30 dark:bg-amber-500/10",
    icon: "text-amber-600 dark:text-amber-400",
  },
  failing: {
    Icon: CircleX,
    label: "Failing",
    box: "border-red-200 bg-red-50 dark:border-red-500/30 dark:bg-red-500/10",
    icon: "text-red-600 dark:text-red-400",
  },
  unknown: {
    Icon: CircleHelp,
    label: "No data yet",
    box: "border-neutral-200 bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-700/40",
    icon: "text-neutral-500 dark:text-neutral-400",
  },
};

const runStyles = {
  success: { Icon: CircleCheck, label: "Success", cell: "bg-green-600 dark:bg-green-500", text: "text-green-700 dark:text-green-400" },
  partial: { Icon: TriangleAlert, label: "Minor issues", cell: "bg-amber-500 dark:bg-amber-400", text: "text-amber-700 dark:text-amber-400" },
  failed: { Icon: CircleX, label: "Failed", cell: "bg-red-600 dark:bg-red-500", text: "text-red-700 dark:text-red-400" },
};

const triggerLabels = { pipeline: "Nightly pipeline", cron: "Backup sync", manual: "Manual" };

const countLabels = {
  events: "Events",
  fights: "Fights",
  fighters: "Fighters",
  fight_round_stats: "Round stat rows",
  fight_predictions: "Model predictions",
};

const dateTime = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});
const shortDay = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });

function formatDuration(ms) {
  if (ms == null) {
    return "–";
  }
  const seconds = Math.round(ms / 1000);
  return seconds < 60 ? `${seconds}s` : `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
}

function Tile({ value, label, detail }) {
  return (
    <div className="rounded-md bg-neutral-100 px-3 py-2 dark:bg-neutral-700">
      <p className="text-xl font-semibold">{value}</p>
      <p className="text-xs text-neutral-600 dark:text-neutral-200">{label}</p>
      {detail ? <p className="text-xs text-neutral-500 dark:text-neutral-400">{detail}</p> : null}
    </div>
  );
}

function HealthBanner({ health }) {
  const style = healthStyles[health.level];

  return (
    <div className={`flex items-start gap-3 rounded-lg border px-4 py-3 text-left ${style.box}`}>
      <style.Icon aria-hidden="true" className={`mt-0.5 h-5 w-5 shrink-0 ${style.icon}`} />
      <div>
        <p className="font-semibold">{style.label}</p>
        {health.reasons.length ? (
          <ul className="text-sm text-neutral-700 dark:text-neutral-200">
            {health.reasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-neutral-700 dark:text-neutral-200">
            Data is fresh and every quality check passed.
          </p>
        )}
      </div>
    </div>
  );
}

function History({ days }) {
  return (
    <div>
      <ol className="grid grid-cols-[repeat(14,minmax(0,1fr))] gap-1">
        {days.map(({ day, date, status }) => {
          const label = `${shortDay.format(date)}: ${status ? runStyles[status].label : "no run"}`;
          return (
            <li
              aria-label={label}
              className={`h-8 rounded-sm ${status ? runStyles[status].cell : "bg-neutral-200 dark:bg-neutral-700"}`}
              key={day}
              title={label}
            />
          );
        })}
      </ol>
      <div className="flex justify-between pt-1 text-xs text-neutral-500 dark:text-neutral-400">
        <span>{shortDay.format(days[0].date)}</span>
        <span>Today</span>
      </div>
      <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 pt-2 text-xs text-neutral-600 dark:text-neutral-300">
        {Object.values(runStyles).map((style) => (
          <span className="inline-flex items-center gap-1.5" key={style.label}>
            <span aria-hidden className={`h-2.5 w-2.5 rounded-sm ${style.cell}`} />
            {style.label}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden className="h-2.5 w-2.5 rounded-sm bg-neutral-200 dark:bg-neutral-700" />
          No run
        </span>
      </div>
    </div>
  );
}

function RunsTable({ runs }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-xs text-neutral-500 dark:text-neutral-400">
            <th className="py-2 text-left font-normal">When</th>
            <th className="py-2 text-left font-normal">Run</th>
            <th className="py-2 text-left font-normal">Result</th>
            <th className="hidden py-2 text-right font-normal sm:table-cell">Fights synced</th>
            <th className="py-2 text-right font-normal">Took</th>
          </tr>
        </thead>
        <tbody>
          {runs.map((run) => {
            const style = runStyles[run.status];
            return (
              <tr className="border-t border-neutral-200 dark:border-neutral-700" key={run.id}>
                <td className="whitespace-nowrap py-2 text-left">{dateTime.format(new Date(run.startedAt))}</td>
                <td className="py-2 text-left">
                  {run.githubRunId ? (
                    <a
                      className="inline-flex items-center gap-1 hover:underline"
                      href={`${PIPELINE_REPO}/actions/runs/${run.githubRunId}`}
                      rel="noreferrer"
                      target="_blank"
                    >
                      {triggerLabels[run.trigger]}
                      <ExternalLink aria-hidden="true" className="h-3 w-3" />
                    </a>
                  ) : (
                    triggerLabels[run.trigger]
                  )}
                </td>
                <td className={`py-2 text-left ${style.text}`}>
                  <span className="inline-flex items-center gap-1">
                    <style.Icon aria-hidden="true" className="h-4 w-4" />
                    {style.label}
                  </span>
                </td>
                <td className="hidden py-2 text-right tabular-nums sm:table-cell">
                  {run.fightsSynced?.toLocaleString() ?? "–"}
                </td>
                <td className="py-2 text-right tabular-nums">{formatDuration(run.durationMs)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function HowItWorks() {
  const link = (href, text) => (
    <a
      className="inline-flex items-center gap-0.5 underline hover:text-red-600 dark:hover:text-red-400"
      href={href}
      rel="noreferrer"
      target="_blank"
    >
      {text}
      <ExternalLink aria-hidden="true" className="h-3 w-3" />
    </a>
  );

  return (
    <ol className="list-decimal space-y-2 pl-5 text-left text-sm leading-6 text-neutral-700 dark:text-neutral-200">
      <li>
        A GitHub Actions workflow scrapes UFC Stats every night and loads it into BigQuery (
        {link(PIPELINE_REPO, "ufc-data-pipeline")}).
      </li>
      <li>
        dbt rebuilds the warehouse models and runs its data quality checks: unique keys, valid
        values, relationships between tables, and how fresh the scraped data is.
      </li>
      <li>The fight-outcome model retrains and scores upcoming fights.</li>
      <li>
        A sync copies the results into the Postgres database this site reads, in one transaction,
        and records the run shown here ({link(SYNC_REPO, "mma-scrape")}). A second sync runs early
        each morning as a backup.
      </li>
    </ol>
  );
}

function StatusPage() {
  const [status, setStatus] = useState(null);

  useEffect(() => {
    document.title = "Pipeline status | FyteCenter";
    let cancelled = false;
    getPipelineStatus().then((result) => !cancelled && setStatus(result));

    return () => {
      cancelled = true;
    };
  }, []);

  if (!status) {
    return <Loader inline />;
  }

  const { runs, counts } = status;
  const now = new Date();
  const health = overallHealth(runs, now);
  const lastSync = latestSuccessfulSync(runs);
  const dbt = latestPipelineRun(runs)?.dbt;
  const checks = dbt ? (dbt.tests_passed ?? 0) + (dbt.tests_warned ?? 0) + (dbt.tests_failed ?? 0) : null;

  return (
    <div className="pt-24 md:ml-60">
      <div className="px-4 pb-8 text-center">
        <div className="mx-auto max-w-3xl px-6 py-4">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-red-600 dark:text-red-400">
            Pipeline status
          </p>
          <h2 className="pt-2 text-3xl font-semibold sm:text-4xl">Is the data fresh?</h2>
          <p className="pt-3 text-neutral-600 dark:text-neutral-300">
            Every night a pipeline scrapes UFC Stats, builds and tests the data, and syncs it here.
            This page shows how those runs are going.
          </p>
        </div>

        <section className="mx-auto max-w-2xl space-y-4 pt-2">
          <HealthBanner health={health} />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Tile
              detail={lastSync ? dateTime.format(new Date(lastSync.finishedAt)) : null}
              label="Last synced"
              value={lastSync ? timeAgo(lastSync.finishedAt, now) : "–"}
            />
            <Tile
              detail={dbt?.latest_scrape_at ? dateTime.format(new Date(dbt.latest_scrape_at)) : null}
              label="Last scraped"
              value={dbt?.latest_scrape_at ? timeAgo(dbt.latest_scrape_at, now) : "–"}
            />
            <Tile
              detail={dbt?.tests_failed ? `${dbt.tests_failed} failed` : "dbt tests"}
              label="Data checks passed"
              value={checks != null ? `${dbt.tests_passed ?? 0}/${checks}` : "–"}
            />
            <Tile detail="rebuilt nightly" label="dbt models" value={dbt?.models ?? "–"} />
          </div>
        </section>

        <section className="mx-auto max-w-2xl pt-8">
          <h3 className="pb-1 text-lg font-medium">Last {HISTORY_DAYS} days</h3>
          <p className="pb-3 text-sm text-neutral-500 dark:text-neutral-400">
            The best result of each day&apos;s runs
          </p>
          <History days={dailyHistory(runs, now)} />
        </section>

        {runs.length ? (
          <section className="mx-auto max-w-2xl pt-8">
            <h3 className="pb-2 text-lg font-medium">Recent runs</h3>
            <RunsTable runs={runs.slice(0, RECENT_RUNS)} />
          </section>
        ) : null}

        <section className="mx-auto max-w-2xl pt-8">
          <h3 className="pb-2 text-lg font-medium">What&apos;s in the database</h3>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {Object.entries(countLabels).map(([table, label]) => (
              <Tile key={table} label={label} value={counts[table]?.toLocaleString() ?? "–"} />
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-2xl pt-8">
          <h3 className="pb-2 text-lg font-medium">How it works</h3>
          <HowItWorks />
        </section>
      </div>
    </div>
  );
}

export default StatusPage;
