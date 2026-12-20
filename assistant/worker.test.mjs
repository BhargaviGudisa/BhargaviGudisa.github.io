import test from "node:test";
import assert from "node:assert/strict";
import worker from "./worker.mjs";
const allow = { limit: async () => ({ success: true }) };
const env = { VISITOR: allow, TOTAL: allow };
const ask = (
  question,
  options = {},
  origin = "https://bhargavigudisa.github.io",
) =>
  worker.fetch(
    new Request("https://example.com/ask", {
      method: "POST",
      headers: {
        origin,
        "content-type": "application/json",
        "content-length": "100",
      },
      body: JSON.stringify({ question }),
    }),
    { ...env, ...options },
  );
test("guide, input checks, access and throttling", async () => {
  assert.match((await (await ask("Terraform")).json()).answer, /Docker/);
  assert.equal((await ask("x", {}, "https://example.com")).status, 403);
  assert.equal((await ask("x".repeat(501))).status, 400);
  assert.equal(
    (await ask("x", { VISITOR: { limit: async () => ({ success: false }) } }))
      .status,
    429,
  );
});
test("model reply and graceful upstream failure", async (t) => {
  const opts = { GROQ_API_KEY: "fake" };
  t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(init.headers.Authorization, "Bearer fake");
    return Response.json({
      choices: [{ message: { content: "Test answer" } }],
    });
  });
  assert.equal((await (await ask("Education", opts)).json()).mode, "ai");
  fetch.mock.mockImplementation(
    async () => new Response(null, { status: 429 }),
  );
  assert.equal((await (await ask("Education", opts)).json()).mode, "guide");
});

test("small talk stays short and mixed questions keep their topic", async () => {
  for (const q of ["Hi", "HELLO!", "Hey there 👋", "Thanks", "bye"]) {
    const msg = await (await ask(q)).json();
    assert.equal(msg.mode, "chat");
    assert.ok(msg.answer.length < 65);
  }
  assert.equal(
    (await (await ask("Hi, what is CloudAtlas?")).json()).section,
    "projects",
  );
});
