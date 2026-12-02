export type SameOriginRequestContext = {
  origin: string | null;
  requestOrigin: string;
  secFetchSite: string | null;
};

export type BoundedBodyResult =
  | { ok: true; text: string }
  | { ok: false; reason: "too-large" | "read-error" | "invalid-encoding" };

export function isJsonContentType(contentType: string | null): boolean;
export function readBoundedRequestBody(
  request: { body: ReadableStream<Uint8Array> | null },
  maxBytes: number,
): Promise<BoundedBodyResult>;
export function isAllowedSameOriginRequest(context: SameOriginRequestContext): boolean;

export type InquiryDeliveryOutcome = {
  accepted: boolean;
  inquiryStored: boolean;
  notificationAccepted: boolean;
};

export function resolveInquiryDeliveryOutcome(input: {
  storageSaved: boolean;
  notificationAccepted: boolean;
}): InquiryDeliveryOutcome;
