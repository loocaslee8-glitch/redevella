// Shared validation for Stripe sandbox checkout, documents, and signed events.
export function isSandboxKey(value) {
  return typeof value === "string" && /^(?:rk|sk)_test_.+/.test(value);
}

export function terminalPaymentStatus(type, paymentStatus) {
  if (type === "checkout.session.expired") return "expired";
  if (type === "checkout.session.async_payment_failed") return "failed";
  if ((type === "checkout.session.completed" || type === "checkout.session.async_payment_succeeded") &&
    paymentStatus === "paid") return "paid";
  return null;
}

export function matchesTestSession(session, record) {
  return session?.object === "checkout.session" && session.livemode === false &&
    session.mode === "payment" && typeof session.id === "string" && /^cs_test_[A-Za-z0-9]+$/.test(session.id) &&
    session.id === record.stripe_checkout_session_id && session.client_reference_id === record.id &&
    session.metadata?.payment_id === record.id && session.metadata?.proposal_id === record.proposal_id &&
    session.metadata?.payment_type === record.payment_type &&
    session.amount_total === record.amount_cents && session.currency === record.currency;
}

function trustedDocumentUrl(value) {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return url.origin === "https://pay.stripe.com" && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

export function readPaymentDocuments(session, record) {
  if (record.status !== "paid" || session?.payment_status !== "paid" || !matchesTestSession(session, record)) return null;
  const invoice = session.invoice;
  const charge = session.payment_intent?.latest_charge;
  return {
    invoiceUrl: invoice?.object === "invoice" && invoice.livemode === false && invoice.status === "paid" &&
      invoice.amount_paid === record.amount_cents && invoice.currency === record.currency
      ? trustedDocumentUrl(invoice.invoice_pdf) : null,
    receiptUrl: charge?.object === "charge" && charge.livemode === false && charge.status === "succeeded" &&
      charge.paid === true && charge.amount_captured === record.amount_cents && charge.currency === record.currency
      ? trustedDocumentUrl(charge.receipt_url) : null,
  };
}
