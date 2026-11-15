import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 32_000;
const EMAIL_PATTERN = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/;

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");

  // Browsers send Origin for this same-origin form POST. Reject malformed or cross-site origins.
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
  const brief = typeof data.brief === "string" ? data.brief.trim() : "";
  const honeypot = typeof data.website === "string" ? data.website.trim() : "";

  // Quietly accept bot-filled honeypot submissions without sending mail.
  if (honeypot) return NextResponse.json({ ok: true });

  if (!company || company.length > 160) {
    return NextResponse.json({ error: "Please provide a valid company name." }, { status: 400 });
  }
  if (!EMAIL_PATTERN.test(email) || email.length > 254) {
    return NextResponse.json({ error: "Please provide a valid email address." }, { status: 400 });
  }
  if (contact.length > 160 || !brief || brief.length > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Please review your project details and try again." }, { status: 400 });
  }
  if (data.consent !== true) {
    return NextResponse.json({ error: "Please confirm consent before sending your inquiry." }, { status: 400 });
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
        subject: `New Redevella project inquiry — ${company.replace(/[\\r\\n]/g, " ")}`,
        text: `New project inquiry from ${company}\\nContact: ${contact || "Not provided"}\\nReply to: ${email}\\n\\n--- Project brief ---\\n\\n${brief}`,
      }),
      cache: "no-store",
    });

    if (!response.ok) {
      // Do not expose provider response bodies or credentials to the browser.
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

  return NextResponse.json({ ok: true });
}
