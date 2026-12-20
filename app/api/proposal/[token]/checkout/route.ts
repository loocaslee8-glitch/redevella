import { NextResponse } from "next/server";

export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return NextResponse.json({ error: "Request origin is not allowed." }, { status: 403 });
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{40,60}$/.test(token)) return NextResponse.json({ error: "Proposal not found." }, { status: 404 });
  const body = await request.json().catch(() => null);
  const action = body?.action ?? "checkout";
  if (!body || !["deposit", "balance"].includes(body.paymentType) || !["checkout", "documents"].includes(action)) {
    return NextResponse.json({ error: "Invalid payment request." }, { status: 400 });
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return NextResponse.json({ error: "Payment service is not configured." }, { status: 503 });

  const response = await fetch(`${url}/functions/v1/create-checkout`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: key, Authorization: `Bearer ${key}` },
    body: JSON.stringify({ proposalToken: token, paymentType: body.paymentType, action }),
    cache: "no-store",
  }).catch(() => null);
  if (!response) return NextResponse.json({ error: "Payment service is unavailable." }, { status: 502 });
  const result = await response.json().catch(() => null);
  if (!response.ok) return NextResponse.json({ error: result?.error || "Checkout is unavailable." }, { status: response.status });
  if (action === "documents") {
    const stripeUrl = (url: unknown) => typeof url === "string" && url.startsWith("https://pay.stripe.com/") ? url : null;
    const invoiceUrl = stripeUrl(result?.invoiceUrl);
    const receiptUrl = stripeUrl(result?.receiptUrl);
    if (!invoiceUrl && !receiptUrl) return NextResponse.json({ error: "No payment documents are available." }, { status: 404 });
    return NextResponse.json({ invoiceUrl, receiptUrl }, {
      headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" },
    });
  }
  if (typeof result?.url !== "string" || !result.url.startsWith("https://checkout.stripe.com/")) {
    return NextResponse.json({ error: "Checkout response was invalid." }, { status: 502 });
  }
  return NextResponse.json({ url: result.url }, { headers: { "Cache-Control": "no-store" } });
}
