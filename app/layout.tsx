import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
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
  metadataBase: new URL("https://02one.work"),
  title: { default: "02/ONE — From zero to one", template: "%s — 02/ONE" },
  description: "An independent applied AI engineering studio. Turning complex problems into intelligent products, agents and software that works.",
  applicationName: "02/ONE",
  alternates: { canonical: "/" },
  openGraph: { type: "website", url: "https://02one.work", siteName: "02/ONE", title: "02/ONE — From zero to one", description: "Ideas into systems. Systems into products.", images: [{ url: "/og-image.png", width: 1200, height: 630, type: "image/png", alt: "02/ONE — From zero to one" }] },
  twitter: { card: "summary_large_image", title: "02/ONE — From zero to one", description: "Ideas into systems. Systems into products.", images: ["/og-image.png"] },
  robots: { index: true, follow: true },
};
export const viewport: Viewport = { themeColor: "#f5f4f0", colorScheme: "light" };

/* Runs before first paint: lets CSS hide the hero intro elements only when JS + motion are available,
   so there is no flash of content before GSAP takes over. Fails open after 4s. */
const bootScript = `(function(d,w){var e=d.documentElement;e.classList.add('js');if(w.matchMedia&&w.matchMedia('(prefers-reduced-motion: reduce)').matches)return;e.classList.add('motion');setTimeout(function(){if(!w.__introStarted)e.classList.remove('motion')},4000)})(document,window)`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${archivo.variable} ${geistMono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
