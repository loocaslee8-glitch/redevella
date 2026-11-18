import { createPageMetadata } from "@/lib/metadata";

export async function generateMetadata() {
  return createPageMetadata({
    title: "Our website development process",
    description:
      "Learn how Redevella approaches discovery, planning, design, development, review, and website launch.",
    path: "/process",
  });
}

export default function ProcessLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}
