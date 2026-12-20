import assert from "node:assert/strict";
import test from "node:test";
import { createHash } from "node:crypto";
import { deliverApprovedProposal } from "../lib/proposal-delivery.mjs";

function fixture() {
  const now = Date.parse("2030-01-01T00:00:00Z");
  const db = { status: "approved", projectStatus: "draft", onHold: null, sent: false, tokenHash: null };
  let prepared;
  let lease;
  let providerReject = false;
  let providerNetworkLoss = false;
  let failPrepare = false;
  let failFinish = false;
  let providerWait;
  let cutoff = now + 60_000;
  const mail = [];
  const key = "ab".repeat(32);
  const rpc = async (name, input) => {
    const result = data => ({ data, error: null });
    if (name === "claim_proposal_delivery") {
      if (failPrepare) return { error: "database unavailable" };
      if (["accepted", "declined"].includes(db.status)) return result({ state: "answered", status: db.status });
      if (db.sent) return result({ state: "sent" });
      if (lease) return result({ state: "busy" });
      if (prepared && cutoff <= now) return result({ state: "expired" });
      if (prepared && !input.p_retry) return result({ state: "retry_required" });
      if (!prepared && input.p_retry) return result({ state: "nothing_to_retry" });
      if (prepared && input.p_provider_key_hash !== prepared.providerKeyHash) return result({ state: "credential_changed" });
      if (!prepared) {
        assert.equal(db.status, "approved");
        db.status = "sent";
        db.projectStatus = "awaiting_acceptance";
        db.tokenHash = input.p_token_hash;
        prepared = {
          attempt_id: input.p_attempt_id, encrypted_payload: input.p_encrypted_payload,
          providerKeyHash: input.p_provider_key_hash,
        };
      }
      lease = input.p_lease_id;
      return result({ state: "claimed", ...prepared, dispatch_until: new Date(cutoff).toISOString() });
    }
    assert.equal(name, "finish_proposal_delivery");
    if (failFinish) return { error: "database unavailable" };
    if (lease !== input.p_lease_id) return result({ state: "stale" });
    lease = null;
    if (!input.p_provider_email_id) return result({ state: "released", status: db.status });
    db.sent = true;
    prepared.encrypted_payload = null;
    return result({ state: "confirmed", status: db.status });
  };
  const fetchEmail = async (_, input) => {
    const email = JSON.parse(input.body);
    const token = email.text.match(/\/proposal\/([A-Za-z0-9_-]{43})/)[1];
    assert.equal(db.tokenHash, createHash("sha256").update(token).digest("hex"));
    assert.ok(!prepared.encrypted_payload.includes(token), "must not store clear bearer token");
    assert.equal(db.projectStatus, "awaiting_acceptance");
    mail.push({ body: input.body, idempotencyKey: input.headers["Idempotency-Key"] });
    if (providerWait) await providerWait;
    if (providerNetworkLoss) throw new Error("response lost");
    return providerReject ? Response.json({}, { status: 429 }) : Response.json({ id: "test-resend-id" });
  };
  return {
    db, mail,
    failPrepare: () => { failPrepare = true; },
    failFinish: () => { failFinish = true; },
    expireLease: () => { lease = null; },
    expireAttempt: () => { cutoff = now - 1; },
    recoverFinish: () => { failFinish = false; },
    setReject: value => { providerReject = value; },
    setNetworkLoss: value => { providerNetworkLoss = value; },
    waitProvider: promise => { providerWait = promise; },
    send: options => deliverApprovedProposal({
      proposalId: "ab76e9d1-6374-4914-aced-75db499d277c",
      draft: { clientName: "Client", clientEmail: "owned@example.test", version: 1 },
      retry: false, rpc, fetchEmail, apiKey: "fixture-provider-key",
      from: "studio@example.test", siteUrl: "https://redevella.example.test", encryptionKey: key,
      clock: () => now, ...options,
    }),
  };
}

test("no provider call if saving the private link fails", async () => {
  const f = fixture();
  f.failPrepare();
  assert.equal((await f.send()).http, 503);
  assert.equal(f.db.status, "approved");
  assert.equal(f.mail.length, 0);
});

test("overlapping send never posts a second provider request or replaces the link", async () => {
  const f = fixture();
  let resume;
  f.waitProvider(new Promise(resolve => { resume = resolve; }));
  const sending = f.send();
  assert.equal((await f.send()).http, 409);
  assert.equal(f.mail.length, 1);
  resume();
  assert.equal((await sending).body.confirmed, true);
  assert.equal((await f.send()).body.confirmed, true);
  assert.equal(f.mail.length, 1);
});

test("provider failure requires explicit retry, which sends identical bytes and key", async () => {
  const f = fixture();
  f.setReject(true);
  assert.equal((await f.send()).http, 502);
  assert.equal((await f.send()).http, 409);
  f.setReject(false);
  assert.equal((await f.send({ retry: true, from: "changed@example.test", siteUrl: "https://changed.example.test" })).http, 200);
  assert.deepEqual(f.mail[0], f.mail[1]);
});

test("unknown provider response cannot trigger a blind resend after the retry window", async () => {
  const f = fixture();
  f.setNetworkLoss(true);
  assert.equal((await f.send()).http, 502);
  f.expireAttempt();
  assert.equal((await f.send({ retry: true })).http, 409);
  assert.equal(f.mail.length, 1);
});

test("post-provider database failure preserves the usable token and resends nothing new", async () => {
  const f = fixture();
  f.failFinish();
  assert.equal((await f.send()).http, 503);
  const hash = f.db.tokenHash;
  assert.equal((await f.send({ retry: true })).http, 409);
  f.expireLease();
  f.recoverFinish();
  assert.equal((await f.send({ retry: true })).body.confirmed, true);
  assert.equal(f.db.tokenHash, hash);
  assert.deepEqual(f.mail[0], f.mail[1]);
});

test("a provider reply cannot overwrite customer acceptance or resend after it", async () => {
  const f = fixture();
  let resume;
  f.waitProvider(new Promise(resolve => { resume = resolve; }));
  const sending = f.send();
  await Promise.resolve();
  assert.equal(f.mail.length, 1);
  f.db.status = "accepted";
  f.db.projectStatus = "accepted";
  resume();
  assert.equal((await sending).body.status, "accepted");
  assert.equal(f.db.projectStatus, "accepted");
  await f.send({ retry: true });
  assert.equal(f.mail.length, 1);
});

test("provider credential or payload encryption rotation cannot send under a different configuration", async () => {
  const f = fixture();
  f.setNetworkLoss(true);
  assert.equal((await f.send()).http, 502);
  assert.equal((await f.send({ retry: true, apiKey: "different-provider-account" })).http, 409);
  assert.equal((await f.send({ retry: true, encryptionKey: "cd".repeat(32) })).http, 503);
  assert.equal(f.mail.length, 1);
});
