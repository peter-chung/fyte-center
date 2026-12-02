// How a fighter's UFC fights ended, by method.

export const methods = [
  { key: "KO/TKO", label: "KO/TKO" },
  { key: "SUB", label: "Submission" },
  { key: "DEC", label: "Decision" },
];

// UFC wins and losses by how the fight ended. Anything else (DQ, overturned,
// missing) goes under "Other", shown only when there is some.
export function methodCounts(history) {
  const counts = { W: {}, L: {} };

  for (const entry of history) {
    if (!entry.completed || !counts[entry.result]) {
      continue;
    }
    const key = methods.some((method) => method.key === entry.methodCategory)
      ? entry.methodCategory
      : "Other";
    counts[entry.result][key] = (counts[entry.result][key] ?? 0) + 1;
  }

  return counts;
}
