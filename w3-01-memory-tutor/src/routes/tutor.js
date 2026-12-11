import { Router } from "express";
import { TUTOR_SYSTEM_PROMPT } from "../prompts/tutor.prompt.js";
import { askTutor, ProviderError } from "../services/llm.service.js";
import { getHistory, appendTurn, clearConversation } from "../services/memory.service.js";
import { sharedHistory, resetSharedHistory } from "../services/arrayMemory.js";
import { isValidId, isValidPrompt } from "../utils/validate.js";

const router = Router();
const system = { role: "system", content: TUTOR_SYSTEM_PROMPT };
const badPrompt = (res) => res.status(400).json({ error: "prompt must be a non-blank string up to 2000 characters" });
const badId = (res) => res.status(400).json({ error: "conversationId must be 1-100 letters, digits, hyphens or underscores" });
const failed = (res, err) => err instanceof ProviderError ? res.status(502).json({ error: "The tutor could not answer right now. Please try again." }) : res.status(500).json({ error: "Server error" });

// STAGE 1: stateless. The model sees ONLY system + the current prompt.
router.post("/stateless", async (req, res) => {
  const { prompt } = req.body ?? {};
  if (!isValidPrompt(prompt)) return badPrompt(res);
  try { return res.status(200).json({ response: await askTutor("1-stateless", [system, { role: "user", content: prompt.trim() }]) }); } catch (err) { return failed(res, err); }
});

// STAGE 2: one global array (UNSAFE demo: shared by everybody, ignores conversationId).
router.post("/array-chat", async (req, res) => {
  const { prompt } = req.body ?? {};
  if (!isValidPrompt(prompt)) return badPrompt(res);
  const current = { role: "user", content: prompt.trim() };
  try {
    const response = await askTutor("2-global-array", [system, ...sharedHistory, current]);
    sharedHistory.push(current, { role: "assistant", content: response });
    return res.status(200).json({ response });
  } catch (err) { return failed(res, err); }
});
router.delete("/array-chat", (req, res) => { resetSharedHistory(); res.status(204).end(); });

// STAGE 3 (final): Map keyed by conversationId.
router.post("/chat", async (req, res) => {
  const { conversationId, prompt } = req.body ?? {};
  if (!isValidId(conversationId)) return badId(res);
  if (!isValidPrompt(prompt)) return badPrompt(res);
  const current = { role: "user", content: prompt.trim() };
  try {
    // system + matching history + current prompt, in chronological order. The current prompt is NOT in the stored history yet, so it appears exactly once.
    const response = await askTutor("3-map", [system, ...getHistory(conversationId), current], conversationId);
    appendTurn(conversationId, current.content, response); // stored only after success
    return res.status(200).json({ conversationId, response });
  } catch (err) { return failed(res, err); }
});

// Clear ONE conversation (idempotent: clearing an unknown/empty ID also returns 204).
router.delete("/conversations/:id", (req, res) => {
  if (!isValidId(req.params.id)) return badId(res);
  clearConversation(req.params.id);
  return res.status(204).end();
});

export default router;
