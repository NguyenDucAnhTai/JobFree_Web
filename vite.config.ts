import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss()],

  server: {
    port: mode === "admin" ? 5173 : 5174,
    strictPort: true,
  },

  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
      "@api": path.resolve(import.meta.dirname, "./src/api"),
      "@assets": path.resolve(import.meta.dirname, "./src/assets"),
      "@components": path.resolve(import.meta.dirname, "./src/components"),
      "@config": path.resolve(import.meta.dirname, "./src/config"),
      "@features": path.resolve(import.meta.dirname, "./src/features"),
      "@layouts": path.resolve(import.meta.dirname, "./src/layouts"),
      "@models": path.resolve(import.meta.dirname, "./src/models"),
      "@pages": path.resolve(import.meta.dirname, "./src/pages"),
      "@routes": path.resolve(import.meta.dirname, "./src/routes"),
      "@stores": path.resolve(import.meta.dirname, "./src/stores"),
      "@utils": path.resolve(import.meta.dirname, "./src/utils"),
    },
  },
}));
