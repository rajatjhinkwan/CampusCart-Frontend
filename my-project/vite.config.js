import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { nodePolyfills } from "vite-plugin-node-polyfills";
import path from "path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, __dirname);
  const contact = env.VITE_NOMINATIM_CONTACT || "contact@example.com";
  const appName = "my-project";
  const backend = env.VITE_API_PROXY_TARGET || (mode === 'preview' ? 'https://campuscart-backend-34qc.onrender.com' : 'http://127.0.0.1:5000');

  return {
    plugins: [
      react(),
      tailwindcss(),
      nodePolyfills({
        globals: {
          Buffer: true,
          global: true,
          process: true,
        },
      }),
    ],
    server: {
      host: true,
      proxy: {
        "/osm": {
          target: "https://nominatim.openstreetmap.org",
          changeOrigin: true,
          secure: true,
          rewrite: (p) => p.replace(/^\/osm/, ""),
          configure: (proxy) => {
            proxy.on("proxyReq", (proxyReq) => {
              proxyReq.setHeader("User-Agent", `${appName} (${contact})`);
              proxyReq.setHeader("Accept", "application/json");
              proxyReq.setHeader("Referer", "http://localhost:5173/");
            });
          },
        },
        "/osrm": {
          target: "https://router.project-osrm.org",
          changeOrigin: true,
          secure: true,
          rewrite: (p) => p.replace(/^\/osrm/, ""),
        },
        "/api": {
          target: backend,
          changeOrigin: true,
          secure: true,
        },
        "/socket.io": {
          target: backend,
          ws: true,
          changeOrigin: true,
          secure: true,
        },
        "/photon": {
          target: "https://photon.komoot.io",
          changeOrigin: true,
          secure: true,
          rewrite: (p) => p.replace(/^\/photon/, "/api"),
        },
      },
    },
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
    build: {
      sourcemap: true,
      rollupOptions: {
        output: {
          manualChunks: {
            vendor: ['react', 'react-dom', 'react-router-dom', 'axios', 'zustand'],
            maps: ['leaflet', 'react-leaflet'],
          },
        },
      },
    },
  };
});
