import type { MetadataRoute } from "next";

const publicRoutes = ["/", "/services", "/work", "/process", "/about", "/contact", "/start", "/privacy"];

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://redevella.netlify.app";
  const baseUrl = new URL(siteUrl);
  return publicRoutes.map((route) => ({
    url: new URL(route, baseUrl).toString(),
    changeFrequency: route === "/" ? "weekly" : "monthly",
  }));
}
