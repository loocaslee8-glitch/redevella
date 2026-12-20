import { createCipheriv, createDecipheriv, createHash, randomBytes, randomUUID } from "node:crypto";

const digest = value => createHash("sha256").update(value).digest("hex");
const response = (http, error, extra = {}) => ({ http, body: { error, ...extra } });
const success = (status, confirmed) => ({ http: 200, body: { ok: true, status, confirmed } });
const unconfirmed = { status: "sent", confirmed: false };

function encrypt(payload, key, proposalId) {
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, nonce);
  cipher.setAAD(Buffer.from("redevella/proposal-delivery/v1/" + proposalId));
  const ciphertext = Buffer.concat([cipher.update(payload, "utf8"), cipher.final()]);
  return Buffer.concat([nonce, cipher.getAuthTag(), ciphertext]).toString("base64url");
}

function decrypt(value, key, proposalId) {
  const bytes = Buffer.from(value, "base64url");
  const cipher = createDecipheriv("aes-256-gcm", key, bytes.subarray(0, 12));
  cipher.setAAD(Buffer.from("redevella/proposal-delivery/v1/" + proposalId));
  cipher.setAuthTag(bytes.subarray(12, 28));
  return Buffer.concat([cipher.update(bytes.subarray(28)), cipher.final()]).toString("utf8");
}

export async function deliverApprovedProposal({
  rpc, fetchEmail = fetch, proposalId, draft, retry, apiKey, from, encryptionKey,
  siteUrl, clock = Date.now,
}) {
  if (!apiKey || !encryptionKey || !/^[0-9a-f]{64}$/i.test(encryptionKey) || (!retry && !from)) {
    return response(503, "Proposal email is not configured. Check the server-only delivery settings.");
  }
  const key = Buffer.from(encryptionKey, "hex");
  const leaseId = randomUUID();
  let tokenHash = null;
  let encryptedPayload = null;
  let attemptId = null;
  if (!retry && draft) {
    const token = randomBytes(32).toString("base64url");
    tokenHash = digest(token);
    attemptId = randomUUID();
    encryptedPayload = encrypt(JSON.stringify({
      from, to: [draft.clientEmail], subject: "Your Redevella project proposal",
      text: "Hello " + draft.clientName + ",\n\nVersion " + draft.version + " of your proposal is ready." +
        "\n\nReview and respond: " + siteUrl + "/proposal/" + token +
        "\nDownload the PDF: " + siteUrl + "/api/proposal/" + token + "/pdf" +
        "\n\nThese links are private. If the direct download cannot display all characters, open the proposal and choose Print or save as PDF.\n\nRedevella",
      tags: [{ name: "proposal_attempt", value: attemptId }],
    }), key, proposalId);
  }

  let claim;
  try {
    const result = await rpc("claim_proposal_delivery", {
      p_proposal_id: proposalId, p_retry: retry, p_attempt_id: attemptId,
      p_lease_id: leaseId, p_token_hash: tokenHash, p_encrypted_payload: encryptedPayload,
      p_provider_key_hash: digest(apiKey),
    });
    if (result.error || !result.data) throw new Error();
    claim = result.data;
  } catch {
    return response(503, "No email was attempted by this request. Reload the proposal to confirm its saved delivery status before doing anything else.");
  }
  if (claim.state === "sent") return success("sent", true);
  if (claim.state === "answered") return success(claim.status, false);
  if (claim.state === "busy") return response(409, "A delivery attempt is still in progress. Wait 90 seconds and reload to check its status.", unconfirmed);
  if (claim.state === "retry_required") return response(409, "Delivery has not been confirmed. Check Resend before deliberately retrying this same attempt.", unconfirmed);
  if (claim.state === "expired" || claim.state === "credential_changed") {
    return response(409, "A safe retry is unavailable. Reconcile this attempt in Resend rather than sending a new copy.", unconfirmed);
  }
  if (claim.state === "missing") return response(404, "Proposal not found.");
  if (claim.state !== "claimed") return response(409, "Only a manually approved proposal or an existing unconfirmed delivery attempt can be sent.");

  const finish = async providerId => {
    try {
      const result = await rpc("finish_proposal_delivery", {
        p_proposal_id: proposalId, p_lease_id: leaseId, p_provider_email_id: providerId,
      });
      return result.error ? null : result.data;
    } catch {
      return null;
    }
  };

  let payload;
  try {
    payload = decrypt(claim.encrypted_payload, key, proposalId);
  } catch {
    await finish(null);
    return response(503, "The stored delivery cannot be reopened with the current encryption key. No new email was attempted. Check the original server configuration.", unconfirmed);
  }

  const cutoff = Date.parse(claim.dispatch_until);
  // Leave time for the bounded HTTP call. The lease runs beyond dispatch_until.
  if (!Number.isFinite(cutoff) || clock() + 8000 >= cutoff) {
    await finish(null);
    return response(409, "The safe dispatch window has closed. Reload and check this attempt before doing anything else.", unconfirmed);
  }

  let providerId;
  try {
    const result = await fetchEmail("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json",
        "Idempotency-Key": "proposal-delivery/" + claim.attempt_id },
      body: payload,
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
      redirect: "error",
    });
    if (result.ok) {
      const data = await result.json();
      if (typeof data?.id === "string" && data.id.length > 0 && data.id.length <= 200) providerId = data.id;
    }
  } catch {
    // A timeout or lost response is ambiguous: never generate another link or auto-retry.
  }
  if (!providerId) {
    const released = await finish(null);
    if (released?.status === "accepted" || released?.status === "declined") return success(released.status, false);
    return response(502, "Resend did not confirm acceptance. Check Resend before using the retry button; the same private link and email will be reused.", unconfirmed);
  }
  const completed = await finish(providerId);
  if (completed?.state !== "confirmed") {
    return response(503, "Resend accepted the email but the saved delivery status could not be confirmed. The link remains usable. Wait 90 seconds and check Resend before retrying.", unconfirmed);
  }
  return success(completed.status, true);
}
