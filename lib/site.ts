/**
 * Canonical public origin used by metadata, robots.txt, and sitemap.xml.
 * The Netlify URL is the current public fallback until a custom domain is configured.
 */
export const DEFAULT_SITE_URL = "https://redevella.netlify.app";

export function getSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!configured) return DEFAULT_SITE_URL;

  try {
    const url = new URL(configured);
    if (url.protocol !== "https:" && url.hostname !== "localhost") {
      return DEFAULT_SITE_URL;
    }
    return url.origin;
  } catch {
    return DEFAULT_SITE_URL;
  }
}
