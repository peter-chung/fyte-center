import { supabase } from "../lib/supabase";

// Columns to embed from fight_predictions alongside a fight.
export const predictionColumns =
  "fight_predictions ( red_fighter_id, blue_fighter_id, red_win_prob, kind, predicted_at )";

// The model's win probability for a fight, as { red, blue, kind,
// predictedAt }; null when there's none, or when the matchup has changed
// since the model saw it (its corners no longer match the fight's).
export function toPrediction(embedded, redId, blueId) {
  // PostgREST embeds a one-to-one relation as an object; tolerate an array.
  const row = Array.isArray(embedded) ? embedded[0] : embedded;

  if (!row || !redId || row.red_fighter_id !== redId || row.blue_fighter_id !== blueId) {
    return null;
  }

  return {
    red: row.red_win_prob,
    blue: 1 - row.red_win_prob,
    // pre_fight: made before the fight; backtest: a completed fight scored by
    // a model trained only on earlier fights
    kind: row.kind,
    predictedAt: row.predicted_at,
  };
}

// Whole percentages for display that always add up to 100, and which corner
// the model favors (null at exactly 50/50).
export function predictionPercents(prediction) {
  const red = Math.round(prediction.red * 100);
  const blue = 100 - red;
  return { red, blue, pick: red > 50 ? "red" : red < 50 ? "blue" : null };
}

// After the fight: true if the model's favorite won, false if not, null when
// there's nothing to grade (no winner, or a 50/50 call).
export function pickWasRight(prediction, redResult, blueResult) {
  const { pick } = predictionPercents(prediction);
  const winner = redResult === "W" ? "red" : blueResult === "W" ? "blue" : null;
  return pick && winner ? pick === winner : null;
}

// How the model scored on its latest backtest. Optional everywhere it's
// used: null if it can't be loaded.
export async function getModelMetrics() {
  const { data, error } = await supabase
    .from("model_metrics")
    .select(
      `run_at, model_version, accuracy, log_loss, test_fights, test_start, test_end,
       baseline_red_accuracy, experienced_test_fights, experienced_accuracy, final_train_fights`
    )
    .order("run_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return {
    runAt: data.run_at,
    modelVersion: data.model_version,
    accuracy: data.accuracy,
    logLoss: data.log_loss,
    testFights: data.test_fights,
    testStart: data.test_start,
    testEnd: data.test_end,
    baselineRedAccuracy: data.baseline_red_accuracy,
    experiencedTestFights: data.experienced_test_fights,
    experiencedAccuracy: data.experienced_accuracy,
    trainFights: data.final_train_fights,
  };
}
