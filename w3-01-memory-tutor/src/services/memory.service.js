// FINAL stage: per-conversation memory in a Map keyed by conversation ID. Lives in RAM only.
const conversations = new Map(); // id -> [{ role, content }, ...]

export function getHistory(id) {
  return [...(conversations.get(id) ?? [])]; // copy, so callers cannot mutate stored history by accident
}
export function hasConversation(id) { return conversations.has(id); }
// Called ONLY after a successful, non-empty model response.
export function appendTurn(id, userContent, assistantContent) {
  const history = conversations.get(id) ?? [];
  history.push({ role: "user", content: userContent }, { role: "assistant", content: assistantContent });
  conversations.set(id, history);
}
export function clearConversation(id) { return conversations.delete(id); }
export function conversationCount() { return conversations.size; }
