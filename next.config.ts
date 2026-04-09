import type { NextConfig } from "next";

const appPort = process.env.NEXT_PUBLIC_APP_PORT ?? "3000";
const apiUrl  = process.env.NEXT_PUBLIC_API_URL ?? `http://localhost:4000/api`;
// Derive the backend host (strip /api suffix) for allowed dev origins
const backendOrigin = apiUrl.replace(/\/api$/, "");

const nextConfig: NextConfig = {
  allowedDevOrigins: [
    `http://localhost:${appPort}`,
    backendOrigin,
  ],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
