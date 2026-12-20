import { run } from "./engine.mjs";

export const documents = [
  ["R1", "Refund requests are accepted within 30 days of delivery."],
  ["S2", "Standard shipping is free for members."],
  ["H3", "Support opens at 9 am on weekdays."],
  ["P4", "The basic plan costs 20 USD per month."],
  ["R5", "Refund status updates arrive by email."],
  ["S6", "Express shipping costs 12 USD."],
];
export const cases = [
  ["How long is the refund window?", "30 days", "R1"],
  ["Is standard shipping free?", "free", "S2"],
  ["When does support open?", "9 am", "H3"],
  ["How much does the basic plan cost?", "20 USD", "P4"],
  ["How do refund status updates arrive?", "email", "R5"],
  ["What does express shipping cost?", "12 USD", "S6"],
];
const terms = (s) => new Set(s.toLowerCase().match(/[a-z0-9]+/g));
export function rank(question, docs = documents) {
  const query = terms(question);
  const corpus = docs.map(([, text]) => terms(text));
  return docs
    .map(([id, text], i) => {
      let score = 0;
      for (const word of query) {
        if (
          ["the", "is", "a", "of", "are", "do", "does"].includes(word) ||
          !corpus[i].has(word)
        )
          continue;
        const frequency = corpus.filter((set) => set.has(word)).length;
        score += Math.log(
          1 + (docs.length - frequency + 0.5) / (frequency + 0.5),
        );
      }
      return { id, text, score };
    })
    .sort((a, b) => b.score - a.score);
}
export async function benchmark(
  answer = async (q, hits) => hits[0].text + " [" + hits[0].id + "]",
  dataset = cases,
  docs = documents,
) {
  const data = [],
    traces = [];
  for (const [q, phrase, id] of dataset) {
    const hits = rank(q, docs).slice(0, 3);
    const baseline =
      docs.find(([, text]) =>
        terms(text).has([...terms(q)].find((t) => t.length > 4)),
      ) || docs[0];
    const before = baseline[1] + " [" + baseline[0] + "]";
    const after = await answer(q, hits);
    data.push([q, phrase, id, before, after]);
    traces.push({
      question: q,
      expected: id,
      retrieved: hits.map((h) => h.id),
      rank: hits.findIndex((h) => h.id === id) + 1,
    });
  }
  const result = run(data);
  const recall = (k) =>
    traces.filter((t) => t.rank > 0 && t.rank <= k).length / data.length;
  return {
    data,
    traces,
    recall1: recall(1),
    recall3: recall(3),
    stats: result.stats,
  };
}
