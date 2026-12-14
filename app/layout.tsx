import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { siteName, siteUrl } from "@/lib/seo";
import "./globals.css";

/* Self-hosted variable fonts: no render-blocking Google Fonts request, metric-matched fallbacks, preloaded. */
const archivo = localFont({
  src: "../node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2",
  variable: "--font-archivo",
  weight: "100 900",
  display: "swap",
  preload: true,
  declarations: [{ prop: "font-stretch", value: "62% 125%" }],
});
const geistMono = localFont({
  src: "../node_modules/@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2",
  variable: "--font-geist-mono",
  weight: "100 900",
  display: "swap",
  preload: true,
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: siteName,
  icons: { icon: { url: "/favicon-02one.svg", type: "image/svg+xml", sizes: "any" } },
  robots: { index: true, follow: true },
};
export const viewport: Viewport = { themeColor: "#f5f4f0", colorScheme: "light" };

/* Enables the original intro choreography before first paint and fails open if JS stalls. */
const bootScript = `(function(d,w){var e=d.documentElement;e.classList.add('js');if(w.matchMedia&&w.matchMedia('(prefers-reduced-motion: reduce)').matches)return;e.classList.add('motion');setTimeout(function(){if(!w.__introStarted)e.classList.remove('motion')},4000)})(document,window)`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${archivo.variable} ${geistMono.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: bootScript }} /></head>
      <body>{children}</body>
    </html>
  );
}
