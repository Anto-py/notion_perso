import type { NextConfig } from "next";
import { VITRINE_PARAMS } from "./src/lib/vitrine_params";

const nextConfig: NextConfig = {
  // Image de production : un serveur autonome, sans node_modules complet
  // (voir Dockerfile, cible runner).
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  // Le service worker se relit à chaque visite : une version en cache
  // retarderait d'un jour toute correction (guide PWA de Next).
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
        ],
      },
      // Seule /veille est indexable : ses filtres et ses fiches montrent le même
      // contenu à des centaines d'adresses. Un en-tête, parce que les
      // métadonnées arrivent en flux à la fin du <body> (rendu dynamique).
      ...VITRINE_PARAMS.map((key) => ({
        source: "/veille",
        has: [{ type: "query" as const, key }],
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      })),
    ];
  },
};

export default nextConfig;
