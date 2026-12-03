/**
 * Shared locale configuration, localized public-route helpers, and formatting.
 * Public marketing pages use locale-prefixed URLs; the private admin/API/proposal
 * surfaces remain outside this localized route set.
 */
export const DEFAULT_LOCALE = "en" as const;

export const SUPPORTED_LOCALES = ["en", "pt", "es", "ar", "de", "fr", "zh-Hans"] as const;
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];


/**
 * Locales approved for search indexing. Add a locale only after its public
 * pages, legal copy, inquiry flow, and RTL behavior (where applicable) have
 * received fluent-speaker and browser review.
 */
export const SEO_READY_LOCALES = ["en"] as const satisfies readonly SupportedLocale[];

export function isSeoReadyLocale(
  locale: string,
): locale is (typeof SEO_READY_LOCALES)[number] {
  return (SEO_READY_LOCALES as readonly string[]).includes(locale);
}

export const LOCALE_NAMES: Record<SupportedLocale, string> = {
  en: "English",
  pt: "Português",
  es: "Español",
  ar: "العربية",
  de: "Deutsch",
  fr: "Français",
  "zh-Hans": "简体中文",
};

export const PUBLIC_LOCALE_PATHS = [
  "/",
  "/services",
  "/pricing",
  "/work",
  "/process",
  "/about",
  "/contact",
  "/start",
  "/privacy",
] as const;

const RTL_LANGUAGES = new Set(["ar", "fa", "he", "ur"]);

export function isSupportedLocale(value: string): value is SupportedLocale {
  return (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

function normalizePathname(pathname: string): string {
  const withLeadingSlash = pathname.startsWith("/") ? pathname : `/${pathname}`;
  const withoutTrailingSlash = withLeadingSlash.replace(/\/+$/, "");
  return withoutTrailingSlash || "/";
}

/** Remove a supported locale prefix while preserving the public route path. */
export function stripLocalePrefix(pathname: string): string {
  const normalized = normalizePathname(pathname);
  const [, firstSegment, ...remainingSegments] = normalized.split("/");

  if (!firstSegment || !isSupportedLocale(firstSegment)) {
    return normalized;
  }

  return normalizePathname(`/${remainingSegments.join("/")}`);
}

export function isLocalizedPublicPath(pathname: string): boolean {
  const normalized = stripLocalePrefix(pathname);
  return (PUBLIC_LOCALE_PATHS as readonly string[]).includes(normalized);
}

/** Return a canonical public path such as /fr/services or /ar. */
export function getLocalizedPath(locale: SupportedLocale, pathname: string): string {
  const normalized = stripLocalePrefix(pathname);
  return `/${locale}${normalized === "/" ? "" : normalized}`;
}

export function getTextDirection(locale: string): "ltr" | "rtl" {
  const language = locale.toLowerCase().split("-")[0];
  return RTL_LANGUAGES.has(language) ? "rtl" : "ltr";
}

export function formatNumber(
  value: number,
  locale: SupportedLocale = DEFAULT_LOCALE,
  options?: Intl.NumberFormatOptions,
): string {
  return new Intl.NumberFormat(locale, options).format(value);
}

export function formatCurrency(
  value: number,
  currency: string,
  locale: SupportedLocale = DEFAULT_LOCALE,
): string {
  return new Intl.NumberFormat(locale, { style: "currency", currency }).format(value);
}

export function formatDate(
  value: Date,
  locale: SupportedLocale = DEFAULT_LOCALE,
  options: Intl.DateTimeFormatOptions = { dateStyle: "medium" },
): string {
  return new Intl.DateTimeFormat(locale, options).format(value);
}
