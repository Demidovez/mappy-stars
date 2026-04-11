import type { NextConfig } from "next";

const EDITOR_URL = process.env.EDITOR_URL || "http://localhost:4001";

const nextConfig: NextConfig = {
  output: "standalone",
  reactStrictMode: false,
  async rewrites() {
    const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4002";
    return [
      {
        source: "/editor",
        destination: `${EDITOR_URL}/editor`,
      },
      {
        source: "/editor/:path*",
        destination: `${EDITOR_URL}/editor/:path*`,
      },
      {
        source: "/projects",
        destination: `${EDITOR_URL}/editor`,
      },
      {
        source: "/projects/:path*",
        destination: `${EDITOR_URL}/editor/:path*`,
      },
      {
        source: "/api/:path*",
        destination: `${API_URL}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
