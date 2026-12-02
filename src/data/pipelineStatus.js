import { supabase } from "../lib/supabase";
import { HISTORY_DAYS } from "../utils/pipelineHealth";

// pipeline_runs only grants these columns publicly (its `error` column stays
// private), so they're named rather than selected with `*`.
const runColumns = "id, started_at, finished_at, status, trigger, github_run_id, dbt, summary";

// Tables whose sizes the status page shows.
export const countedTables = ["events", "fights", "fighters", "fight_round_stats", "fight_predictions"];

function toRun(row) {
  return {
    id: row.id,
    startedAt: row.started_at,
    finishedAt: row.finished_at,
    status: row.status,
    trigger: row.trigger,
    githubRunId: row.github_run_id,
    dbt: row.dbt,
    fightsSynced: row.summary?.bigquery?.fights ?? null,
    durationMs: row.summary?.durationMs ?? null,
  };
}

async function countRows(tableName) {
  const { count, error } = await supabase.from(tableName).select("*", { count: "exact", head: true });
  return error ? null : count;
}

// The last two weeks of sync runs (newest first) and current table sizes.
// Never throws: a table that can't be read shows as empty or "–".
export async function getPipelineStatus() {
  const since = new Date(Date.now() - HISTORY_DAYS * 24 * 60 * 60 * 1000).toISOString();

  const [runsResult, ...counts] = await Promise.all([
    supabase
      .from("pipeline_runs")
      .select(runColumns)
      .gte("started_at", since)
      .order("started_at", { ascending: false })
      .limit(200),
    ...countedTables.map(countRows),
  ]);

  // Without run history the page still shows the table sizes, as "no data yet".
  if (runsResult.error) {
    console.warn(`Loading pipeline runs failed: ${runsResult.error.message}`);
  }

  return {
    runs: (runsResult.data ?? []).map(toRun),
    counts: Object.fromEntries(countedTables.map((name, index) => [name, counts[index]])),
  };
}
