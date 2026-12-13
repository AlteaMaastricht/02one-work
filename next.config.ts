import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
  async redirects() {
    return [
      {
        source: "/:path(.*)",
        has: [
          { type: "host", value: "02one\\.work" },
          { type: "header", key: "x-forwarded-proto", value: "http" },
        ],
        destination: "https://02one.work/:path",
        permanent: true,
      },
      {
        source: "/og-image.svg",
        destination: "/social/02one-work.png",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
