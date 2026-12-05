import type { NextConfig } from "next";
import { productPhotoRemotePatterns } from "./src/lib/product-photo-sources";

const nextConfig: NextConfig = {
  // Image optimization
  images: {
    remotePatterns: productPhotoRemotePatterns,
    formats: ["image/avif", "image/webp"],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },

  // Performance
  compress: true,
  poweredByHeader: false,
  productionBrowserSourceMaps: false,

  // Cache
  onDemandEntries: {
    maxInactiveAge: 60 * 1000,
    pagesBufferLength: 5,
  },

  // Headers for caching
  async headers() {
    return [
      {
        source: "/:private(cart|checkout|favorites|profile|nz-console)/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, follow" }],
      },
      {
        source: "/api/:path*",
        headers: [
          { key: "Cache-Control", value: "private, no-store, max-age=0" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
      {
        source: "/api/auth/:path*",
        headers: [
          { key: "Cache-Control", value: "private, no-store, max-age=0" },
        ],
      },
      {
        source: "/images/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
    ];
  },

  // Rewrites
  async rewrites() {
    return {
      beforeFiles: [],
    };
  },
};

export default nextConfig;
