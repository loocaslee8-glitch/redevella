import { createPageMetadata } from "@/lib/metadata";

export async function generateMetadata() {
  return createPageMetadata({
    title: "Selected work and portfolio",
    description:
      "Explore two fictional website redesigns by Redevella and the choices behind them.",
    path: "/work",
  });
}

export default function WorkLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}
