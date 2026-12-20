import { createClient } from "npm:@supabase/supabase-js@2";
import { matchesTestSession, terminalPaymentStatus } from "../_shared/test-payments.mjs";

function equalConstantTime(left: string, right: string) {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let i = 0; i < left.length; i += 1) difference |= left.charCodeAt(i) ^ right.charCodeAt(i);
  return difference === 0;
}

function hex(bytes: Uint8Array) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function validStripeSignature(body: string, header: string, secret: string) {
  const parts = header.split(",").map((part) => part.trim().split("=", 2));
  const timestamp = parts.find(([name]) => name === "t")?.[1];
  const signatures = parts.filter(([name]) => name === "v1").map(([, signature]) => signature).filter((value) => /^[a-f0-9]{64}$/.test(value ?? ""));
  if (!timestamp || !/^\d+$/.test(timestamp) || Math.abs(Date.now() / 1000 - Number(timestamp)) > 300 || signatures.length === 0) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const digest = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${timestamp}.${body}`));
  const expected = hex(new Uint8Array(digest));
  return signatures.some((signature) => equalConstantTime(signature, expected));
}

Deno.serve(async (request) => {
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET") ?? "";
  if (!webhookSecret.startsWith("whsec_")) return new Response("Webhook is not configured", { status: 503 });
  const rawBody = await request.text();
  const signature = request.headers.get("stripe-signature") ?? "";
  if (!await validStripeSignature(rawBody, signature, webhookSecret)) return new Response("Invalid signature", { status: 400 });

  let event;
  try { event = JSON.parse(rawBody); } catch { return new Response("Invalid event body", { status: 400 }); }
  if (!event || typeof event.id !== "string" || typeof event.type !== "string" || event.livemode !== false) return new Response("Invalid or live-mode event", { status: 400 });
  const url = Deno.env.get("SUPABASE_URL");
  const injectedSecrets = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
  const serviceKey = injectedSecrets.default ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return new Response("Webhook storage is not configured", { status: 503 });
  const db = createClient(url, serviceKey, { auth: { persistSession: false } });

  const session = event.data?.object;
  const status = terminalPaymentStatus(event.type, session?.payment_status);
  if (!status) return new Response("Ignored event", { status: 200 });

  // Stripe may send Checkout events for other sandbox integrations on the same account.
  const paymentId = session?.metadata?.payment_id;
  if (typeof paymentId !== "string") return new Response("Ignored checkout", { status: 200 });
  if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(paymentId) ||
    typeof session.id !== "string") return new Response("Invalid checkout metadata", { status: 400 });

  const { data: payment, error } = await db.from("proposal_payments")
    .select("id,proposal_id,payment_type,amount_cents,currency,status,stripe_checkout_session_id")
    .eq("id", paymentId)
    .maybeSingle();
  if (error || !payment || !payment.stripe_checkout_session_id) {
    // The session may still be getting recorded. Ask Stripe to retry.
    return new Response("Payment record not ready", { status: 500 });
  }
  if (!matchesTestSession(session, payment)) {
    return new Response("Checkout details do not match payment record", { status: 400 });
  }

  if (payment.status === "pending") {
    const now = new Date().toISOString();
    const paymentIntent = typeof session.payment_intent === "string" ? session.payment_intent : null;
    if (status === "paid" && !paymentIntent) return new Response("Payment intent is missing", { status: 400 });
    const { error: updateError } = await db.from("proposal_payments").update({
      status, updated_at: now,
      ...(status === "paid" ? { stripe_payment_intent_id: paymentIntent, paid_at: now } : {}),
    }).eq("id", payment.id).eq("status", "pending");
    if (updateError) return new Response("Could not update payment status", { status: 500 });
  }

  const { error: eventError } = await db.from("stripe_webhook_events").insert({ event_id: event.id, event_type: event.type });
  if (eventError?.code === "23505") return new Response("Already processed", { status: 200 });
  if (eventError) return new Response("Could not record event", { status: 500 });
  return new Response("ok", { status: 200 });
});
