import mongoose from "mongoose";
const schema = new mongoose.Schema(
  {
    profileId: { type: mongoose.Schema.Types.ObjectId, ref: "InterviewProfile", required: true, index: true },
    question: { type: String, required: true, trim: true, maxlength: 1000 },
    answer: { type: String, required: true, trim: true, maxlength: 5000 },
    rubric: { type: String, enum: ["conceptual", "coding"], default: "conceptual" },
    feedback: { type: String, required: true, trim: true, minlength: 1, maxlength: 20000 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
export default mongoose.model("AnswerReview", schema);
