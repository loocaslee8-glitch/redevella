import { createClient } from "npm:@supabase/supabase-js@2";
import Stripe from "npm:stripe@23.2.0";
import { isSandboxKey, readPaymentDocuments } from "../_shared/test-payments.mjs";

const siteUrl = Deno.env.get("REDEVELLA_SITE_URL") ?? "https://redevella.netlify.app";
const corsHeaders = {
  "Access-Control-Allow-Origin": siteUrl,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
});

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);
  const stripeKey = Deno.env.get("STRIPE_SECRET_KEY") ?? "";
  if (!isSandboxKey(stripeKey)) return json({ error: "Stripe test mode is not configured." }, 503);

  const body = await request.json().catch(() => null);
  const token = body?.proposalToken;
  const type = body?.paymentType;
  const action = body?.action ?? "checkout";
  if (typeof token !== "string" || !/^[A-Za-z0-9_-]{40,60}$/.test(token) ||
    (type !== "deposit" && type !== "balance") || (action !== "checkout" && action !== "documents")) {
    return json({ error: "Invalid payment request." }, 400);
  }
  const url = Deno.env.get("SUPABASE_URL");
  const injectedSecrets = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
  const serviceKey = injectedSecrets.default ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return json({ error: "Payment service is not configured." }, 503);
  const db = createClient(url, serviceKey, { auth: { persistSession: false } });
  const stripe = new Stripe(stripeKey, { httpClient: Stripe.createFetchHttpClient(), maxNetworkRetries: 2 });
  const { data: proposal, error: proposalError } = await db.rpc("get_client_proposal", { p_token: token });
  if (proposalError || !proposal || proposal.status !== "accepted") return json({ error: "An accepted proposal is required before payment." }, 403);

  const deposit = Math.round(proposal.total_cents * proposal.deposit_percent / 100);
  const { data: records, error: readError } = await db.from("proposal_payments")
    .select("id,proposal_id,payment_type,amount_cents,currency,status,checkout_url,stripe_checkout_session_id,created_at")
    .eq("proposal_id", proposal.id);
  if (readError) return json({ error: "Could not read payment status." }, 500);
  const payments = records ?? [];

  if (action === "documents") {
    const payment = payments.find((item) => item.payment_type === type && item.status === "paid");
    if (!payment?.stripe_checkout_session_id || !/^cs_test_[A-Za-z0-9]+$/.test(payment.stripe_checkout_session_id)) {
      return json({ error: "A verified test payment is required to access documents." }, 404);
    }
    try {
      const session = await stripe.checkout.sessions.retrieve(payment.stripe_checkout_session_id, {
        expand: ["invoice", "payment_intent.latest_charge"],
      });
      const documents = readPaymentDocuments(session, payment);
      if (!documents || (!documents.invoiceUrl && !documents.receiptUrl)) {
        return json({ error: "Stripe has not made payment documents available yet." }, 404);
      }
      return json(documents);
    } catch {
      return json({ error: "Could not retrieve test payment documents." }, 502);
    }
  }

  const depositPaid = payments.some((payment) => payment.payment_type === "deposit" && payment.status === "paid");
  if (type === "balance" && deposit > 0 && !depositPaid) return json({ error: "The deposit must be paid before the balance." }, 409);
  if (payments.some((payment) => payment.payment_type === type && payment.status === "paid")) {
    return json({ error: "This proposal payment is already complete." }, 409);
  }
  const amount = type === "deposit" ? deposit : proposal.total_cents - deposit;
  if (!Number.isSafeInteger(amount) || amount < 50) return json({ error: "This payment amount is below Stripe’s USD minimum." }, 400);
  const existing = payments.find((payment) => payment.payment_type === type && payment.status === "pending");
  if (existing?.checkout_url) return json({ url: existing.checkout_url });

  // Do not reissue an uncertain request after Stripe may have pruned its idempotency key.
  if (existing && Date.now() - Date.parse(existing.created_at) >= 23 * 60 * 60 * 1000) {
    return json({ error: "An earlier checkout needs reconciliation. Contact Redevella." }, 409);
  }

  let paymentId = existing?.id;
  if (!paymentId) {
    const { data: payment, error: insertError } = await db.from("proposal_payments")
      .insert({ proposal_id: proposal.id, payment_type: type, amount_cents: amount, currency: "usd", status: "pending" })
      .select("id").single();
    if (insertError || !payment) return json({ error: "A checkout is already being prepared. Please try again shortly." }, 409);
    paymentId = payment.id;
  }
  if (existing && existing.amount_cents !== amount) return json({ error: "This checkout amount has changed. Contact Redevella." }, 409);

  if (!paymentId) return json({ error: "Could not reserve test checkout." }, 500);
  const title = "Redevella proposal " + proposal.projects.reference + " · " + type;
  try {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      success_url: siteUrl + "/proposal/" + token + "?payment=success",
      cancel_url: siteUrl + "/proposal/" + token + "?payment=cancelled",
      client_reference_id: paymentId,
      integration_identifier: "redevella-sandbox-vjkftzpq",
      metadata: { payment_id: paymentId, proposal_id: proposal.id, payment_type: type },
      invoice_creation: { enabled: true },
      adaptive_pricing: { enabled: false },
      line_items: [{ quantity: 1, price_data: { currency: "usd", unit_amount: amount, product_data: { name: title } } }],
    }, { idempotencyKey: "redevella-payment-" + paymentId });
    if (!session.url?.startsWith("https://checkout.stripe.com/") || session.livemode !== false) {
      return json({ error: "Stripe returned an invalid test checkout. Contact Redevella." }, 502);
    }
    const { error: updateError } = await db.from("proposal_payments").update({
      stripe_checkout_session_id: session.id, checkout_url: session.url, updated_at: new Date().toISOString(),
    }).eq("id", paymentId).eq("status", "pending");
    if (updateError) return json({ error: "Checkout could not be recorded. Please retry." }, 500);
    return json({ url: session.url });
  } catch {
    // Preserve the row and reuse its idempotency key: a transport failure may hide a successful Stripe request.
    return json({ error: "Could not start a Stripe test checkout. Please retry or contact Redevella." }, 502);
  }
});
