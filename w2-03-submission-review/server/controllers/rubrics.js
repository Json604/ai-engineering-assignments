import Rubric from "../models/Rubric.js";
import { validationOr500, dbError } from "./common.js";
export async function createRubric(req, res) {
  const { title, criteria, assignmentInstructions } = req.body ?? {};
  try { return res.status(201).json(await Rubric.create({ title, criteria, assignmentInstructions })); } catch (err) { return validationOr500(res, err); }
}
export async function listRubrics(req, res) {
  try { return res.status(200).json(await Rubric.find().sort({ createdAt: -1 })); } catch (err) { return dbError(res, err); }
}
