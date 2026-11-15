/**
 * Internationalization groundwork.
 * English is the only published locale today. Add locales only after copy,
 * metadata, validation, and QA have been reviewed by a fluent speaker.
 */
export const DEFAULT_LOCALE = "en" as const;
export const SUPPORTED_LOCALES = [DEFAULT_LOCALE] as const;
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

const RTL_LANGUAGES = new Set(["ar", "fa", "he", "ur"]);

export function getTextDirection(locale: string): "ltr" | "rtl" {
  const language = locale.toLowerCase().split("-")[0];
  return RTL_LANGUAGES.has(language) ? "rtl" : "ltr";
}

export function formatNumber(value: number, locale = DEFAULT_LOCALE, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(locale, options).format(value);
}

export function formatCurrency(value: number, currency: string, locale = DEFAULT_LOCALE): string {
  return new Intl.NumberFormat(locale, { style: "currency", currency }).format(value);
}

export function formatDate(value: Date, locale = DEFAULT_LOCALE, options: Intl.DateTimeFormatOptions = { dateStyle: "medium" }): string {
  return new Intl.DateTimeFormat(locale, options).format(value);
}
