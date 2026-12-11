import React, { useCallback, useEffect, useState } from "react";
import { api } from "../api.js";
import { ProfilePicker } from "../App.jsx";

export default function History(props) {
  const { selectedId } = props;
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!selectedId) { setReviews([]); return; }
    setLoading(true); setError("");
    try { setReviews(await api(`/profiles/${selectedId}/reviews`)); } catch (e) { setError(e.message); } finally { setLoading(false); }
  }, [selectedId]);
  useEffect(() => { load(); }, [load]); // reloaded from the database on every visit/refresh

  return (
    <section className="panel">
      <ProfilePicker {...props} />
      <h2>Feedback history</h2>
      {loading && <p role="status">Loading…</p>}
      {error && <div role="alert" className="error">{error} <button onClick={load}>Retry</button></div>}
      {!loading && !error && selectedId && reviews.length === 0 && <p><small>No saved feedback yet for this profile.</small></p>}
      {reviews.map((r) => (
        <article key={r._id} className="panel">
          <small>{new Date(r.createdAt).toLocaleString()} · {r.rubric} rubric</small>
          <p><strong>Q:</strong> {r.question}</p>
          <p><strong>Your answer:</strong> {r.answer}</p>
          <pre>{r.feedback}</pre>
        </article>
      ))}
    </section>
  );
}
