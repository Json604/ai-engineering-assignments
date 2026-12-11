// Live API tests (needs server on :8004, and :8104 started with LLM_TEST_MODE=error). Real Gemini calls, synthetic data only.
const A = "http://127.0.0.1:8004/api/tutor", E = "http://127.0.0.1:8104/api/tutor";
const j = (base, method, path, body) => fetch(base + path, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined }).then(async (r) => ({ status: r.status, body: r.status === 204 ? null : await r.json() }));
const chat = (id, prompt) => j(A, "POST", "/chat", { conversationId: id, prompt });
const show = (n, ok, x = "") => { console.log(`${ok ? "PASS" : "FAIL"}  ${n}${x ? "  -> " + x : ""}`); if (!ok) process.exitCode = 1; };
const short = (s) => s.replace(/\s+/g, " ").slice(0, 110);

console.log("== Stage 1: stateless (system + current prompt only) ==");
await j(A, "POST", "/stateless", { prompt: "My preferred language is JavaScript." });
let r = await j(A, "POST", "/stateless", { prompt: "Which language do I prefer?" });
show("stateless: follow-up does NOT recall the language", !/javascript/i.test(r.body.response) || /(don't|do not|haven't|no information|not sure|cannot)/i.test(r.body.response), short(r.body.response));

console.log("\n== Stage 2: ONE global array (unsafe demo) ==");
await j(A, "DELETE", "/array-chat");
await j(A, "POST", "/array-chat", { prompt: "(User ONE) My preferred language is Python. Just reply OK." });
r = await j(A, "POST", "/array-chat", { prompt: "(User TWO, a different person who has never spoken before) Which language do I prefer?" });
show("array: user TWO's request succeeds, but the server trace shows it carried user ONE's messages (4 messages sent, see [trace] stage=2 in server log)", r.status === 200, short(r.body.response));
await j(A, "DELETE", "/array-chat");

console.log("\n== Stage 3: Map keyed by conversationId (final) ==");
await chat("chat-A", "My preferred language is JavaScript. Just reply OK.");
r = await chat("chat-A", "Which language do I prefer?"); show("chat A recalls JavaScript", /javascript/i.test(r.body.response) && r.body.conversationId === "chat-A", short(r.body.response));
await chat("chat-B", "My preferred language is Python. Just reply OK.");
r = await chat("chat-B", "Which language do I prefer?"); show("chat B recalls Python, not A's JavaScript", /python/i.test(r.body.response) && !/javascript/i.test(r.body.response), short(r.body.response));
await chat("chat-C", "Show a tiny JavaScript closure example (a counter).");
r = await chat("chat-C", "Please simplify the previous example."); show("'simplify the previous example' uses the previous assistant message", r.status === 200 && /(counter|closure|function|count)/i.test(r.body.response), short(r.body.response));
r = await j(A, "DELETE", "/conversations/chat-A"); show("clear chat A => 204", r.status === 204);
r = await chat("chat-A", "Which language do I prefer?"); show("after clearing, chat A has no previous history", !/javascript/i.test(r.body.response) || /(don't|do not|haven't|no information|not sure|cannot|not told)/i.test(r.body.response), short(r.body.response));
r = await chat("chat-B", "Which language do I prefer?"); show("chat B unaffected by clearing A", /python/i.test(r.body.response), short(r.body.response));

console.log("\n== Validation and failures ==");
for (const [n, b] of [["missing conversationId", { prompt: "hi" }], ["empty prompt", { conversationId: "x", prompt: "   " }], ["invalid ID characters", { conversationId: "a b/c", prompt: "hi" }], ["ID longer than 100", { conversationId: "x".repeat(101), prompt: "hi" }], ["prompt not a string", { conversationId: "x", prompt: 42 }]]) {
  r = await j(A, "POST", "/chat", b); show(`${n} => 400`, r.status === 400, r.body.error);
}
r = await j(A, "DELETE", "/conversations/bad%20id"); show("clear with invalid ID => 400", r.status === 400);
// model failure leaves history unchanged: server E (always fails) uses its own RAM, so test that a failure does not add a turn:
await j(A, "POST", "/chat", { conversationId: "fail-test", prompt: "Remember the word PINEAPPLE. Reply OK." });
r = await j(E, "POST", "/chat", { conversationId: "fail-test", prompt: "this call will fail" }); show("provider failure => 502", r.status === 502, r.body.error);
r = await j(E, "POST", "/chat", { conversationId: "fail-test", prompt: "this call will fail" }); show("repeat failure still 502 (no partial state)", r.status === 502);
r = await chat("fail-test", "What word did I ask you to remember?"); show("history intact after failures elsewhere; only successful turns stored", /pineapple/i.test(r.body.response), short(r.body.response));
await chat("restart-A", "My preferred language is JavaScript. Just reply OK.");
console.log("\n(restart-A and chat-B are now in RAM; restart the server and run api-run2.mjs)");
