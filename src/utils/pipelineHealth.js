// How the nightly data pipeline is doing, from its recorded runs (newest
// first; see getPipelineStatus).

// A successful sync is expected every night; allow some slack.
export const STALE_AFTER_HOURS = 30;
export const HISTORY_DAYS = 14;

const HOUR = 60 * 60 * 1000;

export function hoursSince(time, now = new Date()) {
  return (now.getTime() - new Date(time).getTime()) / HOUR;
}

// "just now", "12 minutes ago", "5 hours ago", "3 days ago"
export function timeAgo(time, now = new Date()) {
  const minutes = Math.floor((now.getTime() - new Date(time).getTime()) / 60000);

  if (minutes < 1) {
    return "just now";
  }
  if (minutes < 60) {
    return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  }
  const hours = Math.floor(minutes / 60);
  if (hours < 48) {
    return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  }
  return `${Math.floor(hours / 24)} days ago`;
}

// The newest run from the nightly pipeline that carried dbt results.
export function latestPipelineRun(runs) {
  return runs.find((run) => run.trigger === "pipeline" && run.dbt) ?? null;
}

// The newest run that got the fights into the database.
export function latestSuccessfulSync(runs) {
  return runs.find((run) => run.status !== "failed") ?? null;
}

/**
 * Overall health: "healthy", "warning", "failing" or "unknown" (no runs yet),
 * with the reasons behind anything but healthy.
 */
export function overallHealth(runs, now = new Date()) {
  if (!runs.length) {
    return { level: "unknown", reasons: ["No pipeline runs recorded yet."] };
  }

  const failing = [];
  const warning = [];
  const latest = runs[0];
  const lastSync = latestSuccessfulSync(runs);
  const dbt = latestPipelineRun(runs)?.dbt;

  if (latest.status === "failed") {
    failing.push("The latest sync failed.");
  }
  if (dbt?.tests_failed > 0) {
    failing.push(`${dbt.tests_failed} data quality check${dbt.tests_failed === 1 ? "" : "s"} failed.`);
  }
  if (dbt?.freshness === "error" || dbt?.freshness === "runtime error") {
    failing.push("The scraper hasn't loaded new data in over 3 days.");
  }

  if (!lastSync) {
    warning.push("No successful sync in the last two weeks.");
  } else if (hoursSince(lastSync.finishedAt, now) > STALE_AFTER_HOURS) {
    warning.push(`No successful sync in ${Math.floor(hoursSince(lastSync.finishedAt, now))} hours.`);
  }
  if (dbt?.freshness === "warn") {
    warning.push("The scraper hasn't loaded new data in over 36 hours.");
  }
  if (dbt?.tests_warned > 0) {
    warning.push(`${dbt.tests_warned} data quality check${dbt.tests_warned === 1 ? "" : "s"} raised a warning.`);
  }
  if (latest.status === "partial") {
    warning.push("The latest sync had minor issues (predictions or broadcast times).");
  }

  if (failing.length) {
    return { level: "failing", reasons: [...failing, ...warning] };
  }
  if (warning.length) {
    return { level: "warning", reasons: warning };
  }
  return { level: "healthy", reasons: [] };
}

const STATUS_RANK = { success: 3, partial: 2, failed: 1 };

const localDay = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

/**
 * One entry per day for the last `days` days, oldest first, with the best
 * outcome of that day's runs: "success", "partial", "failed" or null (no run).
 * Days are in the viewer's time zone.
 */
export function dailyHistory(runs, now = new Date(), days = HISTORY_DAYS) {
  const best = new Map();

  for (const run of runs) {
    const day = localDay(new Date(run.startedAt));
    if ((STATUS_RANK[run.status] ?? 0) > (STATUS_RANK[best.get(day)] ?? 0)) {
      best.set(day, run.status);
    }
  }

  return Array.from({ length: days }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1 - index));
    const day = localDay(date);
    return { day, date, status: best.get(day) ?? null };
  });
}
