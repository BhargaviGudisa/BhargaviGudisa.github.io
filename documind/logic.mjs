const stop = new Set(
  "how a is what which do does the and for in on of to it are this that when can who about i my".split(
    " ",
  ),
);
export const words = (s) =>
  new Set(
    (s.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).filter(
      (t) => !stop.has(t),
    ),
  );
export function search(pages, q) {
  const query = words(q);
  const parts = pages.flatMap((page, index) =>
    page.text
      .split(/(?<=[.?!])\s+|\n+/)
      .filter(Boolean)
      .map((text) => ({ index, text, tokens: words(text) })),
  );
  const weights = new Map(
    [...query].map((t) => [
      t,
      Math.log(
        1 + parts.length / (1 + parts.filter((p) => p.tokens.has(t)).length),
      ),
    ]),
  );
  return parts
    .map((p) => ({
      ...p,
      score: [...query].reduce(
        (sum, t) => sum + (p.tokens.has(t) ? weights.get(t) : 0),
        0,
      ),
    }))
    .filter((p) => p.score > 0)
    .sort((a, b) => b.score - a.score);
}
export function differences(a, b) {
  const sentences = (s) =>
    s
      .split(/(?<=[.?!])\s+|\n+/)
      .map((x) => x.trim())
      .filter(Boolean);
  const bSet = new Set(sentences(b));
  return sentences(a).filter((x) => !bSet.has(x));
}
