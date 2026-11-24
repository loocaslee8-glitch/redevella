import { NextRequest, NextResponse } from "next/server";
import { getCommercialPackage } from "@/lib/commercial";
import { getPublicClient } from "@/lib/proposal-server";
import {
  isAllowedSameOriginRequest,
  isJsonContentType,
  readBoundedRequestBody,
  resolveInquiryDeliveryOutcome,
} from "@/lib/contact-security.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 32_000;
const MAX_BRIEF_CHARACTERS = 24_000;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: NextRequest) {
  const allowedOrigin = isAllowedSameOriginRequest({
    origin: request.headers.get("origin"),
    requestOrigin: new URL(request.url).origin,
    secFetchSite: request.headers.get("sec-fetch-site"),
  });

  if (!allowedOrigin) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  if (!isJsonContentType(request.headers.get("content-type"))) {
    return NextResponse.json({ error: "A JSON request body is required." }, { status: 415 });
  }

  const declaredLength = Number(request.headers.get("content-length") || 0);
  if (declaredLength > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "The project brief is too large." }, { status: 413 });
  }

  const body = await readBoundedRequestBody(request, MAX_BODY_BYTES);
  if (!body.ok) {
    const tooLarge = body.reason === "too-large";
    return NextResponse.json(
      { error: tooLarge ? "The project brief is too large." : "Invalid request body." },
      { status: tooLarge ? 413 : 400 },
    );
  }

  let payload: unknown;
  try {
    payload = JSON.parse(body.text);
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const data = payload as Record<string, unknown>;
  const company = typeof data.company === "string" ? data.company.trim() : "";
  const email = typeof data.email === "string" ? data.email.trim() : "";
  const contact = typeof data.contact === "string" ? data.contact.trim() : "";
  const packageId = typeof data.packageId === "string" ? data.packageId : "";
  const selectedPackage = packageId ? getCommercialPackage(packageId) : undefined;
  const brief = typeof data.brief === "string" ? data.brief.trim() : "";
  const honeypot = typeof data.website === "string" ? data.website.trim() : "";

  if (honeypot) return NextResponse.json({ ok: true });

  if (!company || company.length > 160) {
    return NextResponse.json({ error: "Please provide a valid company name." }, { status: 400 });
  }
  if (!EMAIL_PATTERN.test(email) || email.length > 254) {
    return NextResponse.json({ error: "Please provide a valid email address." }, { status: 400 });
  }
  if (
    (packageId && !selectedPackage) ||
    contact.length > 160 ||
    !brief ||
    brief.length > MAX_BRIEF_CHARACTERS
  ) {
    return NextResponse.json({ error: "Please review your project details and try again." }, { status: 400 });
  }
  if (data.consent !== true) {
    return NextResponse.json({ error: "Please confirm consent before sending your inquiry." }, { status: 400 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const supabaseKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const storageRequested = Boolean(supabaseUrl || supabaseKey);
  const storageConfigured = Boolean(supabaseUrl && supabaseKey);
  let inquiryStored = false;

  if (storageConfigured) {
    try {
      const supabase = getPublicClient();
      const { error } = await supabase.rpc("create_project_inquiry", {
        p_client_name: contact || company,
        p_client_email: email,
        p_company: company,
        p_inquiry: { brief, packageId, submittedAt: new Date().toISOString() },
      });
      inquiryStored = !error;
    } catch {
      inquiryStored = false;
    }
  }

  const apiKey = process.env.RESEND_API_KEY;
  const recipient = process.env.CONTACT_TO_EMAIL;
  const sender = process.env.CONTACT_FROM_EMAIL;
  let notificationAccepted = false;

  if (apiKey && recipient && sender) {
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + apiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: sender,
          to: [recipient],
          reply_to: email,
          subject: "New Redevella project inquiry — " + company.replace(/[\r\n]/g, " "),
          text:
            "New project inquiry from " + company +
            "\nContact: " + (contact || "Not provided") +
            "\nReply to: " + email +
            "\nPackage interest: " +
            (selectedPackage
              ? selectedPackage.name + " (" + selectedPackage.priceLabel + " USD)"
              : "No package selected") +
            "\n\n--- Project brief ---\n\n" + brief,
        }),
        cache: "no-store",
      });
      notificationAccepted = response.ok;
    } catch {
      notificationAccepted = false;
    }
  }

  const delivery = resolveInquiryDeliveryOutcome({
    storageSaved: inquiryStored,
    notificationAccepted,
  });

  if (!delivery.accepted) {
    return NextResponse.json(
      { error: "We couldn't deliver or save your inquiry right now. Please try again later." },
      { status: 503 },
    );
  }

  // Customer receipts require an explicitly configured sender. Do not fall back
  // to Resend's shared onboarding sender, which is restricted to account-owner tests.
  const confirmationSender = process.env.CONTACT_CONFIRMATION_FROM_EMAIL;
  let confirmationEmailAccepted = false;

  if (apiKey && confirmationSender) {
    try {
      const confirmationResponse = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + apiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: confirmationSender,
          to: [email],
          subject: "We received your Redevella project inquiry",
          text:
            "Hello " + (contact || company) + ",\n\n" +
            "Thank you for contacting Redevella. We have received your project inquiry and brief.\n\n" +
            (selectedPackage
              ? "Package of interest: " + selectedPackage.name + " — " + selectedPackage.priceLabel + " USD.\n\n"
              : "") +
            "We will review the details and follow up with a written proposal covering the agreed scope, timing, and final price. This inquiry does not create a booking or request payment. No payment has been taken.\n\n" +
            "You can reply to this email if you would like to add context.\n\nRedevella\n",
        }),
        cache: "no-store",
      });
      confirmationEmailAccepted = confirmationResponse.ok;
    } catch {
      confirmationEmailAccepted = false;
    }
  }

  return NextResponse.json({
    ok: true,
    inquiryStored,
    storageWarning: storageRequested && !inquiryStored,
    notificationAccepted,
    confirmationEmailAccepted,
  });
}
