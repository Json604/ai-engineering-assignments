import mongoose from "mongoose";
const schema = new mongoose.Schema(
  {
    profileId: { type: mongoose.Schema.Types.ObjectId, ref: "InterviewProfile", required: true, index: true },
    questionCount: { type: Number, required: true, min: 1, max: 10 },
    questionsText: { type: String, required: true, trim: true, minlength: 1, maxlength: 20000 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
export default mongoose.model("PracticeSet", schema);
