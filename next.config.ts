import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "xueosnvriszwkwjqjqcv.supabase.co",
      },
    ],
  },
};

export default nextConfig;
