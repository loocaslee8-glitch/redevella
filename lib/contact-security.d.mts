export type SameOriginRequestContext = {
  origin: string | null;
  requestOrigin: string;
  secFetchSite: string | null;
};

export function isJsonContentType(contentType: string | null): boolean;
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
