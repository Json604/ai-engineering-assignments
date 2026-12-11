import Rubric from "../models/Rubric.js";
import Submission from "../models/Submission.js";
import Review from "../models/Review.js";
import { REVIEWER_SYSTEM_PROMPT, buildReviewerPrompt } from "../prompts/reviewer.prompt.js";
import { askModel, ProviderError } from "../services/ai.service.js";
import { isId, dbError } from "./common.js";

// POST /api/submissions/:id/reviews -> generate and save a DRAFT (never approved automatically).
// Calling it again creates another draft for comparison (bonus); it never touches an approved review.
export async function generateDraft(req, res) {
  if (!isId(req.params.id)) return res.status(400).json({ error: "Invalid submission id" });
  try {
    const submission = await Submission.findById(req.params.id);
    if (!submission) return res.status(404).json({ error: "Submission not found" });
    const rubric = await Rubric.findById(submission.rubricId);
    if (!rubric) return res.status(404).json({ error: "Rubric for this submission not found" });
    const draftFeedback = await askModel(REVIEWER_SYSTEM_PROMPT, buildReviewerPrompt(rubric, submission));
    const review = await Review.create({ submissionId: submission._id, draftFeedback, status: "draft" }); // saved only after a non-empty answer
    return res.status(201).json(review);
  } catch (err) {
    if (err instanceof ProviderError) return res.status(502).json({ error: "The AI service could not produce a draft. No review was created. Please try again." });
    return dbError(res, err);
  }
}

export async function listReviews(req, res) {
  if (!isId(req.params.id)) return res.status(400).json({ error: "Invalid submission id" });
  try {
    if (!(await Submission.exists({ _id: req.params.id }))) return res.status(404).json({ error: "Submission not found" });
    return res.status(200).json(await Review.find({ submissionId: req.params.id }).sort({ createdAt: -1 }));
  } catch (err) { return dbError(res, err); }
}

// PATCH /api/reviews/:id/approve { finalFeedback } -> explicit instructor action.
export async function approveReview(req, res) {
  if (!isId(req.params.id)) return res.status(400).json({ error: "Invalid review id" });
  const { finalFeedback } = req.body ?? {};
  if (typeof finalFeedback !== "string" || !finalFeedback.trim()) return res.status(400).json({ error: "finalFeedback must not be blank" });
  if (finalFeedback.length > 20000) return res.status(400).json({ error: "finalFeedback must be at most 20000 characters" });
  try {
    // Atomic state transition: only a DRAFT can become approved, so two simultaneous approvals cannot both succeed.
    const review = await Review.findOneAndUpdate(
      { _id: req.params.id, status: "draft" },
      { finalFeedback: finalFeedback.trim(), status: "approved", approvedAt: new Date() },
      { new: true, runValidators: true }
    );
    if (!review) {
      return (await Review.exists({ _id: req.params.id }))
        ? res.status(409).json({ error: "This review is already approved" })
        : res.status(404).json({ error: "Review not found" });
    }
    await Submission.findByIdAndUpdate(review.submissionId, { status: "reviewed" });
    return res.status(200).json(review);
  } catch (err) { return dbError(res, err); }
}
