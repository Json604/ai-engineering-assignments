import Rubric from "../models/Rubric.js";
import Submission from "../models/Submission.js";
import { isId, validationOr500, dbError } from "./common.js";
export async function createSubmission(req, res) {
  const { rubricId, projectName, summary, codeExcerpt } = req.body ?? {};
  if (!isId(rubricId)) return res.status(400).json({ error: "A valid rubricId is required" });
  try {
    if (!(await Rubric.exists({ _id: rubricId }))) return res.status(404).json({ error: "Rubric not found" });
    return res.status(201).json(await Submission.create({ rubricId, projectName, summary, codeExcerpt }));
  } catch (err) { return validationOr500(res, err); }
}
export async function listSubmissions(req, res) {
  try { return res.status(200).json(await Submission.find().populate("rubricId", "title").sort({ createdAt: -1 })); } catch (err) { return dbError(res, err); }
}
