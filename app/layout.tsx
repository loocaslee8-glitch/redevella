import type { Metadata } from "next";
import "./globals.css";
import "./portal.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { LanguageProvider } from "@/components/language-provider";
import { getSiteUrl } from "@/lib/site";

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Redevella | International Website Development & Redesign",
    template: "%s | Redevella",
  },
  description:
    "Website development, redesign, and practical digital improvements for businesses serving customers across markets.",
  applicationName: "Redevella",
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
  openGraph: {
    title: "Redevella | International Website Development & Redesign",
    description:
      "Clear, practical websites for businesses ready to improve their online presence.",
    type: "website",
    siteName: "Redevella",
    url: siteUrl,
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <LanguageProvider>
          <a className="skip-link" href="#main-content">
            Skip to content
          </a>
          <SiteHeader />
          <main id="main-content">{children}</main>
          <SiteFooter />
        </LanguageProvider>
      </body>
    </html>
  );
}
