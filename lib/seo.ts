import type { Metadata } from "next";

export const siteName = "02/ONE.work";
export const siteUrl = "https://02one.work/";
export const homeTitle = `${siteName} — Applied AI, Workflow Automation & Optimization`;
export const homeDescription =
  "Applied AI for workflow automation and data-driven decisions. See tender screening, anomaly detection and route optimization projects with public code.";

export function pageMetadata(title: string, description: string, path: string): Metadata {
  const image = {
    url: "/og-image.svg",
    width: 1200,
    height: 630,
    type: "image/svg+xml",
    alt: "02/ONE — From zero to one",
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
