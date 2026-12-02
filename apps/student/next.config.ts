import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  transpilePackages: ["@jkrankers/shared"],
};

export default nextConfig;
