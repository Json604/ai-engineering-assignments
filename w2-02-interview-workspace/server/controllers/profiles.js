import mongoose from "mongoose";
import InterviewProfile from "../models/InterviewProfile.js";
import AnswerReview from "../models/AnswerReview.js";
import PracticeSet from "../models/PracticeSet.js";

export const isId = (v) => typeof v === "string" && mongoose.isValidObjectId(v);

const dbError = (res, err) => { console.error("[db]", err.name, err.message); return res.status(500).json({ error: "Database error" }); };

export async function createProfile(req, res) {
  const { role, experienceLevel, topics } = req.body ?? {};
  try {
    const profile = await InterviewProfile.create({ role, experienceLevel, topics });
    return res.status(201).json(profile);
  } catch (err) {
    if (err.name === "ValidationError") return res.status(400).json({ error: Object.values(err.errors).map((e) => e.message).join("; ") });
    return dbError(res, err);
  }
}

export async function listProfiles(req, res) {
  try { return res.status(200).json(await InterviewProfile.find().sort({ createdAt: -1 })); } catch (err) { return dbError(res, err); }
}

export async function listReviews(req, res) {
  if (!isId(req.params.id)) return res.status(400).json({ error: "Invalid profile id" });
  try {
    if (!(await InterviewProfile.exists({ _id: req.params.id }))) return res.status(404).json({ error: "Profile not found" });
    return res.status(200).json(await AnswerReview.find({ profileId: req.params.id }).sort({ createdAt: -1 }));
  } catch (err) { return dbError(res, err); }
}

export async function listPracticeSets(req, res) {
  if (!isId(req.params.id)) return res.status(400).json({ error: "Invalid profile id" });
  try {
    if (!(await InterviewProfile.exists({ _id: req.params.id }))) return res.status(404).json({ error: "Profile not found" });
    return res.status(200).json(await PracticeSet.find({ profileId: req.params.id }).sort({ createdAt: -1 }));
  } catch (err) { return dbError(res, err); }
}
