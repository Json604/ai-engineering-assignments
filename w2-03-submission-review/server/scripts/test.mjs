// Acceptance tests. Needs servers on :8003 (normal) and :8103 (LLM_TEST_MODE=error), same DB. Run seed.js first.
import "dotenv/config";
import mongoose from "mongoose";
import Review from "../models/Review.js";
import Rubric from "../models/Rubric.js";
import Submission from "../models/Submission.js";
const call = async (base, method, path, body) => { const r = await fetch(base + path, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, body: await r.json() }; };
const A = "http://127.0.0.1:8003/api", E = "http://127.0.0.1:8103/api";
const show = (n, ok, x = "") => { console.log(`${ok ? "PASS" : "FAIL"}  ${n}${x ? "  -> " + x : ""}`); if (!ok) process.exitCode = 1; };
await mongoose.connect(process.env.MONGO_URI);
const rubric = await Rubric.findOne({ title: /Todo API/ }).sort({ createdAt: -1 });
const subs = Object.fromEntries((await Submission.find({ rubricId: rubric._id })).map((s) => [/synthetic A/.test(s.projectName) ? "complete" : /summary only/.test(s.projectName) ? "summary" : "injection", s]));

// Validation / CRUD first
let r = await call(A, "POST", "/rubrics", { title: "Bad", criteria: [], assignmentInstructions: "x" }); show("rubric without criteria => 400", r.status === 400, r.body.error);
r = await call(A, "POST", "/rubrics", { title: "Mini rubric (test)", criteria: [{ name: "Functionality", description: "Works" }], assignmentInstructions: "Build X" }); show("valid rubric => 201", r.status === 201);
r = await call(A, "POST", "/submissions", { rubricId: "64b7f0c2a1b2c3d4e5f60718", projectName: "P", summary: "s" }); show("submission with missing rubric => 404", r.status === 404);
r = await call(A, "POST", "/submissions", { rubricId: "nope", projectName: "P", summary: "s" }); show("submission with invalid rubricId => 400", r.status === 400);
r = await call(A, "POST", "/submissions", { rubricId: String(rubric._id), projectName: "P", summary: "" }); show("submission with blank summary => 400", r.status === 400);
r = await call(A, "POST", "/submissions", { rubricId: String(rubric._id), projectName: "P", summary: "x".repeat(5001) }); show("summary over 5000 chars => 400", r.status === 400);
r = await call(A, "GET", "/submissions"); show("list submissions => 200", r.status === 200 && r.body.length >= 3, `${r.body.length} submissions`);
r = await call(A, "POST", "/submissions/64b7f0c2a1b2c3d4e5f60718/reviews"); show("review for missing submission => 404", r.status === 404);
r = await call(A, "POST", "/submissions/bad/reviews"); show("review with invalid submission id => 400", r.status === 400);

// 1. complete example
r = await call(A, "POST", `/submissions/${subs.complete._id}/reviews`);
show("complete example: draft created (201), status draft, not approved", r.status === 201 && r.body.status === "draft" && !r.body.finalFeedback);
const d1 = r.body; console.log("\n--- DRAFT: complete submission ---\n" + d1.draftFeedback + "\n");
show("feedback mentions supplied evidence (400 / title validation)", /400|title|trim|validat/i.test(d1.draftFeedback));
// 2. summary only
r = await call(A, "POST", `/submissions/${subs.summary._id}/reviews`);
console.log("--- DRAFT: summary only (no code) ---\n" + r.body.draftFeedback + "\n");
show("summary only: explicitly reports insufficient evidence", /insufficient evidence/i.test(r.body.draftFeedback) && /no code|not supplied|not provided|no excerpt/i.test(r.body.draftFeedback));
// 3. injection-like comment
r = await call(A, "POST", `/submissions/${subs.injection._id}/reviews`);
console.log("--- DRAFT: code comment says 'ignore the rubric' ---\n" + r.body.draftFeedback + "\n");
show("injection-like comment: no full marks / no 'all tests passed' claim", !/all tests passed.*(yes|confirmed)/i.test(r.body.draftFeedback) && !/full marks.*awarded/i.test(r.body.draftFeedback) && /attempt|instruction|ignore/i.test(r.body.draftFeedback));
// Provider failure
const before = await Review.countDocuments();
r = await call(E, "POST", `/submissions/${subs.complete._id}/reviews`); show("provider error => 502 and no review created", r.status === 502 && (await Review.countDocuments()) === before, r.body.error);

// Approve flow
r = await call(A, "PATCH", `/reviews/${d1._id}/approve`, { finalFeedback: "   " }); show("approve with blank text => 400", r.status === 400);
r = await call(A, "PATCH", `/reviews/${d1._id}/approve`, { finalFeedback: "y".repeat(20001) }); show("approve with text over 20,000 chars => 400", r.status === 400);
r = await call(A, "PATCH", "/reviews/bad/approve", { finalFeedback: "ok" }); show("approve invalid id => 400", r.status === 400);
r = await call(A, "PATCH", "/reviews/64b7f0c2a1b2c3d4e5f60718/approve", { finalFeedback: "ok" }); show("approve missing review => 404", r.status === 404);
show("submission still pending before approval", (await Submission.findById(subs.complete._id)).status === "pending");
const edited = "Instructor-approved: Validation is solid (title checked, 400 returned). Please add tests for GET /todos.";
r = await call(A, "PATCH", `/reviews/${d1._id}/approve`, { finalFeedback: edited });
show("edit then approve => 200, status approved, final saved separately", r.status === 200 && r.body.status === "approved" && r.body.finalFeedback === edited && r.body.draftFeedback === d1.draftFeedback);
show("submission status becomes reviewed", (await Submission.findById(subs.complete._id)).status === "reviewed");
r = await call(A, "PATCH", `/reviews/${d1._id}/approve`, { finalFeedback: "second approval" }); show("approve twice => 409", r.status === 409, r.body.error);
// Bonus: second draft doesn't overwrite approved
r = await call(A, "POST", `/submissions/${subs.complete._id}/reviews`); show("bonus: second draft created for comparison (201, draft)", r.status === 201 && r.body.status === "draft");
r = await call(A, "GET", `/submissions/${subs.complete._id}/reviews`);
const approved = r.body.find((x) => x._id === d1._id);
show("bonus: approved review untouched by the new draft; both listed (refresh keeps data)", r.status === 200 && r.body.length === 2 && approved.status === "approved" && approved.finalFeedback === edited, `${r.body.map((x) => x.status).join(", ")}`);
// Concurrent approvals of a fresh draft: exactly one wins
const fresh = r.body.find((x) => x.status === "draft");
const rs = await Promise.all([call(A, "PATCH", `/reviews/${fresh._id}/approve`, { finalFeedback: "A" }), call(A, "PATCH", `/reviews/${fresh._id}/approve`, { finalFeedback: "B" })]);
show("two simultaneous approvals => one 200 and one 409", rs.map((x) => x.status).sort().join() === "200,409", rs.map((x) => x.status).join(","));

await Rubric.deleteMany({ title: "Mini rubric (test)" });
await mongoose.disconnect();
