import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow dev server access from other devices on your network (e.g. 192.168.1.4)
  allowedDevOrigins: [
    "http://192.168.1.4:3000",
    "http://localhost:3000",
  ],
};

export default nextConfig;
