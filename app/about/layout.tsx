import { createPageMetadata } from "@/lib/metadata";

export async function generateMetadata() {
  return createPageMetadata({
    title: "About Redevella",
    description:
      "Learn about Redevella, an independent website development studio focused on clear communication, careful execution, and practical digital work.",
    path: "/about",
  });
}

export default function AboutLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}
