import "dotenv/config";
import { ChatGoogle } from "@langchain/google";

if (!process.env.GEMINI_API_KEY) {
  throw new Error("Missing GEMINI_API_KEY in .env");
}

export const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";

const realLlm = new ChatGoogle({
  model,
  apiKey: process.env.GEMINI_API_KEY,
  temperature: 0.2,
  maxOutputTokens: 5000,
});

// Test-only hook: LLM_TEST_MODE=empty|error simulates provider failures without calling Gemini,
// so the "empty answer / provider error => nothing saved" acceptance tests are repeatable.
export const llm = {
  async invoke(messages) {
    if (process.env.LLM_TEST_MODE === "empty") return { text: "" };
    if (process.env.LLM_TEST_MODE === "error") throw new Error("Simulated provider failure");
    return realLlm.invoke(messages);
  },
};

console.log("LangChain Gemini model initialized:", model);
