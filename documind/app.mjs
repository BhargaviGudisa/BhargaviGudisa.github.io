import { search, differences } from "./logic.mjs";
const $ = (s) => document.querySelector(s);
let pages = [
  {
    name: "Team handbook · 2025",
    page: 1,
    text: "Travel policy\nTravel expenses require receipts above $50. Employees must submit expenses within 14 days. Managers approve reimbursements.",
  },
  {
    name: "Team handbook · 2026",
    page: 1,
    text: "Travel policy\nTravel expenses require receipts above $25. Employees must submit expenses within 30 days. Managers approve reimbursements.",
  },
];
function add(parent, tag, text) {
  const e = document.createElement(tag);
  e.textContent = text;
  parent.append(e);
  return e;
}
function documents() {
  $("#reader").replaceChildren();
  $("#answers").replaceChildren();
  pages.forEach((p, i) => {
    const a = add($("#reader"), "article", "");
    a.id = "page" + i;
    add(a, "small", p.name + "  /  p. " + p.page);
    add(a, "p", p.text);
  });
  $("#compare").disabled = new Set(pages.map((p) => p.name)).size !== 2;
}
function ask(q) {
  const results = search(pages, q).slice(0, 5);
  add($("#answers"), "h3", q);
  if (!results.length)
    add(
      $("#answers"),
      "p",
      "No matching passage. Try a word from the document.",
    );
  for (const r of results) {
    const p = pages[r.index];
    add($("#answers"), "blockquote", r.text);
    add($("#answers"), "button", p.name + " · p. " + p.page + " ↗").onclick =
      () => {
        const el = $("#page" + r.index);
        const para = el.querySelector("p"),
          offset = p.text.indexOf(r.text);
        para.replaceChildren(p.text.slice(0, offset));
        add(para, "mark", r.text);
        para.append(p.text.slice(offset + r.text.length));
        para.querySelector("mark").scrollIntoView({ block: "center" });
      };
  }
  $("#answers").scrollTop = $("#answers").scrollHeight;
}
$("#compare").onclick = () => {
  $("#answers").replaceChildren();
  const names = [...new Set(pages.map((p) => p.name))];
  const bodies = names.map((name) =>
    pages
      .filter((p) => p.name === name)
      .map((p) => p.text)
      .join("\n"),
  );
  names.forEach((name, i) => {
    add($("#answers"), "h3", "Only in " + name);
    add(
      $("#answers"),
      "p",
      differences(bodies[i], bodies[1 - i]).join("\n") ||
        "No unique sentences.",
    );
  });
};
$("form").onsubmit = (e) => {
  e.preventDefault();
  const input = $("#query");
  if (input.value.trim()) ask(input.value);
  input.value = "";
};
$("#files").onchange = async (e) => {
  const files = Array.from(e.target.files);
  if (!files.length) return;
  e.target.disabled = true;
  $("#notice").textContent = "Reading locally…";
  try {
    if (files.length > 2) throw Error("Choose one or two files.");
    const next = [];
    for (const file of files) {
      if (file.size > 8 * 1024 * 1024)
        throw Error("Each file must be under 8 MB.");
      const name = files.indexOf(file) + 1 + " · " + file.name;
      if (file.name.toLowerCase().endsWith(".pdf")) {
        const pdf = await import("./pdf.min.mjs");
        pdf.GlobalWorkerOptions.workerSrc = new URL(
          "./pdf.worker.min.mjs",
          location.href,
        ).href;
        const task = pdf.getDocument({
          data: await file.arrayBuffer(),
          isEvalSupported: false,
        });
        task.onPassword = () => task.destroy();
        const doc = await task.promise;
        try {
          if (doc.numPages > 80) throw Error("Limit each PDF to 80 pages.");
          for (let page = 1; page <= doc.numPages; page++) {
            const content = await (await doc.getPage(page)).getTextContent();
            next.push({
              name,
              page,
              text: content.items
                .map((x) => x.str)
                .join(" ")
                .trim(),
            });
          }
        } finally {
          await task.destroy();
        }
      } else next.push({ name, page: 1, text: (await file.text()).trim() });
      if (!next.some((p) => p.name === name && p.text))
        throw Error("No text found. Scanned pages require OCR.");
      if (next.reduce((n, p) => n + p.text.length, 0) > 500000)
        throw Error("Choose shorter documents (500,000 characters total).");
    }
    pages = next;
    documents();
    $("#notice").textContent = "Ready · " + pages.length + " pages";
  } catch (err) {
    $("#notice").textContent = err.message || "Cannot read this file.";
  } finally {
    e.target.disabled = false;
    e.target.value = "";
  }
};
documents();
ask("Receipts");
