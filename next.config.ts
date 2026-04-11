import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  reactStrictMode: false,
  async rewrites() {
    const raw = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4002";
    const origin = raw.replace(/\/$/, "").replace(/\/api$/, "");
    return [
      {
        source: "/api/:path*",
        destination: `${origin}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
