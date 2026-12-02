import { careerStatDisplay, statRows } from "./fighterStats";

// Rows for the fight page's corner-vs-corner tables: profile and career stats
// for an upcoming fight (headToHeadRows), and what each corner did for a
// fought one (fightStatRows). Each row has the display text for both corners
// and which corner has the edge.

// Which corner has the edge on a number: "red", "blue" or null (tie, or a
// side has no value).
export function edge(redValue, blueValue, better = "higher") {
  if (redValue == null || blueValue == null || redValue === blueValue) {
    return null;
  }

  const redAhead = better === "higher" ? redValue > blueValue : redValue < blueValue;
  return redAhead ? "red" : "blue";
}

const plain = (text) => ({ text, reason: null });

// Upcoming fight: profile facts, then career stats, with the edge marked.
export function headToHeadRows(red, blue) {
  const profileRows = [
    { label: "Record", value: (f) => f.record || "–" },
    { label: "UFC record", value: (f) => f.ufcRecord || "–" },
    { label: "Age", value: (f) => (f.age != null ? String(f.age) : "–") },
    { label: "Height", value: (f) => f.height || "–", number: (f) => f.heightInches },
    { label: "Reach", value: (f) => f.reach || "–", number: (f) => f.reachInches },
    { label: "Stance", value: (f) => f.stance || "–" },
  ].map((row) => ({
    label: row.label,
    red: plain(red ? row.value(red) : "–"),
    blue: plain(blue ? row.value(blue) : "–"),
    edge: row.number && red && blue ? edge(row.number(red), row.number(blue)) : null,
  }));

  const careerRows = statRows.map((row) => {
    const redStat = red ? careerStatDisplay(red, row) : plain("–");
    const blueStat = blue ? careerStatDisplay(blue, row) : plain("–");
    // N/A on either side means there's nothing to compare.
    const comparable = red && blue && !redStat.reason && !blueStat.reason;

    return {
      label: row.label,
      red: redStat,
      blue: blueStat,
      edge: comparable
        ? edge(red.careerStats[row.key], blue.careerStats[row.key], row.better)
        : null,
    };
  });

  return [...profileRows, ...careerRows];
}

const ofAttempts = ({ landed, attempted }) => `${landed} of ${attempted}`;
const accuracy = ({ landed, attempted }) =>
  attempted ? Math.round((landed / attempted) * 100) : null;

function formatClock(seconds) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

// Fought fight: what each corner did, with whoever did more marked. Rounds
// (see getFightRounds) add a by-round section when the fight went past round 1.
export function fightStatRows(red, blue, rounds = []) {
  const row = (label, format, number) => ({
    label,
    red: plain(format(red)),
    blue: plain(format(blue)),
    edge: edge(number(red), number(blue)),
  });
  const strikes = (label, key) =>
    row(label, (s) => ofAttempts(s[key]), (s) => s[key].landed);

  // Target and position rows are drawn as mirrored bars. Both breakdowns
  // add up to the same significant strikes, so one scale covers all six rows.
  const barKeys = ["head", "body", "leg", "distance", "clinch", "ground"];
  const scale = Math.max(1, ...barKeys.flatMap((key) => [red[key].attempted, blue[key].attempted]));
  const barRow = (label, redStrikes, blueStrikes, rowScale) => ({
    label,
    bars: true,
    scale: rowScale,
    red: redStrikes,
    blue: blueStrikes,
    edge: edge(redStrikes.landed, blueStrikes.landed),
  });
  const bars = (label, key) => barRow(label, red[key], blue[key], scale);

  // Rounds get their own scale: each is a fraction of the fight, so on the
  // shared scale above their bars would be too short to read.
  const roundScale = Math.max(
    1,
    ...rounds.flatMap((round) => [round.red.attempted, round.blue.attempted])
  );
  const roundRows =
    rounds.length > 1
      ? [
          { heading: "Significant strikes by round" },
          ...rounds.map((round) =>
            barRow(`Round ${round.round}`, round.red, round.blue, roundScale)
          ),
        ]
      : [];

  return [
    row("Knockdowns", (s) => String(s.knockdowns), (s) => s.knockdowns),
    strikes("Sig. strikes", "sigStr"),
    row(
      "Sig. strike accuracy",
      (s) => (accuracy(s.sigStr) == null ? "–" : `${accuracy(s.sigStr)}%`),
      (s) => accuracy(s.sigStr)
    ),
    strikes("Total strikes", "totalStr"),
    strikes("Takedowns", "td"),
    row("Submission attempts", (s) => String(s.subAttempts), (s) => s.subAttempts),
    row("Reversals", (s) => String(s.reversals), (s) => s.reversals),
    row("Control time", (s) => formatClock(s.controlSeconds), (s) => s.controlSeconds),
    ...roundRows,
    { heading: "Significant strikes by target" },
    bars("Head", "head"),
    bars("Body", "body"),
    bars("Leg", "leg"),
    { heading: "Significant strikes by position" },
    bars("Distance", "distance"),
    bars("Clinch", "clinch"),
    bars("Ground", "ground"),
  ];
}
