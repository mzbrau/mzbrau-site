import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  build: {
    target: "es2022",
    sourcemap: false,
    assetsInlineLimit: 0,
    modulePreload: {
      resolveDependencies: (_filename, deps) =>
        deps.filter((dep) => !dep.includes("museum") && !dep.includes("babylon")),
    },
    chunkSizeWarningLimit: 2000,
  },
  server: {
    port: 5173,
  },
  preview: {
    port: 4173,
  },
});
