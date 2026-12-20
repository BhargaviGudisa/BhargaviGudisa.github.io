import { execute } from "./logic.mjs";
const $ = (s) => document.querySelector(s);
const board = $("#board"),
  initial = [
    [18, 164],
    [230, 164],
    [446, 164],
    [674, 50],
    [674, 278],
  ];
let nodes = [],
  result;
function connect() {
  $("svg").replaceChildren();
  for (const [i, j] of [
    [0, 1],
    [1, 2],
    [2, 3],
    [2, 4],
  ]) {
    const x = nodes[i].offsetLeft + 164,
      y = nodes[i].offsetTop + 47,
      u = nodes[j].offsetLeft,
      v = nodes[j].offsetTop + 47;
    const link = document.createElementNS("http://www.w3.org/2000/svg", "path");
    link.setAttribute(
      "d",
      "M" +
        x +
        " " +
        y +
        " C" +
        (x + 52) +
        " " +
        y +
        " " +
        (u - 52) +
        " " +
        v +
        " " +
        u +
        " " +
        v,
    );
    $("svg").append(link);
  }
}
function place(node, x, y) {
  node.style.left = Math.min(696, Math.max(0, x)) + "px";
  node.style.top = Math.min(346, Math.max(0, y)) + "px";
  if (nodes.length === 5) connect();
}
for (const [i, title] of [
  "Read orders",
  "Validate",
  "Amount rule",
  "Manual review",
  "Approve",
].entries()) {
  const node = document.createElement("button");
  node.className = "node";
  node.append(document.createElement("span"), title);
  board.append(node);
  nodes.push(node);
  place(node, ...initial[i]);
  let offset;
  node.onpointerdown = (e) => {
    node.setPointerCapture(e.pointerId);
    offset = [node.offsetLeft - e.clientX, node.offsetTop - e.clientY];
  };
  node.onpointermove = (e) => {
    if (offset) place(node, e.clientX + offset[0], e.clientY + offset[1]);
  };
  node.onlostpointercapture = () => (offset = null);
  node.onkeydown = (e) => {
    const dir = {
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
    }[e.key];
    if (dir) {
      e.preventDefault();
      place(node, node.offsetLeft + dir[0] * 10, node.offsetTop + dir[1] * 10);
    }
  };
}
function invalidate() {
  $("#save").disabled = true;
  $("#trace").textContent = "Run again to update results.";
  $("#output").textContent = "";
  nodes.forEach((node, i) => (node.firstChild.textContent = "0" + (i + 1)));
}
function run() {
  invalidate();
  try {
    const rows = JSON.parse($("#input").value);
    const threshold = $("#limit").valueAsNumber;
    result = execute(
      rows,
      threshold,
      $("#retry").valueAsNumber,
      $("#timeout").checked,
    );
    const { approved, review, failed, trace } = result;
    const labels = [
      rows.length + " rows",
      rows.length -
        trace.filter((t) => t.includes("validation failed")).length +
        " valid",
      "≥ $" + threshold,
      review.length + " queued",
      approved.length + " passed",
    ];
    nodes.forEach((node, i) => (node.firstChild.textContent = labels[i]));
    $("#trace").textContent =
      trace.join("\n") + "\n" + failed.length + " failed";
    $("#output").textContent = JSON.stringify(
      { review, approved, failed },
      null,
      2,
    );
    $("#save").disabled = false;
    board.classList.remove("running");
    void board.offsetWidth;
    board.classList.add("running");
  } catch (e) {
    $("#trace").textContent = e.message;
  }
}
$("aside").oninput = invalidate;
$("#run").onclick = run;
$("#reset").onclick = () => location.reload();
$("#save").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(result, null, 2)], { type: "application/json" }),
  );
  a.download = "workflow.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
run();
