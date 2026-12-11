import mongoose from "mongoose";
const schema = new mongoose.Schema(
  {
    submissionId: { type: mongoose.Schema.Types.ObjectId, ref: "Submission", required: true, index: true },
    draftFeedback: { type: String, required: true, trim: true, minlength: 1, maxlength: 20000 }, // AI suggestion (never edited)
    finalFeedback: { type: String, trim: true, maxlength: 20000 },                              // instructor text, only after approval
    status: { type: String, enum: ["draft", "approved"], default: "draft" },
    approvedAt: { type: Date },
  },
  { timestamps: true }
);
export default mongoose.model("Review", schema);
