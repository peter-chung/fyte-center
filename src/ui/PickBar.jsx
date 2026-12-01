import { Link } from "react-router-dom";
import { Check, X } from "lucide-react";

import { pickWasRight, predictionPercents } from "../data/predictions";

// A thin version of the fight page's win-probability bar, under a matchup on
// an event card. Only the favorite's number is shown, on their side; the full
// split is in the tooltip and aria-label. On results it also marks whether the
// model's favorite won.
function PickBar({ fight, completed = false }) {
  const { prediction, fighter1, fighter2 } = fight;

  if (!prediction) {
    return null;
  }

  const percents = predictionPercents(prediction);
  const called = completed ? pickWasRight(prediction, fighter1.result, fighter2.result) : null;
  const Icon = called ? Check : X;
  const verdict = called ? "Model's pick won" : "Upset: model's pick lost";
  const split = `Model: ${fighter1.name} ${percents.red}%, ${fighter2.name} ${percents.blue}%`;

  return (
    <div className="flex items-center gap-2 pt-1 text-xs tabular-nums" title={split}>
      {/* Balances the verdict slot on the right so the bar stays centered. */}
      {completed ? <span aria-hidden className="w-4 shrink-0" /> : null}
      <span aria-hidden className="w-8 text-right text-red-600/80 dark:text-red-400/80">
        {percents.pick === "red" ? `${percents.red}%` : null}
      </span>
      <div
        aria-label={split}
        className="flex h-1 flex-1 gap-px overflow-hidden rounded-full opacity-80"
        role="img"
      >
        <span className="h-full bg-red-600" style={{ width: `${percents.red}%` }} />
        <span className="h-full flex-1 bg-blue-600" />
      </div>
      <span aria-hidden className="w-8 text-left text-blue-600/80 dark:text-blue-400/80">
        {percents.pick === "blue" ? `${percents.blue}%` : null}
      </span>
      {completed ? (
        <span className="w-4 shrink-0" title={called == null ? undefined : verdict}>
          {called == null ? null : (
            <Icon
              aria-label={verdict}
              className={`h-4 w-4 ${called ? "text-green-600 dark:text-green-400" : "text-amber-600 dark:text-amber-400"}`}
              role="img"
            />
          )}
        </span>
      ) : null}
    </div>
  );
}

// A one-line key in the card header: what the bars and marks mean (when any
// fight has a prediction) and that the "vs" pill opens the fight (when any
// fight has a page). Each item carries its leading "·", so a wrapped line
// never ends on a dangling separator.
export function PickLegend({ fights, completed = false }) {
  const hasPredictions = fights.some((fight) => fight.prediction);
  const hasFightPages = fights.some((fight) => fight.fightId);
  const items = [];

  if (hasPredictions) {
    items.push(
      <span className="inline-flex items-center gap-2" key="odds">
        <span aria-hidden className="flex h-1 w-6 gap-px overflow-hidden rounded-full opacity-80">
          <span className="h-full w-3/5 bg-red-600" />
          <span className="h-full flex-1 bg-blue-600" />
        </span>
        {completed ? "Model's pre-fight odds" : "Model's win odds"}
      </span>
    );

    if (completed) {
      items.push(
        <span className="inline-flex items-center gap-2" key="marks">
          <span className="inline-flex items-center gap-0.5">
            <Check aria-hidden className="h-3.5 w-3.5 text-green-600 dark:text-green-400" />
            right
          </span>
          <span className="inline-flex items-center gap-0.5">
            <X aria-hidden className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
            wrong
          </span>
        </span>
      );
    }
  }

  if (hasFightPages) {
    items.push(
      <span className="inline-flex items-center gap-1" key="vs">
        Tap
        <span className="inline-flex h-4 items-center rounded-sm border border-neutral-300 bg-neutral-100 px-1.5 text-[10px] font-bold text-neutral-700 dark:border-neutral-600 dark:bg-neutral-700 dark:text-neutral-100">
          vs
        </span>
        for {completed ? "fight stats" : "head-to-head"}
      </span>
    );
  }

  if (hasPredictions) {
    items.push(
      <Link className="underline hover:text-red-600 dark:hover:text-red-400" key="model" to="/model">
        How it works
      </Link>
    );
  }

  if (items.length === 0) {
    return null;
  }

  return (
    <p className="mt-3 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 whitespace-nowrap text-xs text-neutral-500 dark:text-neutral-400">
      {items.map((item, index) => (
        <span className="inline-flex items-center gap-2" key={item.key}>
          {index > 0 ? <span aria-hidden>·</span> : null}
          {item}
        </span>
      ))}
    </p>
  );
}

export default PickBar;
