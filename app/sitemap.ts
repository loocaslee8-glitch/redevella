import type { MetadataRoute } from "next";

const publicRoutes = ["", "/services", "/work", "/process", "/about", "/contact", "/start"];

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

  // Never publish placeholder or guessed canonical URLs.
  if (!siteUrl) return [];

  const baseUrl = new URL(siteUrl);
  return publicRoutes.map((route) => ({ url: new URL(route, baseUrl).toString() }));
}
