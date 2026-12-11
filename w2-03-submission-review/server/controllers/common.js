import mongoose from "mongoose";
export const isId = (v) => typeof v === "string" && mongoose.isValidObjectId(v);
export const dbError = (res, err) => { console.error("[db]", err.name, err.message); return res.status(500).json({ error: "Database error" }); };
export const validationOr500 = (res, err) =>
  err.name === "ValidationError" ? res.status(400).json({ error: Object.values(err.errors).map((e) => e.message).join("; ") }) : dbError(res, err);
