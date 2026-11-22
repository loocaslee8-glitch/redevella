import assert from "node:assert/strict";
import test from "node:test";
import {
  isAllowedSameOriginRequest,
  isJsonContentType,
  resolveInquiryDeliveryOutcome,
} from "../lib/contact-security.mjs";

test("accepts JSON content types with optional parameters", () => {
  assert.equal(isJsonContentType("application/json"), true);
  assert.equal(isJsonContentType("Application/JSON; charset=utf-8"), true);
  assert.equal(isJsonContentType("text/plain"), false);
  assert.equal(isJsonContentType(null), false);
});

test("accepts an exact same-origin Origin header", () => {
  assert.equal(
    isAllowedSameOriginRequest({
      origin: "https://redevella.netlify.app",
      requestOrigin: "https://redevella.netlify.app/api/contact",
      secFetchSite: "same-origin",
    }),
    true,
  );
});

test("rejects cross-origin, malformed, and non-web origins", () => {
  for (const origin of [
    "https://attacker.example",
    "http://redevella.netlify.app",
    "https://redevella.netlify.app:444",
    "not a URL",
    "null",
    "javascript://redevella.netlify.app",
    "https://user:pass@redevella.netlify.app",
  ]) {
    assert.equal(
      isAllowedSameOriginRequest({
        origin,
        requestOrigin: "https://redevella.netlify.app/api/contact",
        secFetchSite: "same-origin",
      }),
      false,
      origin,
    );
  }
});

test("uses Fetch Metadata only when the Origin header is absent", () => {
  assert.equal(
    isAllowedSameOriginRequest({
      origin: null,
      requestOrigin: "https://redevella.netlify.app/api/contact",
      secFetchSite: "same-origin",
    }),
    true,
  );

  for (const secFetchSite of [null, "same-site", "cross-site", "none"]) {
    assert.equal(
      isAllowedSameOriginRequest({
        origin: null,
        requestOrigin: "https://redevella.netlify.app/api/contact",
        secFetchSite,
      }),
      false,
      String(secFetchSite),
    );
  }

  assert.equal(
    isAllowedSameOriginRequest({
      origin: "https://attacker.example",
      requestOrigin: "https://redevella.netlify.app/api/contact",
      secFetchSite: "same-origin",
    }),
    false,
  );
});

test("an inquiry is accepted when either durable delivery channel succeeds", () => {
  assert.deepEqual(
    resolveInquiryDeliveryOutcome({ storageSaved: true, notificationAccepted: true }),
    { accepted: true, inquiryStored: true, notificationAccepted: true },
  );
  assert.deepEqual(
    resolveInquiryDeliveryOutcome({ storageSaved: true, notificationAccepted: false }),
    { accepted: true, inquiryStored: true, notificationAccepted: false },
  );
  assert.deepEqual(
    resolveInquiryDeliveryOutcome({ storageSaved: false, notificationAccepted: true }),
    { accepted: true, inquiryStored: false, notificationAccepted: true },
  );
  assert.deepEqual(
    resolveInquiryDeliveryOutcome({ storageSaved: false, notificationAccepted: false }),
    { accepted: false, inquiryStored: false, notificationAccepted: false },
  );
});
