export const sample = [
  ["Refund policy", "Support", "2025-01-01", "90"],
  ["API access", "Engineering", "2026-01-01", "180"],
  ["Refund Policy", "Finance", "2025-07-01", "90"],
  ["Onboarding", "HR", "2026-10-01", "365"],
];
export const fields = ["Article", "Owner", "Last review", "Interval days"];
export const moves = { any: ["Reviewed"] };
export function transition(state, action) {
  if (!moves[state]?.includes(action)) throw Error("Invalid transition");
  return action;
}
function num(s, max) {
  if (!/^\d+(\.\d+)?$/.test(s) || +s > max)
    throw Error("Expected a number between 0 and " + max);
  return Number(s);
}
const money = (cents) => "$" + (cents / 100).toFixed(2);
export function run(data, log = [], now = Date.now()) {
  if (
    !Array.isArray(data) ||
    !data.length ||
    data.length > 500 ||
    data.some(
      (r) =>
        !Array.isArray(r) ||
        r.length !== fields.length ||
        r.some((s) => typeof s !== "string" || !s.trim()),
    )
  )
    throw Error("Provide 1–500 complete rows");

  let due = 0,
    duplicates = 0;
  const names = data.map((r) => r[0].toLowerCase().replace(/\s+/g, " "));
  const rows = data.map(([title, owner, date, days], i) => {
    const reviewed =
      log
        .filter((e) => e.key === JSON.stringify(data[i]))
        .at(-1)
        ?.at.slice(0, 10) || date;
    const start = Date.parse(reviewed);
    if (
      !Number.isFinite(start) ||
      new Date(start).toISOString().slice(0, 10) !== reviewed ||
      !Number.isInteger(num(days, 3650)) ||
      +days < 1
    )
      throw Error("Use YYYY-MM-DD and 1–3650 whole days");
    const deadline = start + days * 86400000;
    const late = Math.max(0, Math.floor((now - deadline) / 86400000));
    const duplicate = names.indexOf(names[i]) !== names.lastIndexOf(names[i]);
    if (duplicate) duplicates++;
    if (now >= deadline) due++;
    return [
      title,
      owner,
      new Date(deadline).toISOString().slice(0, 10),
      now >= deadline ? "Review due" : "Current",
      duplicate ? "Duplicate" : "Unique",
      late,
    ];
  });
  return {
    rows,
    stats: {
      Articles: rows.length,
      "Due now": due,
      "Matching titles": duplicates,
    },
    unit: "days",
  };
}
