import assert from "node:assert/strict";
import test from "node:test";
import {
  isAllowedSameOriginRequest,
  isJsonContentType,
  readBoundedRequestBody,
  resolveInquiryDeliveryOutcome,
} from "../lib/contact-security.mjs";

test("accepts JSON content types with optional parameters", () => {
  assert.equal(isJsonContentType("application/json"), true);
  assert.equal(isJsonContentType("Application/JSON; charset=utf-8"), true);
  assert.equal(isJsonContentType("text/plain"), false);
  assert.equal(isJsonContentType(null), false);
});

test("reads a request body up to the exact byte limit", async () => {
  const request = new Request("https://redevella.netlify.app/api/contact", {
    method: "POST",
    body: "hello",
  });
  assert.deepEqual(await readBoundedRequestBody(request, 5), {
    ok: true,
    text: "hello",
  });
});

test("stops reading as soon as a streamed request exceeds its byte limit", async () => {
  let cancelled = false;
  const request = {
    body: new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode("1234"));
        controller.enqueue(new TextEncoder().encode("5678"));
      },
      cancel() {
        cancelled = true;
      },
    }),
  };

  assert.deepEqual(await readBoundedRequestBody(request, 5), {
    ok: false,
    reason: "too-large",
  });
  assert.equal(cancelled, true);
});

test("attempts to cancel the reader after a read failure", async () => {
  let cancelled = false;
  const request = {
    body: {
      getReader() {
        return {
          async read() {
            throw new Error("simulated upstream stream failure");
          },
          async cancel() {
            cancelled = true;
          },
        };
      },
    },
  };

  assert.deepEqual(await readBoundedRequestBody(request, 10), {
    ok: false,
    reason: "read-error",
  });
  assert.equal(cancelled, true);
});

test("rejects invalid UTF-8 request bodies", async () => {
  const request = {
    body: new ReadableStream({
      start(controller) {
        controller.enqueue(new Uint8Array([0xff, 0xfe]));
        controller.close();
      },
    }),
  };
  assert.deepEqual(await readBoundedRequestBody(request, 10), {
    ok: false,
    reason: "invalid-encoding",
  });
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
    "https://redevella.netlify.app/",
    "https://redevella.netlify.app/path",
    "https://redevella.netlify.app?next=/",
    " https://redevella.netlify.app",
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

  assert.equal(
    isAllowedSameOriginRequest({
      origin: "   ",
      requestOrigin: "https://redevella.netlify.app/api/contact",
      secFetchSite: "same-origin",
    }),
    false,
    "a present but empty Origin header must not use the Fetch Metadata fallback",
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

test("rejects an invalid server request origin instead of trusting Fetch Metadata", () => {
  for (const requestOrigin of [
    "not a URL",
    "javascript://redevella.netlify.app",
    "ftp://redevella.netlify.app/api/contact",
    "https://user:pass@redevella.netlify.app/api/contact",
    "",
  ]) {
    assert.equal(
      isAllowedSameOriginRequest({
        origin: null,
        requestOrigin,
        secFetchSite: "same-origin",
      }),
      false,
      requestOrigin,
    );
  }
});
