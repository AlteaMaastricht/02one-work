import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://02one.work"),
  title: { default: "02/ONE — From zero to one", template: "%s — 02/ONE" },
  description: "An independent applied AI engineering studio. Turning complex problems into intelligent products, agents and software that works.",
  applicationName: "02/ONE",
  alternates: { canonical: "/" },
  openGraph: { type: "website", url: "https://02one.work", siteName: "02/ONE", title: "02/ONE — From zero to one", description: "Ideas into systems. Systems into products.", images: [{ url: "/og-image.svg", width: 1200, height: 630, alt: "02/ONE — From zero to one" }] },
  twitter: { card: "summary_large_image", title: "02/ONE — From zero to one", description: "Ideas into systems. Systems into products.", images: ["/og-image.svg"] },
  icons: { icon: "/favicon.svg" }, robots: { index: true, follow: true },
};
export const viewport: Viewport = { themeColor: "#0b0d0a", colorScheme: "dark" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
