export const sample = [
  ["e101", "Freezer A", "2026-06-01T09:00:00Z", "-12"],
  ["e102", "Room 3", "2026-06-01T09:02:00Z", "21"],
  ["e101", "Freezer A", "2026-06-01T09:04:00Z", "-12"],
  ["e104", "Room 3", "2026-06-01T09:06:00Z", "401"],
  ["e105", "Room 3", "2026-06-01T08:00:00Z", "19"],
];
export const fields = ["Event ID", "Sensor", "UTC timestamp", "Temperature C"];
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

  const seen = new Set(),
    last = new Map(),
    counts = new Map();
  const rows = data.map(([id, sensor, ts, temp]) => {
    const time = Date.parse(ts);
    const reason = seen.has(id)
      ? "Duplicate"
      : !Number.isFinite(time) ||
          new Date(time).toISOString().replace(".000Z", "Z") !== ts
        ? "Invalid UTC"
        : !Number.isFinite(+temp) || +temp < -80 || +temp > 150
          ? "Out of range"
          : time < last.get(sensor)
            ? "Late event"
            : "Accepted";
    if (reason === "Accepted") {
      seen.add(id);
      last.set(sensor, time);
      counts.set(sensor, (counts.get(sensor) || 0) + 1);
    }
    return [
      id,
      sensor,
      ts,
      temp + " °C",
      reason,
      Number(reason === "Accepted"),
    ];
  });
  return {
    rows,
    stats: {
      Ingested: rows.length,
      Accepted: seen.size,
      Quarantined: rows.length - seen.size,
    },
    chart: [...counts],
    unit: "events",
  };
}
