import mongoose from "mongoose";
const schema = new mongoose.Schema(
  {
    role: { type: String, required: true, trim: true, maxlength: 100 },
    experienceLevel: { type: String, required: true, enum: ["Beginner", "Intermediate", "Advanced"] },
    topics: {
      type: [{ type: String, trim: true, maxlength: 60 }],
      validate: { validator: (a) => Array.isArray(a) && a.length > 0 && a.every((t) => typeof t === "string" && t.trim().length > 0), message: "topics must be a non-empty array of non-blank strings" },
    },
  },
  { timestamps: true }
);
export default mongoose.model("InterviewProfile", schema);
