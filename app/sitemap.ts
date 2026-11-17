import type { MetadataRoute } from "next";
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

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = new URL(getSiteUrl());

  return publicRoutes.map((route) => ({
    url: new URL(route, baseUrl).toString(),
    changeFrequency: route === "/" ? "weekly" : "monthly",
  }));
}
