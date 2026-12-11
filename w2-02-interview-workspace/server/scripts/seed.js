// Seeds two synthetic profiles (Beginner vs Advanced) so difficulty differences can be compared.
import "dotenv/config";
import mongoose from "mongoose";
import InterviewProfile from "../models/InterviewProfile.js";
await mongoose.connect(process.env.MONGO_URI);
await InterviewProfile.deleteMany({ role: /\(seed\)$/ });
const docs = await InterviewProfile.create([
  { role: "Frontend Developer (seed)", experienceLevel: "Beginner", topics: ["JavaScript", "HTML", "CSS"] },
  { role: "Frontend Developer (seed)", experienceLevel: "Advanced", topics: ["JavaScript", "React", "browser APIs"] },
]);
console.log(JSON.stringify(docs.map((d) => ({ id: String(d._id), role: d.role, level: d.experienceLevel, topics: d.topics }))));
await mongoose.disconnect();
