import type { MetadataRoute } from "next";
import {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  getLocalizedPath,
} from "@/lib/international";
import { getSiteUrl } from "@/lib/site";

const publicRoutes = [
  "/",
  "/services",
  "/pricing",
  "/work",
  "/process",
  "/about",
  "/contact",
  "/start",
  "/privacy",
];

function languageAlternates(path: string): Record<string, string> {
  const siteUrl = getSiteUrl();
  const languages: Record<string, string> = {};

  for (const locale of SUPPORTED_LOCALES) {
    languages[locale] = new URL(getLocalizedPath(locale, path), siteUrl).toString();
  }

  languages["x-default"] = new URL(
    getLocalizedPath(DEFAULT_LOCALE, path),
    siteUrl,
  ).toString();

  return languages;
}

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();

  return SUPPORTED_LOCALES.flatMap((locale) =>
    publicRoutes.map((route) => ({
      url: new URL(getLocalizedPath(locale, route), siteUrl).toString(),
      changeFrequency: route === "/" ? ("weekly" as const) : ("monthly" as const),
      alternates: { languages: languageAlternates(route) },
    })),
  );
}
