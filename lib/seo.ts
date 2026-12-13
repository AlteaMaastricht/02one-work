import type { Metadata } from "next";

export const siteName = "02/ONE.work";
export const siteUrl = "https://02one.work/";
export const homeTitle = `${siteName} — Applied AI, Workflow Automation & Optimization`;
export const homeDescription =
  "Explore applied AI and business analytics projects from 02/ONE.work, including tender screening, workflow automation, anomaly detection and route optimization.";

export function pageMetadata(title: string, description: string, path: string, project?: { slug: string; title: string }): Metadata {
  const image = {
    url: `/social/${project?.slug ?? "02one-work"}.png`,
    width: 1200,
    height: 630,
    type: "image/png",
    alt: project ? `${project.title} — ${siteName} case study` : "02/ONE.work — Applied AI and data-driven decisions",
  };

  return {
    title,
    description,
    alternates: { canonical: path },
    robots: { index: true, follow: true, "max-image-preview": "large" },
    openGraph: { type: "website", siteName, url: path, title, description, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}
