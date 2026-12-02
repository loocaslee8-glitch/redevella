import { createPageMetadata } from "@/lib/metadata";

export async function generateMetadata() {
  return createPageMetadata({
    title: "Privacy notice",
    description:
      "Read how Redevella handles information submitted through its website project inquiry form.",
    path: "/privacy",
  });
}

export default function PrivacyLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}
