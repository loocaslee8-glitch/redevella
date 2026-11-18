"use client";

import { useState, type FormEvent } from "react";
import "./project-controls.css";

const statuses = [
  "inquiry",
  "draft",
  "awaiting_acceptance",
  "accepted",
  "active",
  "completed",
  "declined",
  "archived",
] as const;

export default function ProjectControls({
  projectId,
  initialStatus,
  initialNotes,
}: {
  projectId: string;
  initialStatus: (typeof statuses)[number];
  initialNotes: string;
}) {
  const [status, setStatus] = useState(initialStatus);
  const [notes, setNotes] = useState(initialNotes);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch(`/api/admin/projects/${projectId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, internal_notes: notes }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Project update failed.");
      setMessage("Project details saved.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Project update failed.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="form-card project-controls">
      <h2>Project management</h2>
      <form onSubmit={save}>
        <label className="form-field">
          <span>Project status</span>
          <select value={status} onChange={(event) => setStatus(event.target.value as (typeof statuses)[number])}>
            {statuses.map((value) => (
              <option key={value} value={value}>{value.replaceAll("_", " ")}</option>
            ))}
          </select>
        </label>
        <label className="form-field">
          <span>Internal notes (private)</span>
          <textarea rows={5} maxLength={10000} value={notes} onChange={(event) => setNotes(event.target.value)} />
        </label>
        <button className="button button-dark" type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save project details"}
        </button>
        <p role="status" aria-live="polite">{message}</p>
      </form>
    </section>
  );
}
