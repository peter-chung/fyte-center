// Headline numbers for the /insights page, computed from the synced rows so
// the text stays true as the data changes. Each returns null when the rows
// needed aren't there, and the page leaves that sentence out.

// Fight-weighted average of a percentage column over some rows.
function weightedPct(rows, column) {
  const fights = rows.reduce((sum, row) => sum + row.fights, 0);
  if (!fights) {
    return null;
  }
  return rows.reduce((sum, row) => sum + row[column] * row.fights, 0) / fights;
}

export const byYear = (rows = []) => [...rows].sort((a, b) => a.year - b.year);

/**
 * Decision share: early era (2001–2008), the last five complete years, and the
 * current year so far.
 */
export function decisionTrend(rows = []) {
  const years = byYear(rows);
  const complete = years.filter((row) => !row.is_partial_year);
  const early = years.filter((row) => row.year <= 2008);
  const recent = complete.slice(-5);
  const current = years.find((row) => row.is_partial_year) ?? null;

  if (!early.length || recent.length < 5) {
    return null;
  }

  return {
    earlyPct: weightedPct(early, "decision_pct"),
    recentPct: weightedPct(recent, "decision_pct"),
    recentFrom: recent[0].year,
    recentTo: recent.at(-1).year,
    current: current && {
      year: current.year,
      decisionPct: current.decision_pct,
      koPct: current.ko_tko_pct,
      // The latest earlier year with as high a KO rate ("highest since 2008");
      // null if no earlier year matched it.
      koHighestSince:
        complete.filter((row) => row.ko_tko_pct >= current.ko_tko_pct).at(-1)?.year ?? null,
    },
  };
}

export const byFinishRate = (rows = []) => [...rows].sort((a, b) => b.finish_pct - a.finish_pct);

/** Rows for one edge ("reach" or "age"), smallest gap first. */
export const edgeRows = (rows = [], edge) =>
  rows.filter((row) => row.edge === edge).sort((a, b) => a.bucket_order - b.bucket_order);

/** The biggest-gap bucket for each edge, for the headline. */
export function edgeExtremes(rows = []) {
  const reach = edgeRows(rows, "reach").at(-1);
  const age = edgeRows(rows, "age").at(-1);
  return reach && age ? { reach, age } : null;
}

/** Rows for one striking chart ("method" or "rounds"), in display order. */
export const volumeRows = (rows = [], chart) =>
  rows.filter((row) => row.chart === chart).sort((a, b) => a.sort_order - b.sort_order);

/** How often out-landing your opponent won, across every finish method. */
export function overallVolumeWinPct(rows = []) {
  return weightedPct(volumeRows(rows, "method"), "volume_win_pct");
}
