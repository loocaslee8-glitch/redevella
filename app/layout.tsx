import type { Metadata } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

export const metadata: Metadata = {
  metadataBase: siteUrl ? new URL(siteUrl) : undefined,
  title: {
    default: "Redevella — Thoughtful websites, built around your business",
    template: "%s | Redevella",
  },
  description:
    "Website redevelopment and development for businesses ready for a clearer, more effective online presence.",
  applicationName: "Redevella",
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: "Redevella — Thoughtful websites, built around your business",
    description: "A considered approach to website development and redevelopment.",
    type: "website",
    siteName: "Redevella",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main-content">Skip to content</a>
        <SiteHeader />
        <main id="main-content">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
