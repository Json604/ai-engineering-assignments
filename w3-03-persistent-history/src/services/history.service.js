import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";

// Only the matching conversation's messages, lean + projected to role/content, oldest first (createdAt, then _id).
export async function getHistory(conversationId) {
  const docs = await Message.find({ conversationId }, { role: 1, content: 1, _id: 0 }).sort({ createdAt: 1, _id: 1 }).lean();
  return docs.map(({ role, content }) => ({ role, content }));
}

// Called only AFTER a successful, non-empty model response; awaited before the HTTP success is sent.
// Not atomic (no transaction): the metadata upsert happens first, then both messages are inserted together.
// If a write fails midway the API returns 500 (never a false success); the worst case is metadata for a conversation whose last turn is missing.
export async function saveTurn(conversationId, userContent, assistantContent, userAt) {
  const now = new Date();
  await Conversation.updateOne(
    { _id: conversationId },
    { $setOnInsert: { title: userContent.slice(0, 100), createdAt: userAt }, $set: { updatedAt: now } }, // title is set only on the first turn and never changed later
    { upsert: true }
  );
  await Message.insertMany([
    { conversationId, role: "user", content: userContent, createdAt: userAt, updatedAt: userAt },
    { conversationId, role: "assistant", content: assistantContent, createdAt: now, updatedAt: now },
  ], { ordered: true });
}

export const listConversations = async () =>
  (await Conversation.find({}, { title: 1, updatedAt: 1 }).sort({ updatedAt: -1, _id: 1 }).lean()).map((c) => ({ id: c._id, title: c.title, updatedAt: c.updatedAt }));

export async function getConversationMessages(conversationId) {
  if (!(await Conversation.exists({ _id: conversationId }))) return null; // -> 404
  return { conversationId, messages: await getHistory(conversationId) };
}
