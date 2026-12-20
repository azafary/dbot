import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  // Rutas relativas: la app funciona en cualquier carpeta o dominio.
  base: "./",
  server: { fs: { allow: [".."] } },
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: false,
      includeAssets: ["icono.svg", "apple-touch-icon.png"],
      manifest: {
        name: "Teteo: el juego de tragos",
        short_name: "Teteo",
        description: "Juego de fiesta para adultos: verdades, retos y tragos.",
        lang: "es-DO",
        start_url: "./",
        scope: "./",
        display: "standalone",
        orientation: "portrait",
        background_color: "#5c0716",
        theme_color: "#5c0716",
        icons: [
          { src: "icono-192.png", sizes: "192x192", type: "image/png" },
          { src: "icono-512.png", sizes: "512x512", type: "image/png" },
          { src: "icono-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        // La versión nueva entra apenas se descarga (sin esto se quedaba esperando a que se cerrara
        // la app del todo, y en el celular seguía saliendo la vieja). La app recarga sola: actualizar.ts.
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        globPatterns: ["**/*.{js,css,html,svg,png,woff2}"],
        // El lector de cédula (unos 5 MB) no se precarga: se guarda la primera vez que alguien lo usa.
        globIgnores: ["ocr/**"],
        runtimeCaching: [{ urlPattern: /\/ocr\//, handler: "CacheFirst", options: { cacheName: "lector-cedula", expiration: { maxEntries: 10 } } }],
      },
    }),
  ],
  test: { environment: "node" },
});
