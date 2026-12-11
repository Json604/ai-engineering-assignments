import React, { useEffect, useState } from "react";
import { api } from "../api.js";
import { ProfilePicker } from "../App.jsx";

export default function Practice(props) {
  const { selectedId, reload } = props;
  const [count, setCount] = useState(5);
  const [set, setSet] = useState(null);
  const [genBusy, setGenBusy] = useState(false);
  const [genError, setGenError] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [rubric, setRubric] = useState("conceptual");
  const [review, setReview] = useState(null);
  const [revBusy, setRevBusy] = useState(false);
  const [revError, setRevError] = useState("");

  useEffect(() => { setSet(null); setReview(null); setGenError(""); setRevError(""); }, [selectedId]);

  async function generate() {
    if (genBusy) return;
    setGenBusy(true); setGenError("");
    try { setSet(await api("/practice/generate", "POST", { profileId: selectedId, questionCount: Number(count) })); }
    catch (e) { setGenError(e.message); } finally { setGenBusy(false); }
  }
  async function submitReview(e) {
    e.preventDefault();
    if (revBusy) return;
    setRevBusy(true); setRevError(""); setReview(null);
    try { setReview(await api("/practice/review", "POST", { profileId: selectedId, question, answer, rubric })); setAnswer(""); await reload(); }
    catch (err) { setRevError(err.message); } finally { setRevBusy(false); }
  }

  return (
    <>
      <section className="panel">
        <ProfilePicker {...props} />
        <h2>Generate practice questions</h2>
        <label>How many questions (1–10)<input type="number" min="1" max="10" value={count} onChange={(e) => setCount(e.target.value)} /></label>
        <button className="primary" disabled={!selectedId || genBusy} onClick={generate}>{genBusy ? "Generating…" : "Generate questions"}</button>
        {genError && <div role="alert" className="error">{genError}</div>}
        {set && <pre aria-label="Generated questions">{set.questionsText}</pre>}
      </section>
      <section className="panel">
        <h2>Get feedback on an answer</h2>
        <form onSubmit={submitReview}>
          <label>Question<input required value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Explain closures in JavaScript" /></label>
          <label>Your answer<textarea required rows={6} value={answer} onChange={(e) => setAnswer(e.target.value)} /></label>
          <label>Rubric
            <select value={rubric} onChange={(e) => setRubric(e.target.value)}><option value="conceptual">Conceptual interview</option><option value="coding">Coding interview</option></select>
          </label>
          <button disabled={!selectedId || revBusy}>{revBusy ? "Evaluating…" : "Evaluate answer"}</button>
        </form>
        {revError && <div role="alert" className="error">{revError}</div>}
        {review && <div className="ok"><strong>Saved feedback</strong><pre>{review.feedback}</pre></div>}
      </section>
    </>
  );
}
