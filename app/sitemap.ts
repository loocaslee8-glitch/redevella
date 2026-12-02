import type { MetadataRoute } from "next";
import {
  DEFAULT_LOCALE,
  PUBLIC_LOCALE_PATHS,
  SEO_READY_LOCALES,
  getLocalizedPath,
} from "@/lib/international";
import { getSiteUrl } from "@/lib/site";

function languageAlternates(path: string): Record<string, string> {
  const siteUrl = getSiteUrl();
  const languages: Record<string, string> = {};

  for (const locale of SEO_READY_LOCALES) {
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

  return SEO_READY_LOCALES.flatMap((locale) =>
    PUBLIC_LOCALE_PATHS.map((route) => ({
      url: new URL(getLocalizedPath(locale, route), siteUrl).toString(),
      changeFrequency: route === "/" ? ("weekly" as const) : ("monthly" as const),
      alternates: { languages: languageAlternates(route) },
    })),
  );
}
