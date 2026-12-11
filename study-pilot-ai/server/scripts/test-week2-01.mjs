// Acceptance tests for preview/confirm. Needs: server on :8001 (normal) and :8101 (started with LLM_TEST_MODE=empty), same DB.
import "dotenv/config";
import assert from "node:assert";
import mongoose from "mongoose";
import StudyGoal from "../models/StudyGoal.js";
import StudyPlan from "../models/StudyPlan.js";
import { inclusiveDays } from "../utils/dates.js";

const API = "http://127.0.0.1:8001/api";
const API_EMPTY = "http://127.0.0.1:8101/api";
const post = async (base, path, body) => { const r = await fetch(base + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); return { status: r.status, body: await r.json() }; };
const line = (name, ok, extra = "") => console.log(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? "  -> " + extra : ""}`);

await mongoose.connect(process.env.MONGO_URI);
const mk = async (daysAhead, subject) => { const d = new Date(); d.setUTCDate(d.getUTCDate() + daysAhead); d.setUTCHours(0, 0, 0, 0); return StudyGoal.create({ subject, topics: ["Hooks", "Routing", "Redux"], deadline: d, hoursPerDay: 1.5, proficiency: "Beginner" }); };
const plans = (goalId) => StudyPlan.countDocuments({ goalId });

// Pure date maths (no AI)
assert.equal(inclusiveDays(new Date(), new Date()), 1);
line("date maths: deadline today = 1 day", true);

// 1. four days after today, 1.5 h/day
const g1 = await mk(4, "React W2-01 main");
let r = await post(API, "/plans/preview", { goalId: String(g1._id) });
line("preview: 4 days ahead => 5 days, 7.5 h", r.status === 200 && r.body.days === 5 && r.body.availableHours === 7.5, `HTTP ${r.status} days=${r.body.days} availableHours=${r.body.availableHours}`);
assert.equal(r.status, 200); const preview = r.body;
console.log("      plan excerpt:", preview.generatedPlan.slice(0, 160).replace(/\n/g, " | "));
// 2. preview + regenerate create nothing
r = await post(API, "/plans/preview", { goalId: String(g1._id) });
line("preview/regenerate create no StudyPlan documents", r.status === 200 && (await plans(g1._id)) === 0, `plans in DB = ${await plans(g1._id)}`);
// 3. confirm
r = await post(API, "/plans/confirm", { goalId: String(g1._id), goalVersion: preview.goalVersion, generatedPlan: preview.generatedPlan });
line("confirm saves exactly one ai plan with the right goalId", r.status === 201 && r.body.source === "ai" && String(r.body.goalId) === String(g1._id) && (await plans(g1._id)) === 1, `HTTP ${r.status}, plans in DB = ${await plans(g1._id)}`);
// 3b. bonus: duplicate confirmation
r = await post(API, "/plans/confirm", { goalId: String(g1._id), goalVersion: preview.goalVersion, generatedPlan: preview.generatedPlan });
line("bonus: duplicate confirm => 409, still one plan", r.status === 409 && (await plans(g1._id)) === 1, `HTTP ${r.status}`);
// 4. goal edited after preview => 409
const g2 = await mk(3, "React W2-01 stale");
const p2 = (await post(API, "/plans/preview", { goalId: String(g2._id) })).body;
await new Promise((s) => setTimeout(s, 20));
await StudyGoal.findByIdAndUpdate(g2._id, { hoursPerDay: 3 });
r = await post(API, "/plans/confirm", { goalId: String(g2._id), goalVersion: p2.goalVersion, generatedPlan: p2.generatedPlan });
line("goal edited after preview => 409, nothing saved", r.status === 409 && (await plans(g2._id)) === 0, `HTTP ${r.status}: ${r.body.error}`);
// 5. deadline today => 1 day plan
const g3 = await mk(0, "React W2-01 today");
r = await post(API, "/plans/preview", { goalId: String(g3._id) });
line("deadline today => one-day plan", r.status === 200 && r.body.days === 1 && r.body.availableHours === 1.5, `days=${r.body.days} hours=${r.body.availableHours}`);
// 6. past / >30 days => 400 and no model call (the server would log a model call; here we just check 400)
const gp = await mk(-2, "React W2-01 past"); const gl = await mk(45, "React W2-01 far");
r = await post(API, "/plans/preview", { goalId: String(gp._id) });
line("past deadline => 400", r.status === 400, r.body.error);
r = await post(API, "/plans/preview", { goalId: String(gl._id) });
line("deadline > 30 days => 400", r.status === 400, r.body.error);
// 7. invalid / unknown id
r = await post(API, "/plans/preview", { goalId: "not-an-id" });
line("invalid id => 400", r.status === 400, r.body.error);
r = await post(API, "/plans/preview", { goalId: "64b7f0c2a1b2c3d4e5f60718" });
line("unknown id => 404", r.status === 404, r.body.error);
// 8. blank / too long text
r = await post(API, "/plans/confirm", { goalId: String(g1._id), goalVersion: preview.goalVersion, generatedPlan: "   " });
line("blank approved text => 400", r.status === 400, r.body.error);
r = await post(API, "/plans/confirm", { goalId: String(g1._id), goalVersion: preview.goalVersion, generatedPlan: "x".repeat(50001) });
line("text over 50,000 chars => 400", r.status === 400, r.body.error);
// 9. empty model answer => 502, nothing saved
r = await post(API_EMPTY, "/plans/preview", { goalId: String(g3._id) });
line("empty model answer => 502; no plan created", r.status === 502 && (await plans(g3._id)) === 0, `HTTP ${r.status}`);

await StudyGoal.deleteMany({ subject: /^React W2-01/ }); await StudyPlan.deleteMany({ title: /React W2-01/ });
console.log("\nCleaned up test goals/plans (the demo seed goal is kept).");
await mongoose.disconnect();
