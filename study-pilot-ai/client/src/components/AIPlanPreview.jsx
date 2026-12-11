import React, { useState } from "react";
import { api } from "../services/api.js";

// Week 2 / Assignment 01: generate an AI plan as a PREVIEW (nothing saved), edit it, then explicitly confirm.
export default function AIPlanPreview({ goals, reload }) {
  const [goalId, setGoalId] = useState("");
  const [preview, setPreview] = useState(null); // { goalId, days, availableHours, goalVersion, generatedPlan }
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  async function generate() {
    if (loading || !goalId) return; // prevent double submits
    setLoading(true); setError(""); setSaved(false);
    try {
      const p = await api("/plans/preview", "POST", { goalId });
      setPreview(p); setText(p.generatedPlan);
    } catch (e) { setError(e.message); setPreview(null); }
    finally { setLoading(false); }
  }

  async function confirm() {
    if (saving || !preview) return;
    setSaving(true); setError("");
    try {
      await api("/plans/confirm", "POST", { goalId: preview.goalId, goalVersion: preview.goalVersion, generatedPlan: text });
      setSaved(true); setPreview(null); setText("");
      await reload();
    } catch (e) { setError(e.message); }
    finally { setSaving(false); }
  }

  return (
    <section className="panel" aria-label="AI plan preview">
      <h2>Generate AI study plan (preview)</h2>
      <p><small>Nothing is saved until you confirm. You can edit the draft first.</small></p>
      <label>
        Study goal
        <select value={goalId} onChange={(e) => { setGoalId(e.target.value); setPreview(null); setSaved(false); }}>
          <option value="">Select a goal</option>
          {goals.map((g) => <option key={g._id} value={g._id}>{g.subject}</option>)}
        </select>
      </label>
      <button type="button" disabled={!goalId || loading} onClick={generate}>
        {loading ? "Generating…" : preview ? "Regenerate preview" : "Generate preview"}
      </button>
      {error && <div role="alert" className="error">{error}</div>}
      {saved && <p role="status">Plan saved. It now appears in your plans list below.</p>}
      {preview && (
        <>
          <p><strong>{preview.days}</strong> study days · <strong>{preview.availableHours}</strong> available hours</p>
          <textarea aria-label="Editable AI plan draft" rows={14} value={text} onChange={(e) => setText(e.target.value)} />
          <button type="button" disabled={saving || !text.trim()} onClick={confirm}>{saving ? "Saving…" : "Confirm and save plan"}</button>
          <button type="button" className="secondary" disabled={saving} onClick={() => { setPreview(null); setText(""); }}>Discard preview</button>
        </>
      )}
    </section>
  );
}
