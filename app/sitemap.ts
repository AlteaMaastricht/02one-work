import type { MetadataRoute } from "next";
import { projectPath, projects } from "@/lib/projects";
import { siteUrl } from "@/lib/seo";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: siteUrl },
    ...projects.map(({ slug }) => ({ url: new URL(projectPath(slug), siteUrl).href })),
  ];
}
