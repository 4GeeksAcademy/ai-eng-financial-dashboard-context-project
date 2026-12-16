import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";

// The dashboard cannot paint its main content until /api/metrics answers, but
// the browser only discovers that request after downloading and running the
// bundle. A preload hint in the HTML lets both downloads run in parallel. The
// URL is built the same way as in src/hooks/use-financial-data.ts.
function preloadMetrics(apiBaseUrl: string): Plugin {
  return {
    name: "preload-metrics",
    transformIndexHtml: () => [
      {
        tag: "link",
        attrs: {
          rel: "preload",
          as: "fetch",
          href: `${apiBaseUrl}/api/metrics`,
          crossorigin: "anonymous",
        },
        injectTo: "head",
      },
    ],
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    tailwindcss(),
    preloadMetrics(loadEnv(mode, __dirname).VITE_API_BASE_URL ?? ""),
  ],
  server: {
    host: "0.0.0.0",
    proxy: {
      "/api": {
        target: "http://backend:8000",
        changeOrigin: true,
      },
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
