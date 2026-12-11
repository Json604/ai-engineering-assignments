import mongoose from "mongoose";
const schema = new mongoose.Schema(
  { conversationId: { type: String, required: true }, role: { type: String, enum: ["user", "assistant"], required: true }, content: { type: String, required: true } },
  { timestamps: true, versionKey: false }
);
// Compound index for "all messages of one conversation in chronological order"; _id is the deterministic tie-breaker.
schema.index({ conversationId: 1, createdAt: 1, _id: 1 });
export default mongoose.model("Message", schema);
