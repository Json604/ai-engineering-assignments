// Seeds ONE synthetic goal for Week 2 / Assignment 01 (React: Hooks, Routing, Redux; deadline = today + 4 days).
import "dotenv/config";
import mongoose from "mongoose";
import StudyGoal from "../models/StudyGoal.js";

await mongoose.connect(process.env.MONGO_URI);
const deadline = new Date();
deadline.setUTCDate(deadline.getUTCDate() + 4);
deadline.setUTCHours(0, 0, 0, 0);
const goal = await StudyGoal.create({ subject: "React (Week2-01 demo)", topics: ["Hooks", "Routing", "Redux"], deadline, hoursPerDay: 1.5, proficiency: "Beginner" });
console.log(JSON.stringify({ goalId: String(goal._id), deadline: deadline.toISOString() }));
await mongoose.disconnect();
