import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import { es } from "./src/i18n/es.ts";

const themeColor = "#1f4d3b";
const backgroundColor = "#f3f0e8";

export default defineConfig({
  // MapLibre carga su worker por una ruta relativa a su propio archivo. Si Vite lo
  // reempaqueta en desarrollo, esa ruta se rompe ("Worker failed to load").
  optimizeDeps: { exclude: ["maplibre-gl"] },
  worker: { format: "es" },
  // En desarrollo la API corre aparte (npm run servidor) y Vite le reenvía /api.
  server: { proxy: { "/api": "http://127.0.0.1:8787", "/subidas": "http://127.0.0.1:8787" } },
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.svg", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png"],
      manifest: {
        name: es.appName,
        short_name: es.appName,
        description: es.manifest.description,
        lang: "es",
        start_url: "/",
        scope: "/",
        display: "standalone",
        background_color: backgroundColor,
        theme_color: themeColor,
        icons: [
          {
            src: "icons/icon-192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "icons/icon-512.png",
            sizes: "512x512",
            type: "image/png",
          },
          {
            src: "icons/icon-maskable-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,ico,webmanifest}"],
        navigateFallback: "index.html",
        // La API y las fotos subidas por el equipo nunca se reemplazan por la página de la app.
        navigateFallbackDenylist: [/^\/api\//, /^\/subidas\//],
        // La generación de PDF es de administración: no pesa en la primera visita del público.
        globIgnores: ["**/assets/{jspdf,html2canvas,purify,index.es,escena3d,Escena}*.js", "**/modelos/**"],
        // El chunk del mapa pesa más de 2 MiB, el tope por defecto del precaché.
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        runtimeCaching: [
          {
            // Modelos 3D: no entran al precaché; tope para no llenar el teléfono.
            urlPattern: ({ url }) => /\/modelos\/[^/]+\.glb$/i.test(url.pathname),
            handler: "CacheFirst",
            options: {
              cacheName: "palmcon-modelos",
              expiration: { maxEntries: 4, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            // Teselas del mapa: solo se guardan las zonas que el visitante llegó a ver
            // (la política de uso de OpenStreetMap no permite descargas masivas).
            urlPattern: ({ url }) => /\/\d{1,2}\/\d+\/\d+\.(png|jpe?g|webp)$/.test(url.pathname),
            handler: "CacheFirst",
            options: {
              cacheName: "palmcon-mapa",
              expiration: { maxEntries: 300, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            // Fotos de las fichas que el visitante abre, propias o externas.
            urlPattern: ({ request }) => request.destination === "image",
            handler: "CacheFirst",
            options: {
              cacheName: "palmcon-fotos",
              expiration: { maxEntries: 80, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
});
