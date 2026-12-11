import type { MetadataRoute } from "next";
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: "https://02one.work", lastModified: new Date("2026-12-11"), changeFrequency: "monthly", priority: 1 }];
}
