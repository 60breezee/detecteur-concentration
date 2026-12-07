import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Le package partagé est livré en TypeScript source.
  transpilePackages: ["@detecteur/score"],
  async rewrites() {
    // En local, l'API FastAPI tourne sur le port 8000 (uvicorn).
    // Sur Vercel, /api/* est routé vers le service Python par vercel.json.
    if (process.env.NODE_ENV !== "development") return [];
    const target = process.env.API_DEV_URL ?? "http://127.0.0.1:8000";
    return [{ source: "/api/:path*", destination: `${target}/api/:path*` }];
  },
};

export default nextConfig;
