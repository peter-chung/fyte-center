import { supabase } from "../lib/supabase";
import { getModelMetrics, pickWasRight, predictionPercents, toPrediction } from "./predictions";

// PostgREST returns at most 1,000 rows per request.
const PAGE_SIZE = 1000;
const RECENT_PICKS = 12;

// Favorite's probability buckets for the calibration table.
const BUCKETS = [
  [0.5, 0.55],
  [0.55, 0.6],
  [0.6, 0.65],
  [0.65, 0.7],
  [0.7, 1.01],
];

const select = `
  fight_id, red_fighter_id, blue_fighter_id, red_win_prob, kind, predicted_at,
  fights (
    events ( event_id, name, event_date, completed ),
    fight_stats ( corner, fighter_id, result, fighters ( first_name, last_name ) )
  )
`;

async function getAllPredictions() {
  const rows = [];

  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("fight_predictions")
      .select(select)
      .order("fight_id")
      .range(from, from + PAGE_SIZE - 1);

    if (error) {
      throw new Error(`Loading predictions failed: ${error.message}`);
    }

    rows.push(...data);

    if (data.length < PAGE_SIZE) {
      return rows;
    }
  }
}

function fighterName(stat) {
  const fighter = stat?.fighters;
  return [fighter?.first_name, fighter?.last_name].filter(Boolean).join(" ") || "TBD";
}

function toEntry(row) {
  const fight = row.fights;
  const cornerOf = (corner) => fight?.fight_stats?.find((stat) => stat.corner === corner);
  const red = cornerOf(1);
  const blue = cornerOf(2);
  const prediction = toPrediction(row, red?.fighter_id, blue?.fighter_id);

  if (!prediction) {
    return null;
  }

  const percents = predictionPercents(prediction);
  const favorite = percents.pick === "blue" ? blue : red;
  const underdog = percents.pick === "blue" ? red : blue;
  const completed = Boolean(fight.events?.completed);

  return {
    fightId: row.fight_id,
    kind: prediction.kind,
    eventId: fight.events?.event_id ?? null,
    eventName: fight.events?.name || "Unnamed Event",
    eventDate: fight.events?.event_date ?? null,
    completed,
    favoriteName: fighterName(favorite),
    underdogName: fighterName(underdog),
    favoriteProb: Math.max(prediction.red, prediction.blue),
    favoritePercent: Math.max(percents.red, percents.blue),
    called: completed ? pickWasRight(prediction, red?.result, blue?.result) : null,
  };
}

function record(entries) {
  const wins = entries.filter((entry) => entry.called).length;
  return { wins, losses: entries.length - wins, fights: entries.length };
}

function calibration(graded) {
  return BUCKETS.map(([low, high]) => {
    const inBucket = graded.filter((entry) => entry.favoriteProb >= low && entry.favoriteProb < high);
    const won = inBucket.filter((entry) => entry.called).length;

    return {
      label: high > 1 ? `${Math.round(low * 100)}%+` : `${Math.round(low * 100)}–${Math.round(high * 100)}%`,
      fights: inBucket.length,
      predicted: inBucket.length
        ? inBucket.reduce((sum, entry) => sum + entry.favoriteProb, 0) / inBucket.length
        : null,
      favoriteWon: inBucket.length ? won / inBucket.length : null,
    };
  }).filter((bucket) => bucket.fights > 0);
}

const byDateDesc = (a, b) => (b.eventDate ?? "").localeCompare(a.eventDate ?? "");

// The model's track record: the latest backtest's numbers, its live record
// (picks made before fights that have since happened), how its probabilities
// held up, and its most recent graded picks.
export async function getModelRecord() {
  const [rows, metrics] = await Promise.all([getAllPredictions(), getModelMetrics()]);
  const entries = rows.map(toEntry).filter(Boolean);
  const graded = entries.filter((entry) => entry.called != null);
  const live = graded.filter((entry) => entry.kind === "pre_fight");
  const nextUp = entries
    .filter((entry) => !entry.completed && entry.eventDate)
    .sort((a, b) => a.eventDate.localeCompare(b.eventDate))[0];

  return {
    metrics,
    live: record(live),
    backtest: record(graded.filter((entry) => entry.kind === "backtest")),
    calibration: calibration(graded),
    recentPicks: [...graded].sort(byDateDesc).slice(0, RECENT_PICKS),
    nextEvent: nextUp ? { eventId: nextUp.eventId, name: nextUp.eventName, date: nextUp.eventDate } : null,
  };
}
