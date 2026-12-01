import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Check, ExternalLink, X } from "lucide-react";

import ConfidenceChart from "./ConfidenceChart";
import Loader from "./Loader";
import NotFound from "./NotFound";
import { getModelRecord } from "../data/modelRecord";
import { formatEventDate, monthYear } from "../utils/formatDate";

const percent = (value, digits = 1) => `${(value * 100).toFixed(digits)}%`;

function Tile({ value, label, detail }) {
  return (
    <div className="rounded-md bg-neutral-100 px-3 py-2 dark:bg-neutral-700">
      <p className="text-xl font-semibold">{value}</p>
      <p className="text-xs text-neutral-600 dark:text-neutral-200">{label}</p>
      {detail ? <p className="text-xs text-neutral-500 dark:text-neutral-400">{detail}</p> : null}
    </div>
  );
}

function Headline({ record }) {
  const { metrics, live, nextEvent } = record;
  const liveTile = live.fights
    ? {
        value: `${live.wins}–${live.losses}`,
        detail: `${percent(live.wins / live.fights)} since tracking began`,
      }
    : {
        value: "—",
        detail: nextEvent
          ? `First picks graded after ${formatEventDate(nextEvent.date)}`
          : "No live picks graded yet",
      };

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {metrics ? (
        <>
          <Tile
            detail={`${metrics.testFights.toLocaleString()} fights since ${monthYear(metrics.testStart)}`}
            label="Picked the winner"
            value={percent(metrics.accuracy)}
          />
          <Tile
            detail="Same fights"
            label="Always picking red corner"
            value={percent(metrics.baselineRedAccuracy)}
          />
          <Tile
            detail={`${metrics.experiencedTestFights.toLocaleString()} fights`}
            label="Both with 3+ UFC fights"
            value={percent(metrics.experiencedAccuracy)}
          />
        </>
      ) : null}
      <Tile detail={liveTile.detail} label="Live record" value={liveTile.value} />
    </div>
  );
}

function Calibration({ buckets }) {
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-xs text-neutral-500 dark:text-neutral-400">
          <th className="py-2 text-left font-normal">How sure the model was</th>
          <th className="py-2 text-right font-normal">Fights</th>
          <th className="py-2 text-right font-normal">Model&apos;s odds</th>
          <th className="py-2 text-right font-normal">Actually won</th>
        </tr>
      </thead>
      <tbody>
        {buckets.map((bucket) => (
          <tr className="border-t border-neutral-200 dark:border-neutral-700" key={bucket.label}>
            <td className="py-2 text-left">{bucket.label}</td>
            <td className="py-2 text-right tabular-nums">{bucket.fights.toLocaleString()}</td>
            <td className="py-2 text-right tabular-nums">{percent(bucket.predicted, 0)}</td>
            <td className="py-2 text-right font-semibold tabular-nums">
              {percent(bucket.favoriteWon, 0)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function PickRow({ pick }) {
  const Icon = pick.called ? Check : X;

  return (
    <li className="flex items-start gap-3 border-t border-neutral-200 py-2.5 text-left dark:border-neutral-700">
      <Icon
        aria-label={pick.called ? "Pick won" : "Upset"}
        className={`mt-0.5 h-4 w-4 shrink-0 ${pick.called ? "text-green-600 dark:text-green-400" : "text-amber-600 dark:text-amber-400"}`}
        role="img"
      />
      <div className="min-w-0 flex-1">
        <Link className="font-medium hover:underline" to={`/fights/${pick.fightId}`}>
          {pick.favoriteName} ({pick.favoritePercent}%) over {pick.underdogName}
        </Link>
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          {pick.called ? "Won" : "Upset"} · {formatEventDate(pick.eventDate)} · {pick.eventName}
          {pick.kind === "backtest" ? " · backtest" : ""}
        </p>
      </div>
    </li>
  );
}

function HowItWorks({ metrics }) {
  return (
    <div className="space-y-3 text-left text-sm leading-6 text-neutral-700 dark:text-neutral-200">
      <p>
        Every night, after the latest results are scraped from UFC Stats, the model retrains on
        {metrics ? ` ${metrics.trainFights.toLocaleString()}` : ""} UFC fights since 2001 and
        scores every announced fight.
      </p>
      <p>
        For each fighter it uses only what was known before that fight: UFC record, recent form,
        time since the last fight, per-minute striking and grappling stats (with recent fights
        counting more), pro record outside the UFC, an Elo rating, age, height, reach and stance.
        It compares the two fighters on each and weighs the differences with a logistic regression,
        which turns them into a win probability.
      </p>
      <p>
        It ignores which corner a fighter is in. The red corner usually goes to the favorite, but
        how much that means has changed a lot, and leaving it out predicted recent fights better.
      </p>
      <p>
        The accuracy above is a backtest: a version of the model trained only on earlier fights
        predicted every fight since {metrics ? monthYear(metrics.testStart) : "the cutoff"}, and
        its picks were checked against the results. The live record counts picks made before the
        fight, starting Nov 30, 2026.
      </p>
      <p className="text-neutral-500 dark:text-neutral-400">
        It only sees the stats. Injuries, weight cuts, short-notice replacements and style
        matchups aren&apos;t in its data, and fights are hard to predict: treat the numbers as
        what the record says, not a sure thing.
      </p>
      <p className="text-xs text-neutral-500 dark:text-neutral-400">
        Fight data and results from{" "}
        <a
          className="inline-flex items-center gap-0.5 underline hover:text-red-600 dark:hover:text-red-400"
          href="http://ufcstats.com"
          rel="noreferrer"
          target="_blank"
        >
          UFC Stats
          <ExternalLink aria-hidden="true" className="h-3 w-3" />
        </a>
        .
      </p>
    </div>
  );
}

function ModelPage() {
  const [state, setState] = useState({ record: null, error: null, loading: true });

  useEffect(() => {
    document.title = "Model Record | FyteCenter";
    let cancelled = false;

    getModelRecord()
      .then((record) => !cancelled && setState({ record, error: null, loading: false }))
      .catch((err) => !cancelled && setState({ record: null, error: err.message, loading: false }));

    return () => {
      cancelled = true;
    };
  }, []);

  if (state.loading) {
    return <Loader inline />;
  }

  if (state.error) {
    return <NotFound message="Couldn't load the model's record" />;
  }

  const { record } = state;

  return (
    <div className="pt-24 md:ml-60">
      <div className="px-4 pb-8 text-center">
        <div className="mx-auto max-w-3xl px-6 py-4">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-red-600 dark:text-red-400">
            The Model
          </p>
          <h2 className="pt-2 text-3xl font-semibold sm:text-4xl">How the picks are doing</h2>
          <p className="pt-3 text-neutral-600 dark:text-neutral-300">
            Win probabilities on FyteCenter come from a statistical model of past UFC fights. Here&apos;s
            how often it&apos;s right.
          </p>
        </div>

        <section className="mx-auto max-w-2xl pt-4">
          <Headline record={record} />
        </section>

        {record.calibration.length ? (
          <section className="mx-auto max-w-2xl pt-8">
            <h3 className="pb-1 text-lg font-medium">How often the model&apos;s pick wins</h3>
            <p className="pb-2 text-sm text-neutral-500 dark:text-neutral-400">
              Graded picks grouped by how sure the model was (50–50 calls left out). Close calls
              are near a coin flip; confident picks win much more often. When a bar reaches its
              mark, the model&apos;s percentages mean what they say.
            </p>
            <ConfidenceChart buckets={record.calibration} />
            <details className="pt-3 text-left">
              <summary className="cursor-pointer text-center text-sm text-neutral-500 hover:text-red-600 dark:text-neutral-400 dark:hover:text-red-400">
                Show the numbers
              </summary>
              <Calibration buckets={record.calibration} />
            </details>
          </section>
        ) : null}

        {record.recentPicks.length ? (
          <section className="mx-auto max-w-2xl pt-8">
            <h3 className="pb-2 text-lg font-medium">Recent picks</h3>
            <ul>
              {record.recentPicks.map((pick) => (
                <PickRow key={pick.fightId} pick={pick} />
              ))}
            </ul>
          </section>
        ) : null}

        <section className="mx-auto max-w-2xl pt-8">
          <h3 className="pb-2 text-lg font-medium">How it works</h3>
          <HowItWorks metrics={record.metrics} />
        </section>
      </div>
    </div>
  );
}

export default ModelPage;
