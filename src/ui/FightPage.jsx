import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { CalendarDays, Crown, ExternalLink, Scale, Tv } from "lucide-react";

import BackButton from "./BackButton";
import Chip from "./Chip";
import Loader from "./Loader";
import NotFound from "./NotFound";
import ResultBadge from "./ResultBadge";
import WinProbability from "./WinProbability";
import { getFight } from "../data/fights";
import { fightStatRows, headToHeadRows } from "../utils/fightComparison";
import { formatEventDate } from "../utils/formatDate";

const RECENT_FIGHTS = 5;

const cornerStyles = {
  red: { text: "text-red-600 dark:text-red-400", bar: "bg-red-600" },
  blue: { text: "text-blue-600 dark:text-blue-400", bar: "bg-blue-600" },
};

const drawLabels = { D: "Draw", NC: "No Contest" };

function recentFights(fighter, fightId) {
  return (fighter?.history ?? [])
    .filter((entry) => entry.completed && entry.fightId !== fightId)
    .slice(0, RECENT_FIGHTS);
}

function CornerHeader({ fighter, corner }) {
  const style = cornerStyles[corner];
  const align = corner === "red" ? "text-right items-end" : "text-left items-start";

  return (
    <div className={`flex min-w-0 flex-col ${align}`}>
      <span className={`mb-2 h-1 w-10 rounded-full ${style.bar}`} />
      {fighter ? (
        <Link
          className="text-xl font-semibold leading-tight hover:underline sm:text-2xl"
          to={`/fighters/${fighter.fighterId}`}
        >
          {fighter.name}
        </Link>
      ) : (
        <span className="text-xl font-semibold sm:text-2xl">TBD</span>
      )}
      {fighter?.nickname ? (
        <span className="pt-0.5 text-sm italic text-neutral-500 dark:text-neutral-400">
          “{fighter.nickname}”
        </span>
      ) : null}
      {fighter?.result === "W" ? (
        <span className={`pt-1 text-xs font-semibold uppercase tracking-wider ${style.text}`}>
          Winner
        </span>
      ) : null}
    </div>
  );
}

function RecentForm({ fighter, fightId, align }) {
  const fights = recentFights(fighter, fightId);

  if (fights.length === 0) {
    return <span className="text-sm text-neutral-400">–</span>;
  }

  return (
    <span className={`flex gap-0.5 sm:gap-1 ${align}`}>
      {fights.map((entry) => (
        <ResultBadge entry={entry} key={entry.fightId} size="sm" />
      ))}
    </span>
  );
}

function StatCell({ stat, highlight, side }) {
  const color = highlight ? `font-semibold ${cornerStyles[side].text}` : "";
  const muted = stat.reason ? "text-neutral-400" : "";
  const padding = side === "red" ? "pr-2 text-right" : "pl-2 text-left";

  return (
    <td className={`py-2.5 text-base ${padding} ${color} ${muted}`} title={stat.reason ?? undefined}>
      {stat.text}
    </td>
  );
}

const barStyles = {
  red: { landed: "bg-red-600 dark:bg-red-500", attempted: "bg-red-600/20 dark:bg-red-500/25" },
  blue: { landed: "bg-blue-600 dark:bg-blue-500", attempted: "bg-blue-600/20 dark:bg-blue-500/25" },
};

// One corner's half of a mirrored bar row. The faded track is strikes
// attempted, the solid part inside it is strikes landed; both grow outward
// from the center label, with "landed of attempted" at the tip.
function StrikeBarCell({ strikes, scale, highlight, side }) {
  const { landed, attempted } = strikes;
  const isRed = side === "red";
  const style = barStyles[side];
  const number = highlight ? `font-semibold ${cornerStyles[side].text}` : "";

  return (
    <td className={`py-2.5 ${isRed ? "pr-2" : "pl-2"}`}>
      <div className={`flex items-center gap-1.5 ${isRed ? "flex-row-reverse" : ""}`}>
        {/* Leaves room for the label, so the longest bar still fits. */}
        <div
          className={`flex h-3 shrink-0 overflow-hidden rounded-sm ${style.attempted} ${isRed ? "justify-end" : ""}`}
          style={{ width: `calc((100% - 4.5rem) * ${attempted / scale})` }}
        >
          <div
            className={`h-full ${style.landed}`}
            style={{ width: attempted ? `${(landed / attempted) * 100}%` : 0 }}
          />
        </div>
        <span className="whitespace-nowrap text-sm tabular-nums">
          <span className={number}>{landed}</span>
          <span className="text-neutral-500 dark:text-neutral-400"> of {attempted}</span>
        </span>
      </div>
    </td>
  );
}

function ComparisonTable({ rows, children }) {
  return (
    <table className="w-full table-fixed text-sm">
      <tbody>
        {rows.map((row) =>
          row.heading ? (
            <tr key={row.heading}>
              <th className="pb-2 pt-6 text-sm font-medium" colSpan={3} scope="colgroup">
                {row.heading}
              </th>
            </tr>
          ) : (
            <tr className="border-t border-neutral-200 dark:border-neutral-700" key={row.label}>
              {row.bars ? (
                <StrikeBarCell
                  highlight={row.edge === "red"}
                  scale={row.scale}
                  side="red"
                  strikes={row.red}
                />
              ) : (
                <StatCell highlight={row.edge === "red"} side="red" stat={row.red} />
              )}
              <th
                className="w-28 px-1 py-2.5 text-center text-xs font-normal text-neutral-500 sm:w-48 dark:text-neutral-400"
                scope="row"
              >
                {row.label}
              </th>
              {row.bars ? (
                <StrikeBarCell
                  highlight={row.edge === "blue"}
                  scale={row.scale}
                  side="blue"
                  strikes={row.blue}
                />
              ) : (
                <StatCell highlight={row.edge === "blue"} side="blue" stat={row.blue} />
              )}
            </tr>
          )
        )}
        {children}
      </tbody>
    </table>
  );
}

function HeadToHead({ fight }) {
  return (
    <>
      <ComparisonTable rows={headToHeadRows(fight.red, fight.blue)}>
        <tr className="border-t border-neutral-200 dark:border-neutral-700">
          <td className="py-2.5 pr-2">
            <RecentForm align="justify-end" fightId={fight.fightId} fighter={fight.red} />
          </td>
          <th
            className="px-1 py-2.5 text-center text-xs font-normal text-neutral-500 dark:text-neutral-400"
            scope="row"
          >
            Last {RECENT_FIGHTS} (newest first)
          </th>
          <td className="py-2.5 pl-2">
            <RecentForm align="justify-start" fightId={fight.fightId} fighter={fight.blue} />
          </td>
        </tr>
      </ComparisonTable>
      <p className="pt-4 text-xs text-neutral-500 dark:text-neutral-400">
        Highlighted values are the edge on that stat (lower is better for strikes absorbed).
      </p>
    </>
  );
}

function FightStats({ fight }) {
  const { stats } = fight;

  if (!stats.red || !stats.blue) {
    return (
      <p className="pt-2 text-neutral-600 dark:text-neutral-300">
        Detailed stats aren&apos;t available for this fight.
      </p>
    );
  }

  return (
    <>
      <ComparisonTable rows={fightStatRows(stats.red, stats.blue, fight.rounds)} />
      <p className="pt-4 text-xs text-neutral-500 dark:text-neutral-400">
        Highlighted values show who did more. Strikes are landed of attempted: in the bars,
        solid is landed and faded is attempted.
      </p>
    </>
  );
}

function FightPage() {
  const { fightId } = useParams();
  const [fetched, setFetched] = useState({ id: null, fight: null, error: null });

  useEffect(() => {
    let cancelled = false;
    getFight(fightId)
      .then((fight) => !cancelled && setFetched({ id: fightId, fight, error: null }))
      .catch((err) => !cancelled && setFetched({ id: fightId, fight: null, error: err.message }));

    return () => {
      cancelled = true;
    };
  }, [fightId]);

  const isCurrent = fetched.id === fightId;
  const fight = isCurrent ? fetched.fight : undefined;

  useEffect(() => {
    if (!fight) {
      document.title = "FyteCenter";
      return;
    }
    const names = [fight.red?.name ?? "TBD", fight.blue?.name ?? "TBD"].join(" vs. ");
    document.title = `${names} | FyteCenter`;
  }, [fight]);

  if (!isCurrent) {
    return <Loader inline />;
  }

  if (fetched.error) {
    return <NotFound message="Couldn't load this fight" />;
  }

  if (!fight) {
    return <NotFound message="Fight not found" />;
  }

  const { red, blue } = fight;
  const chips = [
    { icon: CalendarDays, text: fight.eventDate ? formatEventDate(fight.eventDate) : "" },
    { icon: Scale, text: fight.weightClass },
    { icon: Crown, text: fight.isMainEvent ? "Main Event" : "" },
    { icon: Tv, text: fight.isMainEvent ? "" : fight.cardSection },
  ].filter((chip) => chip.text);
  const drawLabel = drawLabels[red?.result] ?? drawLabels[blue?.result];
  const outcome = [drawLabel, fight.resultSummary].filter(Boolean).join(" · ");

  return (
    <div className="pt-24 md:ml-60">
      <div className="px-4 pb-8 text-center">
        <BackButton />
        <div className="mx-auto max-w-3xl px-6 py-4">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-red-600 dark:text-red-400">
            {fight.completed ? "Fight Stats" : "Head to Head"}
          </p>
          <h2 className="pt-2 text-lg font-medium text-neutral-600 dark:text-neutral-300">
            {fight.eventId ? (
              <Link className="hover:underline" to={`/events/${fight.eventId}`}>
                {fight.eventName}
              </Link>
            ) : (
              fight.eventName
            )}
          </h2>
          {chips.length > 0 ? (
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-sm font-medium text-neutral-600 dark:text-neutral-300">
              {chips.map((chip) => (
                <Chip icon={chip.icon} key={chip.text}>
                  {chip.text}
                </Chip>
              ))}
            </div>
          ) : null}
        </div>

        <div className="mx-auto max-w-2xl">
          <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-3 pb-4 sm:gap-6">
            <CornerHeader corner="red" fighter={red} />
            <span className="pt-4 text-lg font-bold">vs</span>
            <CornerHeader corner="blue" fighter={blue} />
          </div>

          {fight.completed && outcome ? (
            <p className="pb-4 text-sm text-neutral-600 dark:text-neutral-300">{outcome}</p>
          ) : null}

          <WinProbability fight={fight} />

          {fight.completed ? <FightStats fight={fight} /> : <HeadToHead fight={fight} />}

          {fight.completed ? (
            <p className="pt-6 text-sm text-neutral-500 dark:text-neutral-400">
              <a
                className="inline-flex items-center gap-1 hover:underline"
                href={fight.link}
                rel="noreferrer"
                target="_blank"
              >
                View on UFC Stats
                <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
              </a>
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default FightPage;
