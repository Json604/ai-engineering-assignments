import crypto from "node:crypto";
import mongoose from "mongoose";
import StudyGoal from "../models/StudyGoal.js";
import StudyPlan from "../models/StudyPlan.js";
import { generateStudyPlan } from "../services/planner.service.js";
import { validateWindow } from "../utils/dates.js";

const MAX_PLAN_TEXT = 50000; // same limit as the StudyPlan model

const isValidId = (id) => typeof id === "string" && mongoose.isValidObjectId(id);

// POST /api/plans/preview  { goalId }  -> 200 preview. Never creates a StudyPlan.
export async function previewPlan(req, res) {
  const { goalId } = req.body ?? {};
  if (!isValidId(goalId)) return res.status(400).json({ error: "A valid goalId is required" });

  let goal;
  try {
    goal = await StudyGoal.findById(goalId); // hours/deadline always come from the database, never from the client
  } catch (err) {
    console.error("DB error (preview):", err.name);
    return res.status(500).json({ error: "Database error" });
  }
  if (!goal) return res.status(404).json({ error: "Study goal not found" });

  const window = validateWindow(goal); // checked BEFORE any model call
  if (!window.ok) return res.status(400).json({ error: window.error });

  try {
    const generatedPlan = await generateStudyPlan(goal, window.days);
    return res.status(200).json({
      goalId: String(goal._id),
      days: window.days,
      availableHours: window.availableHours,
      goalVersion: goal.updatedAt.toISOString(),
      generatedPlan,
    });
  } catch (err) {
    console.error("Provider failure (preview):", err.message);
    return res.status(502).json({ error: "The AI service could not produce a plan. Please try again." });
  }
}

// POST /api/plans/confirm { goalId, goalVersion, generatedPlan } -> 201 saved plan. Does NOT call Gemini.
export async function confirmPlan(req, res) {
  const { goalId, goalVersion, generatedPlan } = req.body ?? {};
  if (!isValidId(goalId)) return res.status(400).json({ error: "A valid goalId is required" });
  if (typeof goalVersion !== "string" || Number.isNaN(Date.parse(goalVersion))) {
    return res.status(400).json({ error: "goalVersion (from the preview) is required" });
  }
  if (typeof generatedPlan !== "string" || !generatedPlan.trim()) {
    return res.status(400).json({ error: "generatedPlan must not be blank" });
  }
  if (generatedPlan.length > MAX_PLAN_TEXT) {
    return res.status(400).json({ error: `generatedPlan must be at most ${MAX_PLAN_TEXT} characters` });
  }

  try {
    const goal = await StudyGoal.findById(goalId);
    if (!goal) return res.status(404).json({ error: "Study goal not found" });

    // Revalidate the date window at confirmation time too.
    const window = validateWindow(goal);
    if (!window.ok) return res.status(400).json({ error: window.error });

    // Stale preview: the goal was edited after the preview was produced.
    if (goal.updatedAt.toISOString() !== new Date(goalVersion).toISOString()) {
      return res.status(409).json({ error: "The goal changed after this preview. Please generate a fresh preview." });
    }

    // Bonus: idempotency. The same approved preview can only be confirmed once.
    const confirmationKey = crypto.createHash("sha256").update(`${goal._id}|${goalVersion}|${generatedPlan.trim()}`).digest("hex");
    if (await StudyPlan.exists({ confirmationKey })) {
      return res.status(409).json({ error: "This preview was already confirmed (duplicate confirmation ignored)." });
    }

    const plan = await StudyPlan.create({
      goalId: goal._id,
      title: `AI Study Plan: ${goal.subject}`.slice(0, 120),
      generatedPlan: generatedPlan.trim(), // student-approved, editable draft
      source: "ai",
      tasks: [],
      confirmationKey,
    });
    return res.status(201).json(plan);
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: "This preview was already confirmed (duplicate confirmation ignored)." });
    console.error("DB error (confirm):", err.name);
    return res.status(500).json({ error: "Database error" });
  }
}
