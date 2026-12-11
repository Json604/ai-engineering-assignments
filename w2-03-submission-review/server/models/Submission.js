import mongoose from "mongoose";
const schema = new mongoose.Schema(
  {
    rubricId: { type: mongoose.Schema.Types.ObjectId, ref: "Rubric", required: true, index: true },
    projectName: { type: String, required: true, trim: true, maxlength: 120 },
    summary: { type: String, required: true, trim: true, maxlength: 5000 },
    codeExcerpt: { type: String, trim: true, maxlength: 8000, default: "" }, // optional: a summary-only submission is allowed
    status: { type: String, enum: ["pending", "reviewed"], default: "pending" },
  },
  { timestamps: true }
);
export default mongoose.model("Submission", schema);
