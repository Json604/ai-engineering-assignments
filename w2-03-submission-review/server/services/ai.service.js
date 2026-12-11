import { ChatGoogle } from "@langchain/google";

export class ProviderError extends Error {}

const llm = new ChatGoogle({ model: process.env.GEMINI_MODEL || "gemini-2.5-flash", apiKey: process.env.GEMINI_API_KEY, temperature: 0.3, maxOutputTokens: 4000 });

// Reusable invocation layer: returns ONLY the final text, never raw provider metadata.
// Each call is stateless: the caller passes everything the model needs.
export async function askModel(systemPrompt, userPrompt) {
  try {
    if (process.env.LLM_TEST_MODE === "error") throw new Error("Simulated provider failure");
    const result = process.env.LLM_TEST_MODE === "empty" ? { text: "" } : await llm.invoke([{ role: "system", content: systemPrompt }, { role: "user", content: userPrompt }]);
    const text = (typeof result.text === "string" ? result.text : "").trim();
    if (!text) throw new Error("empty response");
    return text;
  } catch (err) {
    console.error("[ai] provider failure:", err.message);
    throw new ProviderError(err.message);
  }
}
