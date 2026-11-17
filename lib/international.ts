/**
 * Shared locale configuration and locale-aware formatting helpers.
 *
 * These six interface languages have first-pass translations in the UI.
 * They are not yet separately addressable or independently indexed pages.
 */
export const DEFAULT_LOCALE = "en" as const;

export const SUPPORTED_LOCALES = ["en", "pt", "es", "ar", "de", "fr"] as const;
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

export const LOCALE_NAMES: Record<SupportedLocale, string> = {
  en: "English",
  pt: "Português",
  es: "Español",
  ar: "العربية",
  de: "Deutsch",
  fr: "Français",
};

const RTL_LANGUAGES = new Set(["ar", "fa", "he", "ur"]);

export function isSupportedLocale(value: string): value is SupportedLocale {
  return (SUPPORTED_LOCALES as readonly string[]).includes(value);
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
