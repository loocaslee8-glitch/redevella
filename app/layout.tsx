import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";
import "./portal.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { LanguageProvider } from "@/components/language-provider";
import { SkipLink } from "@/components/skip-link";
import { createRootMetadata } from "@/lib/metadata";
import {
  DEFAULT_LOCALE,
  getTextDirection,
  isSupportedLocale,
} from "@/lib/international";

export async function generateMetadata(): Promise<Metadata> {
  return createRootMetadata();
}

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const requestLocale = (await headers()).get("x-redevella-locale");
  const initialLocale =
    requestLocale && isSupportedLocale(requestLocale)
      ? requestLocale
      : DEFAULT_LOCALE;

  return (
    <html lang={initialLocale} dir={getTextDirection(initialLocale)}>
      <body>
        <LanguageProvider initialLocale={initialLocale}>
          <SkipLink />
          <SiteHeader />
          <main id="main-content" tabIndex={-1}>{children}</main>
          <SiteFooter />
        </LanguageProvider>
      </body>
    </html>
  );
}
