export function isJsonContentType(contentType) {
  if (typeof contentType !== "string") return false;
  return contentType.split(";", 1)[0].trim().toLowerCase() === "application/json";
}

export function isAllowedSameOriginRequest({ origin, requestOrigin, secFetchSite }) {
  if (typeof origin === "string" && origin.trim()) {
    try {
      const received = new URL(origin);
      const expected = new URL(requestOrigin);
      const allowedProtocols = new Set(["http:", "https:"]);

      if (
        !allowedProtocols.has(received.protocol) ||
        !allowedProtocols.has(expected.protocol) ||
        received.username ||
        received.password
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
