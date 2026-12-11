import React, { useState } from "react";
import { api } from "../api.js";
export default function RubricForm({ onCreated }) {
  const [title, setTitle] = useState(""); const [instructions, setInstructions] = useState("");
  const [criteria, setCriteria] = useState([{ name: "", description: "" }]);
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const setC = (i, k, v) => setCriteria((cs) => cs.map((c, j) => (j === i ? { ...c, [k]: v } : c)));
  async function submit(e) {
    e.preventDefault(); if (busy) return; setBusy(true); setError("");
    try { await api("/rubrics", "POST", { title, assignmentInstructions: instructions, criteria }); setTitle(""); setInstructions(""); setCriteria([{ name: "", description: "" }]); onCreated(); }
    catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  return (
    <section className="panel"><h2>Save a rubric</h2>
      <form onSubmit={submit}>
        <label>Title<input required value={title} onChange={(e) => setTitle(e.target.value)} /></label>
        <label>Assignment instructions<textarea required rows={3} value={instructions} onChange={(e) => setInstructions(e.target.value)} /></label>
        {criteria.map((c, i) => (
          <div key={i}>
            <label>Criterion {i + 1} name<input required value={c.name} onChange={(e) => setC(i, "name", e.target.value)} /></label>
            <label>Description<input required value={c.description} onChange={(e) => setC(i, "description", e.target.value)} /></label>
          </div>
        ))}
        <button type="button" onClick={() => setCriteria((cs) => [...cs, { name: "", description: "" }])}>+ Add criterion</button>{" "}
        <button disabled={busy}>{busy ? "Saving…" : "Save rubric"}</button>
      </form>
      {error && <div role="alert" className="error">{error}</div>}
    </section>
  );
}
