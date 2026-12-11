import "dotenv/config";
import { ChatGoogle } from "@langchain/google";

export class ProviderError extends Error {}

if (!process.env.GEMINI_API_KEY) throw new Error("Missing GEMINI_API_KEY in .env");

const model = new ChatGoogle({ model: process.env.GEMINI_MODEL || "gemini-2.5-flash", apiKey: process.env.GEMINI_API_KEY, temperature: 0.2, maxOutputTokens: 1500 });

const preview = (s) => (s.length > 48 ? s.slice(0, 48) + "..." : s).replace(/\s+/g, " ");

// messages: [{ role: "system" | "user" | "assistant", content }] in chronological order.
// Logs a sanitized trace (roles + short previews of SYNTHETIC test text; never credentials) so the model input at each stage can be compared.
export async function askTutor(stage, messages, conversationId = "-") {
  console.log(`[trace] stage=${stage} id=${conversationId} sends ${messages.length} message(s): ` + messages.map((m) => `${m.role}:"${preview(m.content)}"`).join(" | "));
  try {
    if (process.env.LLM_TEST_MODE === "error") throw new Error("Simulated provider failure");
    const result = process.env.LLM_TEST_MODE === "empty" ? { text: "" } : await model.invoke(messages);
    const text = (typeof result.text === "string" ? result.text : "").trim();
    if (!text) throw new Error("empty response");
    return text;
  } catch (err) {
    console.error(`[trace] stage=${stage} provider failure: ${err.message}`);
    throw new ProviderError(err.message);
  }
}
