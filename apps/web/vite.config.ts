import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@careermatch/shared": path.resolve(
        __dirname,
        "../../packages/shared/src/index.ts",
      ),
    },
  },
  server: {
    port: 5173,
    proxy: {
      "/auth": {
        target: "http://localhost:3001",
        changeOrigin: true,
      },
      "/candidate-profiles": {
        target: "http://localhost:3001",
        changeOrigin: true,
      },
      "/liked-candidates": {
        target: "http://localhost:3001",
        changeOrigin: true,
      },
      "/passed-candidates": {
        target: "http://localhost:3001",
        changeOrigin: true,
      },
      "/swipes": {
        target: "http://localhost:3001",
        changeOrigin: true,
      },
    },
  },
});
