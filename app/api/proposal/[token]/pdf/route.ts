import { NextResponse } from "next/server";
import { generateProposalPdf } from "@/lib/proposal-pdf.mjs";
import { getPublicClient } from "@/lib/proposal-server";

const privateHeaders = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" };

export async function GET(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{40,60}$/.test(token)) {
    return new NextResponse("Not found", { status: 404, headers: privateHeaders });
  }
  const db = getPublicClient();
  const { data: proposal } = await db.rpc("get_client_proposal", { p_token: token });
  if (!proposal) return new NextResponse("Not found", { status: 404, headers: privateHeaders });

  const bytes = await generateProposalPdf(proposal);
  if (!bytes) {
    return new NextResponse(
      "This proposal contains characters the direct PDF cannot display. Return to the proposal and choose Print or save as PDF to preserve the complete text.",
      { status: 422, headers: { ...privateHeaders, "Content-Type": "text/plain; charset=utf-8" } },
    );
  }

  const body = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(body).set(bytes);
  return new NextResponse(body, {
    headers: {
      ...privateHeaders,
      "Content-Type": "application/pdf",
      "Content-Disposition": "attachment; filename=redevella-proposal.pdf",
    },
  });
}
