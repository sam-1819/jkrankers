import path from "path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  devIndicators: false,
  transpilePackages: ["@jkrankers/shared"],
  webpack: (config) => {
    config.resolve.alias["@jkrankers/shared"] = path.resolve(__dirname, "../../packages/shared/src/index.ts");
    return config;
  },
};

export default nextConfig;
