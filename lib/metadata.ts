import type { Metadata } from "next";
import { headers } from "next/headers";
import {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  getLocalizedPath,
  isSupportedLocale,
  type SupportedLocale,
} from "@/lib/international";
import { getSiteUrl } from "@/lib/site";

type PageMetadataInput = {
  title: string;
  description: string;
  path: string;
};

async function getRequestLocale(): Promise<SupportedLocale> {
  const requestLocale = (await headers()).get("x-redevella-locale");
  return requestLocale && isSupportedLocale(requestLocale)
    ? requestLocale
    : DEFAULT_LOCALE;
}

function createLocalizedAlternates(path: string, locale: SupportedLocale) {
  const siteUrl = getSiteUrl();
  const languages: Record<string, string> = {};

  for (const supportedLocale of SUPPORTED_LOCALES) {
    languages[supportedLocale] = new URL(
      getLocalizedPath(supportedLocale, path),
      siteUrl,
    ).toString();
  }

  languages["x-default"] = new URL(
    getLocalizedPath(DEFAULT_LOCALE, path),
    siteUrl,
  ).toString();

  return {
    canonical: new URL(getLocalizedPath(locale, path), siteUrl).toString(),
    languages,
  };
}

export async function createPageMetadata({
  title,
  description,
  path,
}: PageMetadataInput): Promise<Metadata> {
  const locale = await getRequestLocale();
  const alternates = createLocalizedAlternates(path, locale);
  const canonical = alternates.canonical;

  return {
    title,
    description,
    alternates,
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: "Redevella",
      type: "website",
    },
  };
}

export async function createRootMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  const title = "Redevella | International Website Development & Redesign";
  const description =
    "Website development, redesign, and practical digital improvements for businesses serving customers across markets.";
  const alternates = createLocalizedAlternates("/", locale);

  return {
    metadataBase: new URL(getSiteUrl()),
    title: {
      default: title,
      template: "%s | Redevella",
    },
    description,
    applicationName: "Redevella",
    alternates,
    robots: { index: true, follow: true },
    openGraph: {
      title,
      description,
      type: "website",
      siteName: "Redevella",
      url: alternates.canonical,
    },
  };
}
