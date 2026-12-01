import { Link } from "react-router-dom";
import { Play } from "lucide-react";

// A small solid triangle beside the "vs", pointing at the winner's corner.
function WinnerArrow({ corner }) {
  return (
    <Play
      aria-hidden="true"
      className={`h-2.5 w-2.5 shrink-0 fill-current ${corner === "red" ? "rotate-180" : ""}`}
      strokeWidth={0}
    />
  );
}

// The "vs" between two fighters on a card. Links to the fight page: the
// head-to-head before the fight, its stats after. On results, `winner`
// ("red" or "blue") adds a triangle pointing at the winning corner.
function VsLink({ fight, completed = false, winner = null }) {
  const width = winner ? "w-12" : "w-10";
  const content = (
    <span className="inline-flex items-center justify-center gap-1">
      {winner === "red" ? <WinnerArrow corner="red" /> : null}
      vs
      {winner === "blue" ? <WinnerArrow corner="blue" /> : null}
    </span>
  );

  if (!fight.fightId) {
    return <span className={`${width} shrink-0 text-center font-bold`}>{content}</span>;
  }

  const label = completed ? "Fight stats" : "Head to head";

  return (
    <Link
      aria-label={`${label}: ${fight.fighter1.name} vs ${fight.fighter2.name}`}
      className={`${width} shrink-0 rounded-md py-2 text-center font-bold hover:bg-neutral-100 hover:text-red-600 dark:hover:bg-neutral-700 dark:hover:text-red-400`}
      title={label}
      to={`/fights/${fight.fightId}`}
    >
      {content}
    </Link>
  );
}

export default VsLink;
