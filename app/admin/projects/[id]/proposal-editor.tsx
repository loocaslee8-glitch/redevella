"use client";

import { useMemo, useState } from "react";
import type { CommercialPackage } from "@/lib/commercial";

type Proposal = {
  id: string;
  status: string;
  updated_at?: string;
  sent_at?: string | null;
  overview: string;
  scope: string[];
  deliverables: string[];
  exclusions: string[];
  assumptions: string[];
  timeline: string;
  milestones: string[];
  total_cents: number;
  deposit_percent: number;
  revisions: number;
  acceptance_terms: string;
};

export default function ProposalEditor({
  projectId,
  initialProposal,
  packageInterest,
}: {
  projectId: string;
  initialProposal: Proposal | null;
  packageInterest?: CommercialPackage;
}) {
  const [proposal, setProposal] = useState<Proposal>(initialProposal || {
    id: "",
    status: "draft",
    overview: packageInterest?.summary ?? "",
    scope: packageInterest ? [...packageInterest.scope] : [],
    deliverables: [],
    exclusions: [],
    assumptions: [],
    timeline: "",
    milestones: [],
    total_cents: packageInterest?.amountCents ?? 0,
    deposit_percent: 50,
    revisions: 2,
    acceptance_terms: "",
  });
  const [savedDraft, setSavedDraft] = useState(() => initialProposal ? JSON.stringify(initialProposal) : "");
  const hasUnsavedEdits = savedDraft !== JSON.stringify(proposal);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const deposit = useMemo(
    () => Math.round(proposal.total_cents * proposal.deposit_percent / 100),
    [proposal.total_cents, proposal.deposit_percent],
  );

  function lineList(key: "scope" | "deliverables" | "exclusions" | "assumptions" | "milestones", label: string) {
    return (
      <label className="form-field">
        <span>{label} (one item per line)</span>
        <textarea
          rows={4}
          value={proposal[key].join("\n")}
          onChange={(event) => setProposal({
            ...proposal,
            [key]: event.target.value.split("\n").filter(Boolean),
          })}
        />
      </label>
    );
  }

  async function action(actionName: "approve" | "send" | "retry_send") {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/proposals/actions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: proposal.id, action: actionName, updatedAt: proposal.updated_at }),
      });
      const result = await response.json();
      if (result.status) {
        setProposal(current => ({ ...current, status: result.status,
          sent_at: result.confirmed ? new Date().toISOString() : current.sent_at }));
      }
      if (!response.ok) throw new Error(result.error || "Action failed.");
      setMessage(actionName === "approve" ? "Proposal approved." :
        result.status === "accepted" || result.status === "declined" ?
          "The client has already responded. No new email is needed." :
          "Resend accepted the proposal email for delivery.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Action failed.");
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/proposals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...proposal, project_id: projectId }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save proposal.");
      setProposal(result.proposal);
      setSavedDraft(JSON.stringify(result.proposal));
      setMessage("Draft saved.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save proposal.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="form-card proposal-editor">
      <h2>Project proposal</h2>
      {!proposal.id && packageInterest && <p className="local-note">Started from the {packageInterest.name} package the client selected. Verify the scope and suggested price, then fill in the agreed deliverables, timing and terms before approval.</p>}
      <fieldset disabled={proposal.status !== "draft"} style={{ border: 0, margin: 0, padding: 0, minWidth: 0 }}>
      <label className="form-field">
        <span>Project overview</span>
        <textarea value={proposal.overview} onChange={(event) => setProposal({ ...proposal, overview: event.target.value })} />
      </label>
      {lineList("scope", "Scope")}
      {lineList("deliverables", "Deliverables")}
      {lineList("exclusions", "Exclusions")}
      {lineList("assumptions", "Assumptions")}
      <label className="form-field">
        <span>Estimated timeline</span>
        <textarea value={proposal.timeline} onChange={(event) => setProposal({ ...proposal, timeline: event.target.value })} />
      </label>
      {lineList("milestones", "Milestones")}
      <label className="form-field">
        <span>Total price (USD cents)</span>
        <input type="number" min="0" value={proposal.total_cents} onChange={(event) => setProposal({ ...proposal, total_cents: Number(event.target.value) })} />
      </label>
      <label className="form-field">
        <span>Deposit percent</span>
        <input type="number" min="0" max="100" value={proposal.deposit_percent} onChange={(event) => setProposal({ ...proposal, deposit_percent: Number(event.target.value) })} />
      </label>
      <p>Deposit: {"$" + (deposit / 100).toFixed(2)} · Remaining: {"$" + ((proposal.total_cents - deposit) / 100).toFixed(2)}</p>
      <label className="form-field">
        <span>Included revision rounds</span>
        <input type="number" min="0" value={proposal.revisions} onChange={(event) => setProposal({ ...proposal, revisions: Number(event.target.value) })} />
      </label>
      <label className="form-field">
        <span>Acceptance terms</span>
        <textarea value={proposal.acceptance_terms} onChange={(event) => setProposal({ ...proposal, acceptance_terms: event.target.value })} />
      </label>
      </fieldset>
      {proposal.status === "draft" && proposal.id && hasUnsavedEdits && <p className="local-note">Save your changes before approving this proposal.</p>}
      <div className="form-controls">
        <button className="button button-dark" type="button" onClick={save} disabled={busy || proposal.status !== "draft"}>
          {busy ? "Saving…" : "Save draft"}
        </button>
        {proposal.id && proposal.status === "draft" && (
          <button className="button button-outline" type="button" onClick={() => action("approve")} disabled={busy || hasUnsavedEdits}>
            Approve proposal
          </button>
        )}
        {proposal.id && proposal.status === "sent" && !proposal.sent_at && (
          <div>
            <p className="local-note">Delivery is not confirmed. Check Resend before retrying. A retry reuses the same email and private link; it cannot start a new attempt.</p>
            <button className="button button-outline" type="button" onClick={() => action("retry_send")} disabled={busy}>
              Retry same proposal email
            </button>
          </div>
        )}
        {proposal.id && proposal.status === "approved" && (
          <button className="button button-outline" type="button" onClick={() => action("send")} disabled={busy}>
            Send approved proposal
          </button>
        )}
      </div>
      <p role="status" aria-live="polite">{message}</p>
    </section>
  );
}
