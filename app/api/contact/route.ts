import { NextRequest, NextResponse } from "next/server";
import { getCommercialPackage } from "@/lib/commercial";
import { getPublicClient } from "@/lib/proposal-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 32_000;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");

  if (origin && host) {
    try {
      if (new URL(origin).host.toLowerCase() !== host.toLowerCase()) {
        return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
  }

  const declaredLength = Number(request.headers.get("content-length") || 0);
  if (declaredLength > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "The project brief is too large." }, { status: 413 });
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  if (new TextEncoder().encode(rawBody).byteLength > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "The project brief is too large." }, { status: 413 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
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
  if ((packageId && !selectedPackage) || contact.length > 160 || !brief || brief.length > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Please review your project details and try again." }, { status: 400 });
  }
  if (data.consent !== true) {
    return NextResponse.json({ error: "Please confirm consent before sending your inquiry." }, { status: 400 });
  }

  if ((process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL) && (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)) {
    try {
      const supabase = getPublicClient();
      const { error } = await supabase.rpc("create_project_inquiry", {
        p_client_name: contact || company,
        p_client_email: email,
        p_company: company,
        p_inquiry: { brief, packageId, submittedAt: new Date().toISOString() },
      });
      if (error) return NextResponse.json({ error: "We could not save your inquiry. Please try again later." }, { status: 503 });
    } catch {
      return NextResponse.json({ error: "Project storage is unavailable. Please try again later." }, { status: 503 });
    }
  }

  const apiKey = process.env.RESEND_API_KEY;
  const recipient = process.env.CONTACT_TO_EMAIL;
  const sender = process.env.CONTACT_FROM_EMAIL;

  if (!apiKey || !recipient || !sender) {
    return NextResponse.json(
      { error: "Project inquiries are not configured yet. Please try again later." },
      { status: 503 },
    );
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: sender,
        to: [recipient],
        reply_to: email,
        subject: `New Redevella project inquiry — ${company.replace(/[\r\n]/g, " ")}`,
        text: `New project inquiry from ${company}\nContact: ${contact || "Not provided"}\nReply to: ${email}\nPackage interest: ${selectedPackage ? selectedPackage.name + " (" + selectedPackage.priceLabel + " USD)" : "No package selected"}\n\n--- Project brief ---\n\n${brief}`,
      }),
      cache: "no-store",
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: "We couldn't send your inquiry right now. Please try again later." },
        { status: 502 },
      );
    }
  } catch {
    return NextResponse.json(
      { error: "Email delivery is temporarily unavailable. Please try again later." },
      { status: 502 },
    );
  }

  const confirmationSender = process.env.CONTACT_CONFIRMATION_FROM_EMAIL || sender;
  let confirmationEmailSent = false;

  try {
    const confirmationResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: confirmationSender,
        to: [email],
        subject: "We received your Redevella project inquiry",
        text: "Hello " + (contact || company) + ",\n\n" +
          "Thank you for contacting Redevella. We have received your project inquiry and brief.\n\n" +
          (selectedPackage ? "Package of interest: " + selectedPackage.name + " — " + selectedPackage.priceLabel + " USD.\n\n" : "") +
          "We will review the details and follow up with a written proposal covering the agreed scope, timing, and final price. This inquiry does not create a booking or request payment. No payment has been taken.\n\n" +
          "You can reply to this email if you would like to add context.\n\nRedevella\n",
      }),
      cache: "no-store",
    });
    confirmationEmailSent = confirmationResponse.ok;
  } catch {
    // The inquiry has already reached Redevella; keep the success response and report the receipt-email result.
  }

  return NextResponse.json({ ok: true, confirmationEmailSent });
}

