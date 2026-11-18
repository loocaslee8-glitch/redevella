import { createClient } from "npm:@supabase/supabase-js@2";

const siteUrl = Deno.env.get("REDEVELLA_SITE_URL") ?? "https://redevella.netlify.app";
const corsHeaders = {
  "Access-Control-Allow-Origin": siteUrl,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, "Content-Type": "application/json" },
});

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);
  const stripeKey = Deno.env.get("STRIPE_SECRET_KEY") ?? "";
  if (!stripeKey.startsWith("rk_test_") && !stripeKey.startsWith("sk_test_")) {
    return json({ error: "Stripe test mode is not configured." }, 503);
  }

  const body = await request.json().catch(() => null);
  const token = body?.proposalToken;
  const type = body?.paymentType;
  if (typeof token !== "string" || !/^[A-Za-z0-9_-]{40,60}$/.test(token) || !["deposit", "balance"].includes(type)) {
    return json({ error: "Invalid checkout request." }, 400);
  }
  const url = Deno.env.get("SUPABASE_URL");
  const injectedSecrets = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
  const serviceKey = injectedSecrets.default ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return json({ error: "Payment service is not configured." }, 503);
  const db = createClient(url, serviceKey, { auth: { persistSession: false } });
  const { data: proposal, error: proposalError } = await db.rpc("get_client_proposal", { p_token: token });
  if (proposalError || !proposal || proposal.status !== "accepted") return json({ error: "An accepted proposal is required before payment." }, 403);

  const deposit = Math.round(proposal.total_cents * proposal.deposit_percent / 100);
  const { data: records, error: readError } = await db.from("proposal_payments")
    .select("payment_type,amount_cents,status,checkout_url")
    .eq("proposal_id", proposal.id);
  if (readError) return json({ error: "Could not read payment status." }, 500);
  const payments = records ?? [];
  const depositPaid = payments.some((payment) => payment.payment_type === "deposit" && payment.status === "paid");
  if (type === "balance" && deposit > 0 && !depositPaid) return json({ error: "The deposit must be paid before the balance." }, 409);
  if ((type === "deposit" && depositPaid) || (type === "balance" && payments.some((payment) => payment.payment_type === "balance" && payment.status === "paid"))) {
    return json({ error: "This proposal payment is already complete." }, 409);
  }
  const amount = type === "deposit" ? deposit : proposal.total_cents - deposit;
  if (!Number.isSafeInteger(amount) || amount < 1) return json({ error: "This payment amount is not valid." }, 400);
  const existing = payments.find((payment) => payment.payment_type === type && payment.status === "pending" && payment.checkout_url);
  if (existing) return json({ url: existing.checkout_url });

  const { data: payment, error: insertError } = await db.from("proposal_payments")
    .insert({ proposal_id: proposal.id, payment_type: type, amount_cents: amount, currency: "usd", status: "pending" })
    .select("id").single();
  if (insertError || !payment) return json({ error: "A checkout is already being prepared. Please try again shortly." }, 409);

  const form = new URLSearchParams({
    mode: "payment",
    success_url: `${siteUrl}/proposal/${token}?payment=success`,
    cancel_url: `${siteUrl}/proposal/${token}?payment=cancelled`,
    client_reference_id: payment.id,
    "metadata[payment_id]": payment.id,
    "metadata[proposal_id]": proposal.id,
    "metadata[payment_type]": type,
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": "usd",
    "line_items[0][price_data][unit_amount]": String(amount),
    "line_items[0][price_data][product_data][name]": `Redevella proposal ${proposal.projects.reference} — ${type}`,
  });
  const stripeResponse = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: { Authorization: `Bearer ${stripeKey}`, "Content-Type": "application/x-www-form-urlencoded", "Idempotency-Key": `redevella-payment-${payment.id}` },
    body: form,
  });
  const session = await stripeResponse.json();
  if (!stripeResponse.ok || typeof session.url !== "string" || session.livemode !== false) {
    await db.from("proposal_payments").update({ status: "failed", updated_at: new Date().toISOString() }).eq("id", payment.id);
    return json({ error: "Could not start a Stripe test checkout." }, 502);
  }
  const { error: updateError } = await db.from("proposal_payments").update({
    stripe_checkout_session_id: session.id, checkout_url: session.url, updated_at: new Date().toISOString(),
  }).eq("id", payment.id);
  if (updateError) return json({ error: "Checkout could not be recorded. Contact Redevella before retrying." }, 500);
  return json({ url: session.url });
});
