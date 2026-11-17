export const COMMERCIAL_PACKAGES = [
  {
    id: "essential",
    name: "Essential",
    amountCents: 20000,
    priceLabel: "$200",
    summary: "A focused one-page website for a clear, simple offer.",
    scope: ["One custom-designed page", "Responsive layout", "Contact call to action", "Basic page metadata"],
  },
  {
    id: "business",
    name: "Business",
    amountCents: 40000,
    priceLabel: "$400",
    summary: "A compact multi-page website for an established business.",
    scope: ["Up to five pages", "Responsive custom layout", "Contact inquiry form", "Basic on-page SEO"],
  },
  {
    id: "growth",
    name: "Growth",
    amountCents: 60000,
    priceLabel: "$600",
    summary: "A broader website with room for more services and content.",
    scope: ["Up to eight pages", "Responsive custom layout", "Contact inquiry form", "Basic on-page SEO"],
  },
] as const;

export type PackageId = (typeof COMMERCIAL_PACKAGES)[number]["id"];
export type CommercialPackage = (typeof COMMERCIAL_PACKAGES)[number];

export function getCommercialPackage(value: string): CommercialPackage | undefined {
  return COMMERCIAL_PACKAGES.find((item) => item.id === value);
}

export const PROPOSAL_STATUSES = ["draft", "sent", "accepted", "declined", "expired"] as const;
export type ProposalStatus = (typeof PROPOSAL_STATUSES)[number];

export const PROPOSAL_STATUS_TRANSITIONS: Record<ProposalStatus, readonly ProposalStatus[]> = {
  draft: ["sent"],
  sent: ["accepted", "declined", "expired"],
  accepted: [],
  declined: [],
  expired: [],
};

export function canTransitionProposalStatus(from: ProposalStatus, to: ProposalStatus): boolean {
  return PROPOSAL_STATUS_TRANSITIONS[from].includes(to);
}

export const PAYMENT_STATUSES = ["not_started", "pending", "paid", "failed", "refunded"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export type PaymentRecord = {
  proposalId: string;
  status: PaymentStatus;
  amountCents: number;
  currency: "USD";
  provider: "manual" | "stripe";
  providerReference?: string;
  createdAt: string;
  updatedAt: string;
};
