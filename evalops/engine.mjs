export const sample = [
  ["Refund window", "30 days", "R1", "14 days [R1]", "30 days [R1]"],
  ["Shipping", "Free", "S2", "Free [S2]", "Free shipping"],
  ["Support hours", "9 am", "H3", "10 am", "9 am [H3]"],
  ["Plan price", "20 USD", "P4", "20 USD [P4]", "20 USD [P4]"],
];
export const fields = [
  "Question",
  "Required phrase",
  "Source ID",
  "Version A",
  "Version B",
];
export const moves = {};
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

  let a = 0,
    b = 0,
    loss = 0;
  const rows = data.map(([q, expected, id, left, right]) => {
    const check = (text) => {
      const words = (s) =>
        s
          .toLowerCase()
          .match(/[\p{L}\p{N}]+/gu)
          ?.join(" ") || "";
      if (!words(expected))
        throw Error("Enter a phrase with letters or digits");
      if (
        !(" " + words(text.replace(/\[[^\]]*\]/g, "")) + " ").includes(
          " " + words(expected) + " ",
        )
      )
        return "Phrase missing";
      return text.includes("[" + id + "]") ? "Pass" : "Citation missing";
    };
    const x = check(left),
      y = check(right),
      before = x === "Pass",
      after = y === "Pass";
    a += before;
    b += after;
    loss += before && !after;
    return [
      q,
      x,
      y,
      before === after ? "Stable" : after ? "Fixed" : "Regression",
      expected + " [" + id + "]",
      after ? 2 : y === "Citation missing" ? 1 : 0,
    ];
  });
  return {
    rows,
    stats: {
      "A passed": a + "/" + rows.length,
      "B passed": b + "/" + rows.length,
      Regressions: loss,
    },
    unit: "of 2",
  };
}
