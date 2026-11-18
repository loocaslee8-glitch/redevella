import { createPageMetadata } from "@/lib/metadata";

export async function generateMetadata() {
  return createPageMetadata({
    title: "Start a website project",
    description:
      "Share your business context, website goals, scope, and priorities through Redevella's structured project inquiry form.",
    path: "/start",
  });
}

export default function StartLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}
