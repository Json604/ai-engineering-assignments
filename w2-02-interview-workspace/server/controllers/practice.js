import InterviewProfile from "../models/InterviewProfile.js";
import PracticeSet from "../models/PracticeSet.js";
import AnswerReview from "../models/AnswerReview.js";
import { INTERVIEWER_SYSTEM_PROMPT, buildInterviewerPrompt } from "../prompts/interviewer.prompt.js";
import { evaluatorSystemPrompt, buildEvaluatorPrompt, RUBRIC_NAMES } from "../prompts/evaluator.prompt.js";
import { askModel, ProviderError } from "../services/ai.service.js";
import { isId } from "./profiles.js";

const dbError = (res, err) => { console.error("[db]", err.name, err.message); return res.status(500).json({ error: "Database error" }); };
const providerError = (res) => res.status(502).json({ error: "The AI service could not produce a response. Nothing was saved. Please try again." });

export async function generatePractice(req, res) {
  const { profileId, questionCount } = req.body ?? {};
  // Validate everything BEFORE loading data or calling the model.
  if (!isId(profileId)) return res.status(400).json({ error: "A valid profileId is required" });
  if (!Number.isInteger(questionCount) || questionCount < 1 || questionCount > 10) return res.status(400).json({ error: "questionCount must be a whole number from 1 to 10" });
  try {
    const profile = await InterviewProfile.findById(profileId); // saved profile is the source of truth
    if (!profile) return res.status(404).json({ error: "Profile not found" });
    const questionsText = await askModel(INTERVIEWER_SYSTEM_PROMPT, buildInterviewerPrompt(profile, questionCount));
    const set = await PracticeSet.create({ profileId: profile._id, questionCount, questionsText }); // saved only after a non-empty answer
    return res.status(201).json(set);
  } catch (err) {
    if (err instanceof ProviderError) return providerError(res);
    return dbError(res, err);
  }
}

export async function reviewAnswer(req, res) {
  const { profileId, question, answer, rubric = "conceptual" } = req.body ?? {};
  if (!isId(profileId)) return res.status(400).json({ error: "A valid profileId is required" });
  if (typeof question !== "string" || !question.trim() || question.length > 1000) return res.status(400).json({ error: "question must be a non-blank string up to 1000 characters" });
  if (typeof answer !== "string" || !answer.trim() || answer.length > 5000) return res.status(400).json({ error: "answer must be a non-blank string up to 5000 characters" });
  if (!RUBRIC_NAMES.includes(rubric)) return res.status(400).json({ error: `rubric must be one of: ${RUBRIC_NAMES.join(", ")}` });
  try {
    const profile = await InterviewProfile.findById(profileId);
    if (!profile) return res.status(404).json({ error: "Profile not found" });
    const feedback = await askModel(evaluatorSystemPrompt(rubric), buildEvaluatorPrompt(profile, question.trim(), answer.trim()));
    const review = await AnswerReview.create({ profileId: profile._id, question: question.trim(), answer: answer.trim(), rubric, feedback });
    return res.status(201).json(review);
  } catch (err) {
    if (err instanceof ProviderError) return providerError(res);
    return dbError(res, err);
  }
}
