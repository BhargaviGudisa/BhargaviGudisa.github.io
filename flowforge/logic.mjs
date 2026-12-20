export function execute(input, threshold, retries, simulate) {
  if (
    !Array.isArray(input) ||
    !input.length ||
    input.length > 200 ||
    !Number.isFinite(threshold) ||
    !Number.isInteger(retries) ||
    retries < 0 ||
    retries > 4
  )
    throw Error("Use 1–200 rows, a numeric threshold and up to four retries.");
  const out = { review: [], approved: [], failed: [], trace: [] };
  for (const [index, item] of input.entries()) {
    const row = index + 1;
    if (
      !item ||
      typeof item.id !== "string" ||
      !item.id.trim() ||
      !Number.isFinite(item.amount) ||
      item.amount < 0
    ) {
      out.failed.push({ row, reason: "Invalid ID or amount" });
      out.trace.push("Row " + row + " · validation failed");
      continue;
    }
    const route = item.amount >= threshold ? "review" : "approved";
    for (let attempt = 0; attempt <= retries; attempt++) {
      if (simulate && attempt === 0 && route === "review") {
        out.trace.push("Row " + row + " · simulated timeout");
        if (!retries) out.failed.push({ row, reason: "Timeout" });
        continue;
      }
      out[route].push({ id: item.id.trim(), amount: item.amount });
      out.trace.push(
        "Row " + row + " → " + route + " · attempt " + (attempt + 1),
      );
      break;
    }
  }
  return out;
}
