import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // Dev server reached through a Cloudflare quick tunnel (Telegram Mini App testing).
  allowedDevOrigins: ["*.trycloudflare.com"],
  async headers() {
    // Site assets never change in place, so let Telegram's webview cache them for good.
    return [
      {
        source: "/sites/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
  async redirects() {
    return [
      { source: "/rub", destination: "/", permanent: false },
      { source: "/rub/index.html", destination: "/", permanent: false },
      { source: "/games", destination: "/", permanent: false },
      { source: "/case-battle", destination: "/cases", permanent: false },
    ];
  },
};

export default nextConfig;
