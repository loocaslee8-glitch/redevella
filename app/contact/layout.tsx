import { createPageMetadata } from "@/lib/metadata";

export async function generateMetadata() {
  return createPageMetadata({
    title: "Contact Redevella",
    description:
      "Get in touch with Redevella about website development, redesign, and practical improvements for your business.",
    path: "/contact",
  });
}

export default function ContactLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}
