import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicClient } from "@/lib/proposal-server";
import ClientResponse from "./response";
import ProposalPayments from "./payments";
import ProposalPrintButton from "./print";
import printStyles from "./proposal-print.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function Proposal({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{40,60}$/.test(token)) notFound();

  const db = getPublicClient();
  const [{ data: proposal }, { data: payments }] = await Promise.all([
    db.rpc("get_client_proposal", { p_token: token }),
    db.rpc("get_client_payment_status", { p_token: token }),
  ]);
  if (!proposal) notFound();

  const project = proposal.projects;
  const deposit = Math.round(proposal.total_cents * proposal.deposit_percent / 100);
  const milestones = Array.isArray(proposal.milestones) ? proposal.milestones as string[] : [];

  return (
    <div className={`page-shell section-shell proposal-public ${printStyles.proposal}`}>
      <p className="page-kicker">REDEVELLA / PROPOSAL {project.reference} / VERSION {proposal.version}</p>
      <h1 className="page-title" dir="auto">{proposal.overview}</h1>
      <p className="page-lede">Prepared for {project.client_name} · {project.company}</p>
      <section>
        <h2>Scope</h2>
        <ul>{proposal.scope.map((item: string, index: number) => <li key={index} dir="auto">{item}</li>)}</ul>
      </section>
      <section>
        <h2>Deliverables</h2>
        <ul>{proposal.deliverables.map((item: string, index: number) => <li key={index} dir="auto">{item}</li>)}</ul>
      </section>
      <section>
        <h2>Exclusions and assumptions</h2>
        <ul>{[...proposal.exclusions, ...proposal.assumptions].map((item: string, index: number) => <li key={index} dir="auto">{item}</li>)}</ul>
      </section>
      <section>
        <h2>Estimated timeline</h2>
        <p dir="auto">{proposal.timeline}</p>
        {milestones.length > 0 && <ul>{milestones.map((item, index) => <li key={index} dir="auto">{item}</li>)}</ul>}
      </section>
      <section>
        <h2>Investment</h2>
        <p>{"Total: $" + (proposal.total_cents / 100).toFixed(2) + " USD"}</p>
        <p>{"Deposit (" + proposal.deposit_percent + "%): $" + (deposit / 100).toFixed(2) + " USD"}</p>
        <p>{"Remaining balance before handover: $" + ((proposal.total_cents - deposit) / 100).toFixed(2) + " USD"}</p>
        <p>Revision rounds: {proposal.revisions}</p>
      </section>
      <section>
        <h2>Acceptance terms</h2>
        <p dir="auto">{proposal.acceptance_terms}</p>
      </section>
      <div className={printStyles.actionArea}>
        <div className={printStyles.actions}>
          <a className="button button-outline" href={`/api/proposal/${token}/pdf`}>Download proposal PDF</a>
          <ProposalPrintButton />
        </div>
        <p className="local-note">If the direct download cannot display all the characters in your proposal, use Print or save as PDF. Turn off print headers and footers so the private link is not printed.</p>
      {proposal.status === "sent" && <ClientResponse token={token} />}
      {proposal.status === "accepted" && <><p className="local-note">Proposal accepted. The payment options below are for Stripe test mode only.</p><ProposalPayments token={token} totalCents={proposal.total_cents} depositPercent={proposal.deposit_percent} payments={Array.isArray(payments) ? payments : []} /></>}
        <p className="local-note">Private read-only proposal link. Only share it with your project team.</p>
      </div>
    </div>
  );
}
