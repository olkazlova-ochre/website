import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async redirects() {
    return [
      { source: "/:lang(en|ru|ar)/insights", destination: "/:lang/blog", permanent: true },
      { source: "/:lang(en|ru|ar)/insights/:slug", destination: "/:lang/blog/:slug", permanent: true },
      { source: "/:lang(en|ru|ar)/services/websites", destination: "/:lang/services/websites-digital-products", permanent: true },
      { source: "/:lang(en|ru|ar)/services/digital-products", destination: "/:lang/services/websites-digital-products", permanent: true },
      { source: "/:lang(en|ru|ar)/services/brand-and-digital", destination: "/:lang/services/brand-identity", permanent: true },
      { source: "/:lang(en|ru|ar)/services/data-storytelling", destination: "/:lang/services/data-presentations", permanent: true },
      { source: "/:lang(en|ru|ar)/services/presentations", destination: "/:lang/services/data-presentations", permanent: true },
      { source: "/:lang(en|ru|ar)/services/event-design", destination: "/:lang/services/creative-technology", permanent: true },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }, { key: "Cache-Control", value: "no-store" }] },
    ];
  },
};

export default nextConfig;
