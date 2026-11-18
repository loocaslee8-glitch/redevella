import { createPageMetadata } from "@/lib/metadata";

export async function generateMetadata() {
  return createPageMetadata({
    title: "Website development and redevelopment services",
    description:
      "Explore Redevella's website redevelopment, new website development, performance, accessibility, SEO, lead generation, and ongoing care services.",
    path: "/services",
  });
}

export default function ServicesLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}
