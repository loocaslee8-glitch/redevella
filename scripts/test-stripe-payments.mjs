import assert from "node:assert/strict";
import test from "node:test";
import { isSandboxKey, matchesTestSession, readPaymentDocuments, terminalPaymentStatus } from "../supabase/functions/_shared/test-payments.mjs";

const payment = {
  id: "8a11fd25-d7b8-4635-b4d8-226ba9fcb145",
  proposal_id: "da9b7b73-d550-4d2f-b38f-22d5273494cd",
  payment_type: "deposit", amount_cents: 20000, currency: "usd", status: "paid",
  stripe_checkout_session_id: "cs_test_Example123",
};
const invoiceUrl = "https://pay.stripe.com/invoice/test-example/pdf";
const receiptUrl = "https://pay.stripe.com/receipts/payment/test-example";
const session = {
  id: payment.stripe_checkout_session_id, object: "checkout.session", livemode: false,
  client_reference_id: payment.id, currency: "usd", amount_total: 20000,
  mode: "payment", payment_status: "paid",
  metadata: { payment_id: payment.id, proposal_id: payment.proposal_id, payment_type: "deposit" },
  invoice: { object: "invoice", id: "in_test", livemode: false, status: "paid", amount_paid: 20000, currency: "usd", invoice_pdf: invoiceUrl },
  payment_intent: { latest_charge: { object: "charge", livemode: false, paid: true,
    status: "succeeded", amount_captured: 20000, currency: "usd", receipt_url: receiptUrl } },
};

test("sandbox accepts test restricted/secret keys and blocks live or absent keys", () => {
  assert.equal(isSandboxKey("rk_test_example"), true);
  assert.equal(isSandboxKey("sk_test_example"), true);
  for (const value of ["rk_live_example", "sk_live_example", "pk_test_example", "sk_test_", "", undefined]) {
    assert.equal(isSandboxKey(value), false);
  }
});

test("completed unpaid stays pending; async terminal events change status", () => {
  assert.equal(terminalPaymentStatus("checkout.session.completed", "unpaid"), null);
  assert.equal(terminalPaymentStatus("checkout.session.completed", "paid"), "paid");
  assert.equal(terminalPaymentStatus("checkout.session.async_payment_succeeded", "paid"), "paid");
  assert.equal(terminalPaymentStatus("checkout.session.async_payment_succeeded", "unpaid"), null);
  assert.equal(terminalPaymentStatus("checkout.session.async_payment_failed", "unpaid"), "failed");
  assert.equal(terminalPaymentStatus("checkout.session.expired", "unpaid"), "expired");
  assert.equal(terminalPaymentStatus("invoice.paid", "paid"), null);
});

test("test webhook session must match the persisted ID, metadata, amount, and currency", () => {
  assert.equal(matchesTestSession(session, payment), true);
  for (const mismatch of [
    { livemode: true }, { object: "invoice" }, { amount_total: 1 }, { currency: "eur" },
    { id: "cs_test_other" }, { client_reference_id: "other" },
    { metadata: { ...session.metadata, proposal_id: "other" } },
    { metadata: { ...session.metadata, payment_type: "balance" } },
  ]) assert.equal(matchesTestSession({ ...session, ...mismatch }, payment), false);
});

test("documents are only returned after verified paid test status", () => {
  assert.deepEqual(readPaymentDocuments(session, payment), { invoiceUrl, receiptUrl });
  assert.equal(readPaymentDocuments({ ...session, payment_status: "unpaid" }, payment), null);
  assert.equal(readPaymentDocuments(session, { ...payment, status: "pending" }), null);
  assert.equal(readPaymentDocuments(session, { ...payment, proposal_id: "other-proposal" }), null);
});

test("previous sandbox checkouts may have a receipt without an invoice", () => {
  assert.deepEqual(readPaymentDocuments({ ...session, invoice: null }, payment), { invoiceUrl: null, receiptUrl });
});

test("documents reject untrusted URLs and mismatched Stripe objects", () => {
  for (const url of ["https://pay.stripe.com.example.net/file", "http://pay.stripe.com/file", "https://someone@pay.stripe.com/file", "javascript:alert(1)"]) {
    assert.equal(readPaymentDocuments({ ...session, invoice: { ...session.invoice, invoice_pdf: url } }, payment).invoiceUrl, null);
  }
  assert.equal(readPaymentDocuments({ ...session, invoice: { ...session.invoice, status: "draft" } }, payment).invoiceUrl, null);
  assert.equal(readPaymentDocuments({ ...session, payment_intent: { latest_charge: {
    ...session.payment_intent.latest_charge, amount_captured: 100,
  } } }, payment).receiptUrl, null);
});
