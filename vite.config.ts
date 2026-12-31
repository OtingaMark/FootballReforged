import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  // Netlify exposes COMMIT_REF during builds. Showing a short build identity
  // makes stale installed shells easy to distinguish from the current deploy.
  define: {
    __BUILD_ID__: JSON.stringify(
      process.env.VITE_BUILD_ID || process.env.COMMIT_REF || "local",
    ),
  },
  plugins: [
    react(),
    tailwind(),
    VitePWA({
      injectRegister: false,
      registerType: "prompt",
      manifest: {
        id: "/",
        name: "Football Reforged",
        short_name: "Reforged",
        description:
          "Follow matchdays, predict football scores and compete in the season standings.",
        start_url: "/",
        scope: "/",
        display: "standalone",
        theme_color: "#0B1428",
        background_color: "#0B1428",
        icons: [192, 512].flatMap((size) =>
          ["any", "maskable"].map((purpose) => ({
            src:
              "/icons/" +
              (purpose === "any" ? "mascot" : "maskable") +
              "-" +
              size +
              ".png",
            sizes: size + "x" + size,
            type: "image/png",
            purpose,
          })),
        ),
      },
      workbox: {
        // Only build artifacts are precached. No runtime storage of API responses,
        // auth redirects, request bodies or personalized HTML.
        globPatterns: [
          "index.html",
          "manifest.webmanifest",
          "assets/*.{js,css,woff2}",
          "icons/*.png",
          "images/stadium.jpg",
        ],
        navigateFallback: "/index.html",
        navigateFallbackAllowlist: [
          /^\/games\/(football-iq|squad-builder|crossbar-challenge)\/?(?:\?.*)?$/,
          /^\/circle\/?(?:\?.*)?$/,
          /^\/(discover|pools|match\/[\w-]+)\/?(?:\?.*)?$/,
          /^\/(network|rules-privacy)\/?(?:\?.*)?$/,
          /^\/predictor\/(fixtures|results|history|league|rewards)\/?(?:\?.*)?$/,
          /^\/games\/pattern-xi\/?(?:\?.*)?$/,
          /^\/games\/career-mode-companion\/?(?:\?.*)?$/,
          /^\/games(?:\/break-the-press(?:\/(?:learn|daily|training|career|results))?)?\/?(?:\?.*)?$/,
          /^\/(?:predictor|fixtures|results|leaderboard|dashboard|profile|login|register|forgot-password|reset-password|auth\/callback)?\/?(?:\?.*)?$/,
        ],
        cleanupOutdatedCaches: true,
        skipWaiting: false,
        clientsClaim: true,
      },
    }),
  ],
});
