import path from "path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  transpilePackages: ["@jkrankers/shared"],
  webpack: (config) => {
    config.resolve.alias["@jkrankers/shared"] = path.resolve(__dirname, "../../packages/shared/src/index.ts");
    return config;
  },
};

export default nextConfig;
