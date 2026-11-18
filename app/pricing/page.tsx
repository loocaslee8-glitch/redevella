import { createPageMetadata } from "@/lib/metadata";
import PricingContent from "./pricing-content";
import "./pricing.css";

export async function generateMetadata() {
  return createPageMetadata({
    title: "Website packages and pricing",
    description: "Explore Redevella's $200, $400, and $600 website development packages.",
    path: "/pricing",
  });
}

export default function PricingPage() {
  return <PricingContent />;
}
