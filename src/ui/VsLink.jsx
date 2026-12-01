import { Link } from "react-router-dom";

// The "vs" between two fighters on a card. When the fight has a page it's a
// narrow grey button, shaped like the name buttons, linking there: the
// head-to-head before the fight, its stats after. Without one it stays plain
// text.
function VsLink({ fight, completed = false }) {
  if (!fight.fightId) {
    return <span className="w-10 shrink-0 text-center font-bold">vs</span>;
  }

  const label = completed ? "Fight stats" : "Head to head";

  return (
    <Link
      aria-label={`${label}: ${fight.fighter1.name} vs ${fight.fighter2.name}`}
      className="inline-flex h-10 shrink-0 items-center justify-center rounded-md border border-neutral-300 bg-neutral-100 px-2.5 text-sm font-bold text-neutral-700 shadow-sm transition hover:border-red-300 hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 active:scale-95 dark:border-neutral-600 dark:bg-neutral-700 dark:text-neutral-100 dark:hover:border-red-400/60 dark:hover:bg-red-500/10 dark:hover:text-red-400"
      title={label}
      to={`/fights/${fight.fightId}`}
    >
      vs
    </Link>
  );
}

export default VsLink;
