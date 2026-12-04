"use client";

import { useState } from "react";

export default function AdminSignOut() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function signOut() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/logout", { method: "POST" });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.ok) throw new Error(result?.error || "Sign-out could not be confirmed.");
      window.location.replace("/admin/login");
    } catch {
      setError("Sign-out could not be confirmed. Try again shortly.");
    } finally {
      setBusy(false);
    }
  }
  return <div>
    <button className="button button-outline" type="button" onClick={signOut} disabled={busy}>
      {busy ? "Signing out…" : "Sign out"}
    </button>
    {error && <p className="form-error" role="alert">{error}</p>}
  </div>;
}
