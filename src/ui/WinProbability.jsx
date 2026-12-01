import { Link } from "react-router-dom";
import { Check, X } from "lucide-react";

import { pickWasRight, predictionPercents } from "../data/predictions";
import { monthYear } from "../utils/formatDate";

const percentText = { red: "text-red-600 dark:text-red-400", blue: "text-blue-600 dark:text-blue-400" };

// After the fight: did the model's favorite win? Only for a win/loss, and
// only when the model actually leaned one way.
function Verdict({ fight }) {
  const called = pickWasRight(fight.prediction, fight.red.result, fight.blue.result);

  if (called == null) {
    return null;
  }

  const favorite = fight[predictionPercents(fight.prediction).pick].name;
  const Icon = called ? Check : X;

  return (
    <p className="flex items-center justify-center gap-1.5 pt-2 text-sm text-neutral-700 dark:text-neutral-200">
      <Icon
        aria-hidden
        className={`h-4 w-4 ${called ? "text-green-600 dark:text-green-400" : "text-amber-600 dark:text-amber-400"}`}
      />
      {called ? `Called it: the model favored ${favorite}` : `Upset: the model favored ${favorite}`}
    </p>
  );
}

function Caption({ fight }) {
  const { model, prediction } = fight;
  const record = model
    ? ` It picked the winner in ${(model.accuracy * 100).toFixed(1)}% of ${model.testFights.toLocaleString()} fights since ${monthYear(model.testStart)}.`
    : "";
  const backtest =
    prediction.kind === "backtest"
      ? " This one is a backtest: scored by a version of the model trained only on earlier fights."
      : "";

  return (
    <p className="pt-2 text-xs text-neutral-500 dark:text-neutral-400">
      From a statistical model of past UFC fights.{record}
      {backtest}{" "}
      <Link className="underline hover:text-red-600 dark:hover:text-red-400" to="/model">
        How it works
      </Link>
    </p>
  );
}

// The model's chance of each corner winning, as a split bar. Nothing when
// there's no prediction (older fights, or a matchup changed since).
function WinProbability({ fight }) {
  const { prediction, red, blue } = fight;

  if (!prediction || !red || !blue) {
    return null;
  }

  const percents = predictionPercents(prediction);

  return (
    <section aria-label="Win probability" className="pb-6">
      <p className="pb-2 text-xs font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
        {fight.completed ? "Model's pick" : "Win probability"}
      </p>
      <div className="grid grid-cols-[3.5rem_1fr_3.5rem] items-center gap-2 sm:gap-3">
        <span className={`text-right text-lg font-semibold ${percentText.red}`}>{percents.red}%</span>
        <div
          aria-label={`${red.name} ${percents.red}%, ${blue.name} ${percents.blue}%`}
          className="flex h-2.5 gap-0.5 overflow-hidden rounded-full"
          role="img"
        >
          <span className="h-full bg-red-600" style={{ width: `${percents.red}%` }} />
          <span className="h-full flex-1 bg-blue-600" />
        </div>
        <span className={`text-left text-lg font-semibold ${percentText.blue}`}>{percents.blue}%</span>
      </div>
      {fight.completed ? <Verdict fight={fight} /> : null}
      <Caption fight={fight} />
    </section>
  );
}

export default WinProbability;
