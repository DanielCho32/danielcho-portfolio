import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static export makes deployment to Cloudflare Pages, Vercel, or GitHub Pages seamless
  output: "export",
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
