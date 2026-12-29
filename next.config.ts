import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: "/connexion", destination: "/login", permanent: true },
      { source: "/inscription", destination: "/signup", permanent: true },
      { source: "/tableau", destination: "/dashboard", permanent: true },
      { source: "/confidentialite", destination: "/privacy", permanent: true },
      { source: "/conditions", destination: "/terms", permanent: true },
    ];
  },
};

export default nextConfig;
