import React, { useState } from "react";
import { api } from "../api.js";
export default function SubmissionForm({ rubrics, onCreated }) {
  const [rubricId, setRubricId] = useState(""); const [projectName, setProjectName] = useState("");
  const [summary, setSummary] = useState(""); const [codeExcerpt, setCodeExcerpt] = useState("");
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); if (busy) return; setBusy(true); setError("");
    try { const s = await api("/submissions", "POST", { rubricId, projectName, summary, codeExcerpt }); setProjectName(""); setSummary(""); setCodeExcerpt(""); onCreated(s); }
    catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  return (
    <section className="panel"><h2>Add a synthetic submission</h2>
      <form onSubmit={submit}>
        <label>Rubric<select required value={rubricId} onChange={(e) => setRubricId(e.target.value)}><option value="">Select a rubric</option>{rubrics.map((r) => <option key={r._id} value={r._id}>{r.title}</option>)}</select></label>
        <label>Project name<input required value={projectName} onChange={(e) => setProjectName(e.target.value)} /></label>
        <label>Summary<textarea required rows={3} value={summary} onChange={(e) => setSummary(e.target.value)} /></label>
        <label>Code excerpt (optional)<textarea rows={5} value={codeExcerpt} onChange={(e) => setCodeExcerpt(e.target.value)} /></label>
        <button disabled={busy}>{busy ? "Saving…" : "Save submission"}</button>
      </form>
      {error && <div role="alert" className="error">{error}</div>}
    </section>
  );
}
