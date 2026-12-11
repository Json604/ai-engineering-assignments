import React, { useState } from "react";
import { api } from "../api.js";

export default function Profiles({ profiles, selectedId, setSelectedId, reload }) {
  const [role, setRole] = useState("");
  const [level, setLevel] = useState("Intermediate");
  const [topics, setTopics] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setError("");
    try {
      const p = await api("/profiles", "POST", { role, experienceLevel: level, topics: topics.split(",").map((t) => t.trim()).filter(Boolean) });
      setRole(""); setTopics(""); setSelectedId(p._id); await reload();
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }

  return (
    <>
      <section className="panel">
        <h2>Create interview profile</h2>
        <form onSubmit={submit}>
          <label>Role<input required value={role} onChange={(e) => setRole(e.target.value)} placeholder="Frontend Developer" /></label>
          <label>Experience level
            <select value={level} onChange={(e) => setLevel(e.target.value)}><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select>
          </label>
          <label>Topics (comma separated)<input required value={topics} onChange={(e) => setTopics(e.target.value)} placeholder="JavaScript, React, browser APIs" /></label>
          <button disabled={busy}>{busy ? "Saving…" : "Save profile"}</button>
        </form>
        {error && <div role="alert" className="error">{error}</div>}
      </section>
      <section className="panel">
        <h2>Saved profiles</h2>
        {profiles.length === 0 && <p><small>No profiles yet.</small></p>}
        {profiles.map((p) => (
          <p key={p._id}>
            <label style={{ fontWeight: 400 }}>
              <input type="radio" style={{ display: "inline", width: "auto" }} checked={p._id === selectedId} onChange={() => setSelectedId(p._id)} /> {p.role} · {p.experienceLevel} · {p.topics.join(", ")}
            </label>
          </p>
        ))}
      </section>
    </>
  );
}
