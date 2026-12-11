import { llm } from "./llm.service.js";
import { STUDY_PLANNER_SYSTEM_PROMPT, buildStudyPlannerPrompt } from "../prompts/GoalPrompt.js";

// Generation only: this function NEVER writes to the database (persistence is a separate, explicit step).
export async function generateStudyPlan(goal, days) {
  const messages = [
    { role: "system", content: STUDY_PLANNER_SYSTEM_PROMPT },
    { role: "user", content: buildStudyPlannerPrompt(goal, days) },
  ];
  const result = await llm.invoke(messages);
  const generatedPlan = (typeof result.text === "string" ? result.text : "").trim();
  if (!generatedPlan) throw new Error("AI returned an empty study plan");
  return generatedPlan;
}
