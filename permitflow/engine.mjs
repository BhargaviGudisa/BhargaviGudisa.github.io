export const sample = [
  ["P-231", "Electrical", "Oak Studio", "Dee"],
  ["P-232", "Renovation", "Elm Works", "Alex"],
  ["P-233", "Signage", "Cedar Co", "Lee"],
];
export const fields = ["Request ID", "Permit type", "Applicant", "Reviewer"];
export const moves = {
  Submitted: ["In review"],
  "In review": ["Approved", "Returned"],
  Returned: ["In review"],
};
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

  const ids = new Set(),
    stages = { Submitted: 0, "In review": 0, Approved: 0, Returned: 0 };
  const rows = data.map((r) => {
    if (ids.has(r[0])) throw Error("Request IDs must be unique");
    ids.add(r[0]);
    const state = log
      .filter((e) => e.key === JSON.stringify(r))
      .reduce((s, e) => transition(s, e.action), "Submitted");
    stages[state]++;
    return [...r, state, 1];
  });
  return {
    rows,
    stats: {
      Submitted: stages.Submitted,
      "In review": stages["In review"],
      Approved: stages.Approved,
    },
    chart: Object.entries(stages),
    unit: "requests",
  };
}
