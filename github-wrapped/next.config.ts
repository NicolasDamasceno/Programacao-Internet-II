import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // next/image otimiza os avatares do GitHub (bônus "Avatares otimizados").
    // Objeto, não new URL(): as URLs dos avatares têm "?v=4", e o padrão
    // em forma de URL sem query só aceita URLs sem query.
    remotePatterns: [{ protocol: "https", hostname: "avatars.githubusercontent.com", pathname: "/u/**" }],
  },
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
