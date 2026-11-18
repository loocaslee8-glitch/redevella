import { createClient } from "npm:@supabase/supabase-js@2";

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
  const parts = header.split(",").map((part) => part.split("=", 2));
  const timestamp = parts.find(([name]) => name === "t")?.[1];
  const signatures = parts.filter(([name]) => name === "v1").map(([, signature]) => signature);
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
  if (typeof event.id !== "string" || typeof event.type !== "string" || event.livemode !== false) return new Response("Invalid or live-mode event", { status: 400 });
  const url = Deno.env.get("SUPABASE_URL");
  const injectedSecrets = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
  const serviceKey = injectedSecrets.default ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return new Response("Webhook storage is not configured", { status: 503 });
  const db = createClient(url, serviceKey, { auth: { persistSession: false } });

  const session = event.data?.object;
  const successfulEvents = new Set(["checkout.session.completed", "checkout.session.async_payment_succeeded"]);

  if (successfulEvents.has(event.type) && session?.payment_status === "paid") {
    const paymentId = session.metadata?.payment_id;
    const { data: payment, error } = await db.from("proposal_payments")
      .select("id,proposal_id,payment_type,amount_cents,currency,status")
      .eq("id", paymentId)
      .eq("stripe_checkout_session_id", session.id)
      .maybeSingle();
    if (error || !payment) return new Response("Payment record not found", { status: 500 });
    if (session.mode !== "payment" || session.livemode !== false || session.amount_total !== payment.amount_cents ||
      session.currency !== payment.currency || session.metadata?.proposal_id !== payment.proposal_id ||
      session.metadata?.payment_type !== payment.payment_type) {
      return new Response("Checkout details do not match payment record", { status: 400 });
    }
    const { error: updateError } = await db.from("proposal_payments").update({
      status: "paid",
      stripe_payment_intent_id: typeof session.payment_intent === "string" ? session.payment_intent : null,
      paid_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }).eq("id", payment.id).eq("status", "pending");
    if (updateError) return new Response("Could not update payment status", { status: 500 });
  }

  if (event.type === "checkout.session.async_payment_failed") {
    const sessionId = session?.id;
    if (typeof sessionId !== "string") return new Response("Invalid checkout session event", { status: 400 });
    const { error } = await db.from("proposal_payments").update({ status: "failed", updated_at: new Date().toISOString() })
      .eq("stripe_checkout_session_id", sessionId).eq("status", "pending");
    if (error) return new Response("Could not record failed checkout", { status: 500 });
  }

  if (event.type === "checkout.session.expired") {
    const sessionId = session?.id;
    if (typeof sessionId !== "string") return new Response("Invalid checkout session event", { status: 400 });
    const { error } = await db.from("proposal_payments").update({ status: "expired", updated_at: new Date().toISOString() })
      .eq("stripe_checkout_session_id", sessionId).eq("status", "pending");
    if (error) return new Response("Could not expire checkout", { status: 500 });
  }

  const { error: eventError } = await db.from("stripe_webhook_events").insert({ event_id: event.id, event_type: event.type });
  if (eventError?.code === "23505") return new Response("Already processed", { status: 200 });
  if (eventError) return new Response("Could not record event", { status: 500 });
  return new Response("ok", { status: 200 });
});
