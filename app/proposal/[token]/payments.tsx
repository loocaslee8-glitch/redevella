"use client";

import { useState } from "react";

type PaymentType = "deposit" | "balance";
type PaymentDocuments = { invoiceUrl: string | null; receiptUrl: string | null };
type Payment = { payment_type: "deposit" | "balance"; amount_cents: number; status: string };

function money(cents: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
}

export default function ProposalPayments({ token, totalCents, depositPercent, payments }: {
  token: string;
  totalCents: number;
  depositPercent: number;
  payments: Payment[];
}) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [documentBusy, setDocumentBusy] = useState<PaymentType | null>(null);
  const [documents, setDocuments] = useState<Partial<Record<PaymentType, PaymentDocuments>>>({});
  const depositCents = Math.round(totalCents * depositPercent / 100);
  const balanceCents = totalCents - depositCents;
  const depositPaid = depositCents === 0 || payments.some((payment) => payment.payment_type === "deposit" && payment.status === "paid");
  const balancePaid = balanceCents === 0 || payments.some((payment) => payment.payment_type === "balance" && payment.status === "paid");

  async function checkout(paymentType: "deposit" | "balance") {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`/api/proposal/${token}/checkout`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ paymentType }),
      });
      const result = await response.json();
      if (!response.ok || typeof result.url !== "string") throw new Error(result.error || "Checkout is unavailable.");
      window.location.assign(result.url);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Checkout is unavailable.");
      setBusy(false);
    }
  }

  async function loadDocuments(paymentType: PaymentType) {
    setDocumentBusy(paymentType);
    setMessage("");
    try {
      const response = await fetch(`/api/proposal/${token}/checkout`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentType, action: "documents" }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Test payment documents are unavailable.");
      setDocuments((previous) => ({
        ...previous, [paymentType]: { invoiceUrl: result.invoiceUrl, receiptUrl: result.receiptUrl },
      }));
      setMessage("Test payment documents are ready.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Test payment documents are unavailable.");
    } finally {
      setDocumentBusy(null);
    }
  }

  const completed = (["deposit", "balance"] as const).filter((type) =>
    payments.some((payment) => payment.payment_type === type && payment.status === "paid"));

  return (
    <section className="form-card" aria-labelledby="proposal-payment-heading">
      <h2 id="proposal-payment-heading">Payment status</h2>
      <p>This is a Stripe test-mode checkout. No live charges are enabled.</p>
      <ul>
        <li>Deposit: {money(depositCents)} — {depositCents === 0 ? "not required" : depositPaid ? "paid" : "not paid"}</li>
        <li>Remaining balance: {money(balanceCents)} — {balanceCents === 0 ? "not required" : balancePaid ? "paid" : "not paid"}</li>
      </ul>
      {!depositPaid && <button className="button button-dark" type="button" disabled={busy} onClick={() => checkout("deposit")}>{busy ? "Opening secure checkout…" : `Pay deposit · ${money(depositCents)}`}</button>}
      {depositPaid && !balancePaid && <button className="button button-dark" type="button" disabled={busy} onClick={() => checkout("balance")}>{busy ? "Opening secure checkout…" : `Pay remaining balance · ${money(balanceCents)}`}</button>}
      {payments.some((payment) => payment.status === "pending") && <p role="status">A checkout is pending. After completing test checkout, refresh this page for the verified status.</p>}
      {completed.map((type) => {
        const available = documents[type];
        const label = type === "deposit" ? "deposit" : "balance";
        return <div key={type}>
          <button className="button button-outline" type="button" disabled={documentBusy !== null} onClick={() => loadDocuments(type)}>
            {documentBusy === type ? "Loading test documents…" : `Show test ${label} documents`}
          </button>
          {available && <ul aria-label={`Test ${label} documents`}>
            {available.invoiceUrl && <li><a href={available.invoiceUrl} referrerPolicy="no-referrer" rel="noreferrer">Download test {label} invoice (PDF)</a></li>}
            {available.receiptUrl && <li><a href={available.receiptUrl} referrerPolicy="no-referrer" rel="noreferrer">View test {label} payment receipt</a></li>}
          </ul>}
        </div>;
      })}
      <p role="status" aria-live="polite">{message}</p>
    </section>
  );
}
