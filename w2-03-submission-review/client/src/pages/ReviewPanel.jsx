import React, { useCallback, useEffect, useState } from "react";
import { api } from "../api.js";

export default function ReviewPanel({ submission, reloadSubmissions }) {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [genBusy, setGenBusy] = useState(false);
  const [error, setError] = useState("");
  const [edits, setEdits] = useState({}); // reviewId -> text being edited (starts as the AI draft)
  const [approving, setApproving] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try { setReviews(await api(`/submissions/${submission._id}/reviews`)); setError(""); } catch (e) { setError(e.message); } finally { setLoading(false); }
  }, [submission._id]);
  useEffect(() => { load(); }, [load]); // drafts and approved feedback come back from the database after a refresh

  async function generate() {
    if (genBusy) return; setGenBusy(true); setError("");
    try { await api(`/submissions/${submission._id}/reviews`, "POST"); await load(); } catch (e) { setError(e.message); } finally { setGenBusy(false); }
  }
  async function approve(r) {
    const text = edits[r._id] ?? r.draftFeedback;
    if (approving || !text.trim()) return; setApproving(r._id); setError("");
    try { await api(`/reviews/${r._id}/approve`, "PATCH", { finalFeedback: text }); await load(); await reloadSubmissions(); }
    catch (e) { setError(e.message); await load(); } finally { setApproving(""); }
  }

  return (
    <section className="panel">
      <h2>{submission.projectName}</h2>
      <p><strong>Summary:</strong> {submission.summary}</p>
      {submission.codeExcerpt ? <pre>{submission.codeExcerpt}</pre> : <p><small>No code excerpt supplied.</small></p>}
      <button className="primary" disabled={genBusy} onClick={generate}>{genBusy ? "Generating draft…" : reviews.length ? "Generate another draft" : "Generate AI draft review"}</button>
      {error && <div role="alert" className="error">{error}</div>}
      {loading && <p role="status">Loading reviews…</p>}
      {reviews.map((r) => (
        <article key={r._id} className="panel">
          <span className={r.status === "approved" ? "badge done" : "badge"}>{r.status === "approved" ? "Approved by instructor" : "AI draft (not approved)"}</span>{" "}
          <small>{new Date(r.createdAt).toLocaleString()}</small>
          {r.status === "approved" ? (
            <>
              <h4>Final (instructor-approved) feedback</h4><pre>{r.finalFeedback}</pre>
              <details><summary>Original AI draft</summary><pre>{r.draftFeedback}</pre></details>
            </>
          ) : (
            <>
              <h4>Draft feedback (edit before approving)</h4>
              <textarea rows={12} value={edits[r._id] ?? r.draftFeedback} onChange={(e) => setEdits((x) => ({ ...x, [r._id]: e.target.value }))} />
              <button disabled={approving === r._id} onClick={() => approve(r)}>{approving === r._id ? "Approving…" : "Approve and release"}</button>
            </>
          )}
        </article>
      ))}
    </section>
  );
}
