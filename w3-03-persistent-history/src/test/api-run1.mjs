// Needs: main API :8005 (real MongoDB + Gemini), :8105 (LLM_TEST_MODE=error), :8205 (MongoDB unreachable). Synthetic data only.
import "dotenv/config";
import mongoose from "mongoose";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
const A = "http://127.0.0.1:8005/api", P = "http://127.0.0.1:8105/api", D = "http://127.0.0.1:8205/api";
const j = (base, method, path, body) => fetch(base + path, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined }).then(async (r) => ({ status: r.status, body: await r.json() }));
const chat = (base, id, prompt) => j(base, "POST", "/tutor/chat", { conversationId: id, prompt });
const show = (n, ok, x = "") => { console.log(`${ok ? "PASS" : "FAIL"}  ${n}${x ? "  -> " + x : ""}`); if (!ok) process.exitCode = 1; };
const short = (s) => s.replace(/\s+/g, " ").slice(0, 100);
await mongoose.connect(process.env.MONGO_URI);
const IDS = ["w3p-A", "w3p-B"];
await Conversation.deleteMany({ _id: { $in: IDS } }); await Message.deleteMany({ conversationId: { $in: IDS } });
const counts = async (id) => ({ conv: await Conversation.countDocuments({ _id: id }), msgs: await Message.countDocuments({ conversationId: id }) });

console.log("indexes on messages:", JSON.stringify((await Message.collection.indexes()).map((i) => i.key)));
let r = await chat(A, "w3p-A", "My preferred language is JavaScript. Just reply OK.");
let c = await counts("w3p-A");
show("fresh ID, successful first turn => 1 conversation + 2 messages", r.status === 200 && c.conv === 1 && c.msgs === 2, JSON.stringify(c));
const title1 = (await Conversation.findById("w3p-A").lean()).title;
r = await chat(A, "w3p-A", "Which language do I prefer?");
c = await counts("w3p-A");
const title2 = (await Conversation.findById("w3p-A").lean()).title;
show("second turn same ID => same metadata, 4 messages, history used", r.status === 200 && c.conv === 1 && c.msgs === 4 && /javascript/i.test(r.body.response), `${JSON.stringify(c)} reply: ${short(r.body.response)}`);
show("original title retained (first prompt, truncated to 100)", title1 === title2 && title1.startsWith("My preferred language"), `"${title2}"`);
r = await chat(A, "w3p-B", "Which language do I prefer?");
show("different ID => none of A's messages in context", r.status === 200 && !/javascript/i.test(r.body.response) || /(don't|do not|haven't|no information|not told)/i.test(r.body.response), short(r.body.response));
r = await j(A, "GET", "/conversations");
const mine = r.body.filter((x) => IDS.includes(x.id));
show("list conversations: titles correct, most recently updated first", r.status === 200 && mine.length === 2 && mine[0].id === "w3p-B" && mine[1].id === "w3p-A" && r.body[0].id === "w3p-B", JSON.stringify(mine.map((x) => ({ id: x.id, title: x.title.slice(0, 30) }))));
r = await j(A, "GET", "/conversations/w3p-A/messages");
show("read existing conversation: ordered messages (user/assistant alternating)", r.status === 200 && r.body.messages.length === 4 && r.body.messages.map((m) => m.role).join() === "user,assistant,user,assistant" && Object.keys(r.body.messages[0]).sort().join() === "content,role", r.body.messages.map((m) => `${m.role}:${short(m.content).slice(0, 30)}`).join(" | "));
r = await j(A, "GET", "/conversations/does-not-exist/messages"); show("unknown conversation => 404", r.status === 404);
r = await j(A, "GET", "/conversations/bad%20id/messages"); show("invalid id => 400", r.status === 400);
for (const [n, b] of [["missing conversationId", { prompt: "hi" }], ["blank prompt", { conversationId: "x", prompt: " " }], ["too-long id", { conversationId: "x".repeat(101), prompt: "hi" }]]) { r = await j(A, "POST", "/tutor/chat", b); show(`${n} => 400`, r.status === 400); }
// Provider failure => nothing written
r = await chat(P, "w3p-A", "this call will fail at the provider"); c = await counts("w3p-A");
show("provider failure => 502 and no new successful turn written (still 4 messages)", r.status === 502 && c.msgs === 4, JSON.stringify(c));
r = await chat(P, "w3p-NEW", "fails too"); show("provider failure on a new ID => 502 and no conversation created", r.status === 502 && (await Conversation.countDocuments({ _id: "w3p-NEW" })) === 0);
// Database unavailable => controlled 500
r = await chat(D, "w3p-A", "database is down"); show("database unavailable => controlled HTTP 500, no false success", r.status === 500 && !r.body.response, r.body.error);
r = await j(D, "GET", "/conversations"); show("database unavailable on list => 500", r.status === 500);
await mongoose.disconnect();
console.log("\n(w3p-A has 4 messages in MongoDB. Restart the main server and run api-run2.mjs)");
