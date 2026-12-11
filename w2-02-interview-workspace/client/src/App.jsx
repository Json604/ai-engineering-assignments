import React, { useEffect, useState, useCallback } from "react";
import { api } from "./api.js";
import Profiles from "./pages/Profiles.jsx";
import Practice from "./pages/Practice.jsx";
import History from "./pages/History.jsx";

export default function App() {
  const [page, setPage] = useState("Profiles");
  const [profiles, setProfiles] = useState([]);
  const [selectedId, setSelectedId] = useState(() => localStorage.getItem("selectedProfileId") || "");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try { setProfiles(await api("/profiles")); setError(""); } catch (e) { setError(e.message); }
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { localStorage.setItem("selectedProfileId", selectedId); }, [selectedId]);

  const selected = profiles.find((p) => p._id === selectedId);
  const props = { profiles, selectedId, setSelectedId, selected, reload: load };
  return (
    <>
      <header>
        <h1>Interview Prep Workspace</h1>
        {["Profiles", "Practice", "Feedback history"].map((p) => (
          <button key={p} className={page === p ? "active" : ""} onClick={() => setPage(p)}>{p}</button>
        ))}
      </header>
      <main>
        {error && <div role="alert" className="error">{error} <button onClick={load}>Retry</button></div>}
        {page === "Profiles" && <Profiles {...props} />}
        {page === "Practice" && <Practice {...props} />}
        {page === "Feedback history" && <History {...props} />}
      </main>
    </>
  );
}

export function ProfilePicker({ profiles, selectedId, setSelectedId }) {
  return (
    <label>Profile
      <select value={selectedId} onChange={(e) => setSelectedId(e.target.value)}>
        <option value="">Select a profile</option>
        {profiles.map((p) => <option key={p._id} value={p._id}>{p.role} · {p.experienceLevel} · {p.topics.join(", ")}</option>)}
      </select>
    </label>
  );
}
