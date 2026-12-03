import { supabase } from "../lib/supabase";

// The /insights page's data: one row per ufc-data-pipeline insight model
// (dbt/models/marts/insights), synced nightly by mma-scrape. Returns
// { [key]: rows } plus when they were last synced; empty if there's nothing
// yet or it can't be loaded, so the page can say so instead of failing.
export async function getInsights() {
  const { data, error } = await supabase.from("insights").select("key, rows, synced_at");

  if (error) {
    console.warn(`Loading insights failed: ${error.message}`);
    return { insights: {}, syncedAt: null };
  }

  return {
    insights: Object.fromEntries(data.map((row) => [row.key, row.rows])),
    syncedAt: data.map((row) => row.synced_at).sort().at(-1) ?? null,
  };
}
