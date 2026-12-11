import "dotenv/config";
import express from "express";
import { z } from "zod";
import { ChatGoogle } from "@langchain/google";
import { tool } from "@langchain/core/tools";
import { createAgent } from "langchain";

const PORT = process.env.PORT || 3004;

if (!process.env.GEMINI_API_KEY || !process.env.GEMINI_MODEL) {
  console.error("Missing GEMINI_API_KEY or GEMINI_MODEL in environment (.env).");
  process.exit(1);
}

// ---- Fictional university data (kept separate from user input; NOT pasted into the prompt) ----
const universityInformation = [
  { topic: "attendance", information: "Students must maintain a minimum attendance of 75%." },
  { topic: "examination", information: "End-term examinations begin on December 15." },
  { topic: "fees", information: "The semester fee payment deadline is December 5." },
  { topic: "library", information: "The library is open from 8 AM to 10 PM." },
  { topic: "assignments", information: "Late submissions carry a penalty of 10% per day." },
  { topic: "scholarship", information: "Students with a CGPA above 9 are eligible to apply for a merit scholarship." },
];

// ---- Plain JavaScript lookup (testable without AI) ----
// Normalises case/extra spaces. Matches the topic exactly, or lets the model pass a close word
// (e.g. "exam", "exams", "fee") via a small alias map.
const ALIASES = { exam: "examination", exams: "examination", examinations: "examination", fee: "fees", assignment: "assignments", scholarships: "scholarship", "library hours": "library" };

export function lookupUniversityInformation(topic) {
  const key = String(topic).trim().toLowerCase().replace(/\s+/g, " ");
  const canonical = ALIASES[key] ?? key;
  const found = universityInformation.find((item) => item.topic === canonical);
  if (!found) {
    return `NOT_FOUND: no university information is stored for the topic "${key}". Available topics: ${universityInformation.map((i) => i.topic).join(", ")}.`;
  }
  return found.information;
}

// ---- LangChain tool (name/description are what the LLM sees; schema validates the input) ----
const getUniversityInformation = tool(
  async ({ topic }) => {
    console.log(`[tool] get_university_information called with topic="${topic}"`);
    const result = lookupUniversityInformation(topic);
    console.log(`[tool] -> ${result}`);
    return result;
  },
  {
    name: "get_university_information",
    description:
      "Look up official university information for ONE topic. Valid topics: attendance, examination, fees, library, assignments, scholarship. Call once per topic; call it several times if the question covers several topics.",
    schema: z.object({
      topic: z.string().describe("One topic keyword, e.g. 'attendance', 'examination', 'fees', 'library', 'assignments', 'scholarship'."),
    }),
  }
);

export { getUniversityInformation };

const llm = new ChatGoogle({ model: process.env.GEMINI_MODEL, apiKey: process.env.GEMINI_API_KEY, temperature: 0.1 });

const SYSTEM_PROMPT = `You are a university helpdesk assistant.
- Every university-specific fact (deadlines, hours, percentages, penalties, eligibility) MUST come from the get_university_information tool. Never answer such facts from memory.
- The known topics are: attendance, examination, fees, library, assignments, scholarship. If a question covers several topics, call the tool once per topic.
- If the tool says NOT_FOUND, say plainly that the information is not available and suggest contacting the university administration. Do not guess policies, passwords, consequences or guarantees.
- Do not invent consequences (e.g. what happens when attendance is low) that the tool did not state. Say who to contact instead.
- Eligibility is not a guarantee: say "eligible to apply", never "guaranteed", unless the tool says so.
- Keep answers short and friendly.`;

const agent = createAgent({ model: llm, tools: [getUniversityInformation], systemPrompt: SYSTEM_PROMPT });

const contentToText = (c) =>
  typeof c === "string" ? c.trim() : Array.isArray(c) ? c.map((p) => (typeof p === "string" ? p : p?.text ?? "")).join("").trim() : "";

const app = express();
app.use(express.json());

app.post("/helpdesk/chat", async (req, res) => {
  const { prompt } = req.body ?? {};
  if (typeof prompt !== "string" || prompt.trim().length === 0) {
    return res.status(400).json({ error: "prompt must be a non-empty string" });
  }
  try {
    const result = await agent.invoke({ messages: [{ role: "user", content: prompt.trim() }] });
    const calls = result.messages.filter((m) => m.tool_calls?.length).flatMap((m) => m.tool_calls);
    console.log(`[trace] prompt="${prompt.trim()}" -> ${calls.length} tool call(s): ${calls.map((c) => c.args.topic).join(", ") || "none"}`);
    const text = contentToText(result.messages.at(-1)?.content);
    if (!text) throw new Error("empty final answer");
    return res.status(200).json({ response: text });
  } catch (err) {
    console.error("Helpdesk agent failed:", err?.message ?? err);
    return res.status(502).json({ error: "Could not answer right now. Please try again." });
  }
});

// Only start the server when run directly (lets test-tool.js import the lookup).
if (import.meta.url === `file://${process.argv[1]}`) {
  app.listen(PORT, () => console.log(`University helpdesk listening on http://localhost:${PORT}`));
}
