import { createPageMetadata } from "@/lib/metadata";

export async function generateMetadata() {
  return createPageMetadata({
    title: "Selected work and portfolio",
    description:
      "Explore Redevella's approach to website development. The portfolio will feature real projects as they are completed.",
    path: "/work",
  });
}

export default function WorkLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}
