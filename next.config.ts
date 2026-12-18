import type { NextConfig } from "next";

const nextConfig: NextConfig = {


  /* config options here */

   images: {
    remotePatterns: [
      {
       protocol: "http",
        hostname: "localhost",
        port: "8000",
        pathname: "/uploads/**",
      },
    ],
  },
  experimental: {
    agentFeedback: true,
  },

  
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
