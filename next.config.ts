import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  eslint: { ignoreDuringBuilds: true },
  // Camera streams are proxied/played client-side; no image optimizer needed.
  images: { unoptimized: true },
};

export default nextConfig;
