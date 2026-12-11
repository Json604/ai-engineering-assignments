import { Router } from "express";
import { TUTOR_SYSTEM_PROMPT } from "../prompts/tutor.prompt.js";
import { askTutor, ProviderError } from "../services/llm.service.js";
import { getHistory, saveTurn, listConversations, getConversationMessages } from "../services/history.service.js";
import { isValidId, isValidPrompt } from "../utils/validate.js";

export const tutorRouter = Router();
export const conversationsRouter = Router();
const system = { role: "system", content: TUTOR_SYSTEM_PROMPT };

// Provider failures (502) are kept distinct from database failures (500).
function fail(res, err, where) {
  if (err instanceof ProviderError) return res.status(502).json({ error: "The tutor could not answer right now. Please try again." });
  console.error(`[db] ${where} failed:`, err.name, err.message);
  return res.status(500).json({ error: "Database error. Nothing was saved." });
}

tutorRouter.post("/chat", async (req, res) => {
  const { conversationId, prompt } = req.body ?? {};
  if (!isValidId(conversationId)) return res.status(400).json({ error: "conversationId must be 1-100 letters, digits, hyphens or underscores" });
  if (!isValidPrompt(prompt)) return res.status(400).json({ error: "prompt must be a non-blank string up to 2000 characters" });
  const userContent = prompt.trim();
  const userAt = new Date();
  let history;
  try { history = await getHistory(conversationId); } catch (err) { return fail(res, err, "read history"); }
  let response;
  try { response = await askTutor("db-history", [system, ...history, { role: "user", content: userContent }], conversationId); } catch (err) { return fail(res, err, "model"); }
  try { await saveTurn(conversationId, userContent, response, userAt); } catch (err) { return fail(res, err, "save turn"); }
  return res.status(200).json({ conversationId, response });
});

// No model invocation in the two GET routes.
conversationsRouter.get("/", async (req, res) => {
  try { return res.status(200).json(await listConversations()); } catch (err) { return fail(res, err, "list"); }
});
conversationsRouter.get("/:id/messages", async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ error: "Invalid conversation id" });
  try {
    const result = await getConversationMessages(req.params.id);
    return result ? res.status(200).json(result) : res.status(404).json({ error: "Conversation not found" });
  } catch (err) { return fail(res, err, "read messages"); }
});
