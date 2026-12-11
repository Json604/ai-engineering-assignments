// Run AFTER restarting the server: Map memory lives in RAM, so earlier conversations must be gone.
const A = "http://127.0.0.1:8004/api/tutor";
const r = await fetch(A + "/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ conversationId: "restart-A", prompt: "Which language do I prefer?" }) });
const body = await r.json();
const forgot = !/javascript/i.test(body.response) || /(don't|do not|haven't|no information|not sure|cannot)/i.test(body.response);
console.log(`${forgot ? "PASS" : "FAIL"}  after server restart, conversation 'restart-A' is gone (in-memory history lost)  -> ${body.response.replace(/\s+/g, " ").slice(0, 120)}`);
if (!forgot) process.exitCode = 1;
