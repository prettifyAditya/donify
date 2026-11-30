import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: false,

  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "donifyapi.hellopci.com",
      },
    ],
  },

  async rewrites() {
    return [
      {
        source: "/assets/:path*",
        destination: "https://donify-testing.vercel.app/assets/:path*",
      },
      {
        source: "/onlineImages/:path*",
        destination: "https://donify-testing.vercel.app/uploads/onlineImages/:path*",
      }
    ];
  },
};

export default nextConfig;

