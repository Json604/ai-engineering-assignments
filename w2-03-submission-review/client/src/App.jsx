import React, { useCallback, useEffect, useState } from "react";
import { api } from "./api.js";
import RubricForm from "./pages/RubricForm.jsx";
import SubmissionForm from "./pages/SubmissionForm.jsx";
import ReviewPanel from "./pages/ReviewPanel.jsx";

export default function App() {
  const [rubrics, setRubrics] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [selectedId, setSelectedId] = useState(() => localStorage.getItem("selectedSubmissionId") || "");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try { const [r, s] = await Promise.all([api("/rubrics"), api("/submissions")]); setRubrics(r); setSubmissions(s); setError(""); }
    catch (e) { setError(e.message); }
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { localStorage.setItem("selectedSubmissionId", selectedId); }, [selectedId]);

  const selected = submissions.find((s) => s._id === selectedId);
  return (
    <>
      <header><h1>Submission Review Dashboard</h1></header>
      <main>
        {error && <div role="alert" className="error">{error} <button onClick={load}>Retry</button></div>}
        <section className="panel">
          <h2>Submissions</h2>
          {submissions.length === 0 && <p><small>No submissions yet.</small></p>}
          {submissions.map((s) => (
            <p key={s._id}>
              <button className={s._id === selectedId ? "primary" : ""} onClick={() => setSelectedId(s._id)}>{s.projectName}</button>{" "}
              <span className={s.status === "reviewed" ? "badge done" : "badge"}>{s.status}</span>{" "}
              <small>rubric: {s.rubricId?.title ?? "(missing)"}</small>
            </p>
          ))}
        </section>
        {selected && <ReviewPanel key={selected._id} submission={selected} reloadSubmissions={load} />}
        <RubricForm onCreated={load} />
        <SubmissionForm rubrics={rubrics} onCreated={(s) => { load(); setSelectedId(s._id); }} />
      </main>
    </>
  );
}
