import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  reactStrictMode: false,
  devIndicators: {
    position: "bottom-right", // 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'
  },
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
