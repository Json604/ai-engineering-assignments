import mongoose from "mongoose";
const criterion = new mongoose.Schema({ name: { type: String, required: true, trim: true, maxlength: 80 }, description: { type: String, required: true, trim: true, maxlength: 500 } }, { _id: false });
const schema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    criteria: { type: [criterion], validate: { validator: (a) => Array.isArray(a) && a.length > 0 && a.length <= 20, message: "criteria must contain 1 to 20 items" } },
    assignmentInstructions: { type: String, required: true, trim: true, maxlength: 5000 },
  },
  { timestamps: true }
);
export default mongoose.model("Rubric", schema);
