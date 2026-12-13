import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Brand } from "@/components/brand";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

const archivo = localFont({
  src: "../node_modules/@fontsource-variable/archivo/files/archivo-latin-standard-normal.woff2",
  variable: "--font-archivo",
  declarations: [{ prop: "font-stretch", value: "62% 125%" }],
  weight: "100 900",
  display: "swap",
});
const geistMono = localFont({
  src: "../node_modules/@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2",
  variable: "--font-geist-mono",
  weight: "100 900",
  display: "swap",
});

const title = "02/ONE — From zero to one";
const description =
  "Independent applied AI engineering. Explore tender review, routing and decision tools through working prototypes and their evaluation records.";
export const metadata: Metadata = {
  metadataBase: new URL("https://02one.work"),
  title: { default: title, template: "%s — 02/ONE" },
  description,
  applicationName: "02/ONE",
  openGraph: {
    type: "website",
    url: "/",
    siteName: "02/ONE",
    title,
    description,
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        type: "image/png",
        alt: "02/ONE — From zero to one",
      },
    ],
  },
  twitter: { card: "summary_large_image", title, description, images: ["/og-image.png"] },
};
export const viewport: Viewport = { themeColor: "#f5f4ee", colorScheme: "light" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${archivo.variable} ${geistMono.variable}`}
      data-scroll-behavior="smooth"
    >
      <body id="top">
        <SiteHeader />
        {children}
        <footer className="container footer">
          <a href="/" aria-label="02/ONE home">
            <Brand />
          </a>
          <span>© {new Date().getFullYear()} 02/ONE</span>
          <a href="#top">Back to top ↑</a>
        </footer>
      </body>
    </html>
  );
}
