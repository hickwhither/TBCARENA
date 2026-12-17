import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";

const apiTarget = process.env.API_URL || "http://localhost:3000";

export default defineConfig({
  plugins: [tailwindcss(), react()],
  server: {
    allowedHosts: ["hw.io.vn"],
    proxy: {
      "/auth": {
        target: apiTarget,
        changeOrigin: true,
      },
      "/me": {
        target: apiTarget,
        changeOrigin: true,
      },
      "/duels": {
        target: apiTarget,
        changeOrigin: true,
      },
      "/leaderboard": {
        target: apiTarget,
        changeOrigin: true,
      },
      "/socket.io": {
        target: apiTarget,
        changeOrigin: true,
        ws: true,
      },
    },
  },
  build: {
    outDir: "dist",
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks: undefined,
      },
    },
  },
});