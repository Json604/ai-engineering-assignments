import mongoose from "mongoose";
// _id is the conversation ID string chosen by the client (compatible with Message.conversationId). A string reference, NOT an enforced foreign key.
const schema = new mongoose.Schema({ _id: { type: String, required: true }, title: { type: String, required: true, maxlength: 100 }, createdAt: { type: Date, required: true }, updatedAt: { type: Date, required: true } }, { versionKey: false });
schema.index({ updatedAt: -1 });
export default mongoose.model("Conversation", schema);
