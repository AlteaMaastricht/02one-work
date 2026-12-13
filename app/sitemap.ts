import type { MetadataRoute } from "next";
import { caseStudies } from "@/lib/case-studies";

export const dynamic = "force-static";
export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", ...Object.keys(caseStudies).map((slug) => `/work/${slug}/`)].map((path) => ({
    url: new URL(path, "https://02one.work").href,
    changeFrequency: "monthly",
    priority: path === "/" ? 1 : 0.8,
  }));
}
