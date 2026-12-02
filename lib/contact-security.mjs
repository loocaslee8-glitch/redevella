export function isJsonContentType(contentType) {
  if (typeof contentType !== "string") return false;
  return contentType.split(";", 1)[0].trim().toLowerCase() === "application/json";
}

export async function readBoundedRequestBody(request, maxBytes) {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 0) {
    throw new RangeError("maxBytes must be a non-negative safe integer.");
  }

  const reader = request.body?.getReader();
  if (!reader) return { ok: true, text: "" };

  const chunks = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;

      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel().catch(() => {});
        return { ok: false, reason: "too-large" };
      }
      chunks.push(value);
    }
  } catch {
    await reader.cancel().catch(() => {});
    return { ok: false, reason: "read-error" };
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    return { ok: true, text: new TextDecoder("utf-8", { fatal: true }).decode(bytes) };
  } catch {
    return { ok: false, reason: "invalid-encoding" };
  }
}

export function isAllowedSameOriginRequest({ origin, requestOrigin, secFetchSite }) {
  let expected;
  try {
    expected = new URL(requestOrigin);
    if (
      !new Set(["http:", "https:"]).has(expected.protocol) ||
      expected.username ||
      expected.password
    ) {
      return false;
    }
  } catch {
    return false;
  }

  if (typeof origin === "string") {
    if (!origin.trim()) return false;
    try {
      const received = new URL(origin);
      if (
        !new Set(["http:", "https:"]).has(received.protocol) ||
        received.username ||
        received.password ||
        origin !== origin.trim() ||
        origin !== received.origin
      ) {
        return false;
      }
      return received.origin === expected.origin;
    } catch {
      return false;
    }
  }

  return secFetchSite === "same-origin";
}

export function resolveInquiryDeliveryOutcome({ storageSaved, notificationAccepted }) {
  const inquiryStored = storageSaved === true;
  const emailAccepted = notificationAccepted === true;

  return {
    accepted: inquiryStored || emailAccepted,
    inquiryStored,
    notificationAccepted: emailAccepted,
  };
}
